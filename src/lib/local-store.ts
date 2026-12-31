/**
 * Persistent JSON editorial, alert, triage, and Trash/Restore store for zero-ADC
 * deployments (such as CloudLinux cPanel Node.js hosting before a Firebase Admin
 * Service Account is configured).
 *
 * All files are written strictly under `<cwd>/data/`, which sits outside `public/`
 * and outside the HTTP document root. Atomic write+rename prevents corruption.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_FEED_SOURCES, DEFAULT_RISK_KEYWORDS } from "./default-feeds";
import {
  REAL_EVIDENCE_ITEMS,
  REAL_FACT_CHECKS,
  REAL_FACT_FILE_ITEMS,
  REAL_FACT_FILES,
  REAL_INVESTIGATIONS,
  isDemoRecord,
  isTrashedRecord,
} from "./real-cht-data";
import type {
  AdminAlertRecord,
  AuditLogRecord,
  CorrectionRecord,
  EvidenceItemRecord,
  FactCheckRecord,
  FactFileItemRecord,
  FactFileRecord,
  FeedHitRecord,
  FeedSourceRecord,
  InvestigationRecord,
  RiskKeywordRecord,
  TrashEntityType,
  TrashItemSummary,
  TriageSubmissionRecord,
} from "./types";

export interface LocalEditorialStore {
  version: 1;
  initializedAt: string;
  removedSeedIds: string[];
  factChecks: FactCheckRecord[];
  factFiles: FactFileRecord[];
  factFileItems: FactFileItemRecord[];
  evidenceItems: EvidenceItemRecord[];
  corrections: CorrectionRecord[];
  investigations: InvestigationRecord[];
  feedSources: FeedSourceRecord[];
  feedHits: FeedHitRecord[];
  riskKeywords: RiskKeywordRecord[];
  triageSubmissions: TriageSubmissionRecord[];
  adminAlerts: AdminAlertRecord[];
  auditLogs: AuditLogRecord[];
}

function getDataDir(): string {
  return path.join(process.cwd(), "data");
}

function getStorePath(): string {
  return path.join(getDataDir(), "cpanel-editorial.json");
}

function readLegacyJsonArray(filename: string): Array<Record<string, unknown>> {
  try {
    const file = path.join(getDataDir(), filename);
    if (!fs.existsSync(file)) return [];
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildInitialStore(): LocalEditorialStore {
  const now = new Date().toISOString();
  const legacyAlerts = readLegacyJsonArray("cpanel-alerts.json") as unknown as AdminAlertRecord[];
  const legacyTriage = readLegacyJsonArray("cpanel-triage.json") as unknown as TriageSubmissionRecord[];

  return {
    version: 1,
    initializedAt: now,
    removedSeedIds: [],
    factChecks: REAL_FACT_CHECKS.map((r) => ({ ...r })),
    factFiles: REAL_FACT_FILES.map((r) => ({ ...r })),
    factFileItems: REAL_FACT_FILE_ITEMS.map((r) => ({ ...r })),
    evidenceItems: REAL_EVIDENCE_ITEMS.map((r) => ({ ...r })),
    corrections: [],
    investigations: REAL_INVESTIGATIONS.map((r) => ({ ...r })),
    feedSources: DEFAULT_FEED_SOURCES.map((r) => ({ ...r })),
    feedHits: [],
    riskKeywords: DEFAULT_RISK_KEYWORDS.map((r) => ({ ...r })),
    triageSubmissions: legacyTriage,
    adminAlerts: legacyAlerts,
    auditLogs: [],
  };
}

let cache: { mtimeMs: number; store: LocalEditorialStore } | null = null;

export function writeLocalStore(store: LocalEditorialStore): void {
  const dir = getDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const filePath = getStorePath();
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
  try {
    const stat = fs.statSync(filePath);
    cache = { mtimeMs: stat.mtimeMs, store };
  } catch {
    cache = null;
  }
}

export function readLocalStore(): LocalEditorialStore {
  const filePath = getStorePath();
  if (!fs.existsSync(filePath)) {
    const initial = buildInitialStore();
    try {
      writeLocalStore(initial);
    } catch {
      // Read-only filesystem fallback (still serves real verified data in memory)
      return initial;
    }
    return initial;
  }

  try {
    const stat = fs.statSync(filePath);
    if (cache && cache.mtimeMs === stat.mtimeMs) {
      return cache.store;
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as Partial<LocalEditorialStore>;
    const normalized: LocalEditorialStore = {
      version: 1,
      initializedAt: parsed.initializedAt || new Date().toISOString(),
      removedSeedIds: Array.isArray(parsed.removedSeedIds) ? parsed.removedSeedIds : [],
      factChecks: (Array.isArray(parsed.factChecks) ? parsed.factChecks : []).filter((r) => !isDemoRecord(r)),
      factFiles: (Array.isArray(parsed.factFiles) ? parsed.factFiles : []).filter((r) => !isDemoRecord(r)),
      factFileItems: Array.isArray(parsed.factFileItems) ? parsed.factFileItems : [],
      evidenceItems: Array.isArray(parsed.evidenceItems) ? parsed.evidenceItems : [],
      corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
      investigations: Array.isArray(parsed.investigations) ? parsed.investigations : REAL_INVESTIGATIONS,
      feedSources: Array.isArray(parsed.feedSources) && parsed.feedSources.length > 0 ? parsed.feedSources : DEFAULT_FEED_SOURCES,
      feedHits: Array.isArray(parsed.feedHits) ? parsed.feedHits : [],
      riskKeywords: Array.isArray(parsed.riskKeywords) && parsed.riskKeywords.length > 0 ? parsed.riskKeywords : DEFAULT_RISK_KEYWORDS,
      triageSubmissions: Array.isArray(parsed.triageSubmissions) ? parsed.triageSubmissions : [],
      adminAlerts: Array.isArray(parsed.adminAlerts) ? parsed.adminAlerts : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
    cache = { mtimeMs: stat.mtimeMs, store: normalized };
    return normalized;
  } catch {
    return buildInitialStore();
  }
}

export function mutateLocalStore<T>(fn: (store: LocalEditorialStore) => T): T {
  const store = readLocalStore();
  const result = fn(store);
  writeLocalStore(store);
  return result;
}

export function appendLocalAuditLog(params: {
  userId?: string | null;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
}): void {
  mutateLocalStore((store) => {
    const id = crypto.randomUUID();
    store.auditLogs.unshift({
      id,
      userId: params.userId ?? null,
      userEmail: params.userEmail,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      detailsJson: JSON.stringify(params.details ?? {}),
      createdAt: new Date().toISOString(),
    });
    if (store.auditLogs.length > 500) {
      store.auditLogs = store.auditLogs.slice(0, 500);
    }
  });
}

function getCollectionKey(
  entityType: TrashEntityType
): "factChecks" | "factFiles" | "triageSubmissions" | "adminAlerts" | "feedHits" {
  switch (entityType) {
    case "fact_check":
      return "factChecks";
    case "fact_file":
      return "factFiles";
    case "triage_submission":
      return "triageSubmissions";
    case "admin_alert":
      return "adminAlerts";
    case "feed_hit":
      return "feedHits";
  }
}

export function getDefaultRestoredStatus(entityType: TrashEntityType): string {
  switch (entityType) {
    case "fact_check":
    case "fact_file":
      return "published";
    case "admin_alert":
      return "unread";
    case "triage_submission":
    case "feed_hit":
      return "new";
  }
}

export function trashLocalEntity(
  entityType: TrashEntityType,
  id: string,
  deletedBy: string
): { ok: boolean; previousStatus?: string; resolvedId?: string } {
  const key = getCollectionKey(entityType);
  return mutateLocalStore((store) => {
    const list = store[key] as Array<{
      id: string;
      slug?: string;
      status: string;
      deletedAt?: string | null;
      deletedBy?: string | null;
      previousStatus?: string | null;
      updatedAt?: string;
    }>;
    const item = list.find((r) => r.id === id || (r.slug && r.slug === id));
    if (!item) return { ok: false };
    const previousStatus = item.status === "trashed" ? item.previousStatus || getDefaultRestoredStatus(entityType) : item.status;
    const now = new Date().toISOString();
    item.previousStatus = previousStatus;
    item.status = "trashed";
    item.deletedAt = now;
    item.deletedBy = deletedBy;
    if ("updatedAt" in item || entityType !== "feed_hit") {
      item.updatedAt = now;
    }
    return { ok: true, previousStatus, resolvedId: item.id };
  });
}

export function restoreLocalEntity(
  entityType: TrashEntityType,
  id: string
): { ok: boolean; restoredStatus?: string; resolvedId?: string } {
  const key = getCollectionKey(entityType);
  return mutateLocalStore((store) => {
    const list = store[key] as Array<{
      id: string;
      slug?: string;
      status: string;
      deletedAt?: string | null;
      deletedBy?: string | null;
      previousStatus?: string | null;
      updatedAt?: string;
    }>;
    const item = list.find((r) => r.id === id || (r.slug && r.slug === id));
    if (!item) return { ok: false };
    const restoredStatus = item.previousStatus || getDefaultRestoredStatus(entityType);
    item.status = restoredStatus;
    item.deletedAt = null;
    item.deletedBy = null;
    item.previousStatus = null;
    if ("updatedAt" in item || entityType !== "feed_hit") {
      item.updatedAt = new Date().toISOString();
    }
    return { ok: true, restoredStatus, resolvedId: item.id };
  });
}

export function deleteLocalEntityPermanently(
  entityType: TrashEntityType,
  id: string
): { ok: boolean; resolvedId?: string } {
  const key = getCollectionKey(entityType);
  return mutateLocalStore((store) => {
    const list = store[key] as Array<{ id: string; slug?: string }>;
    const idx = list.findIndex((r) => r.id === id || (r.slug && r.slug === id));
    if (idx === -1) return { ok: false };
    const [removed] = list.splice(idx, 1);
    if (!store.removedSeedIds.includes(removed.id)) {
      store.removedSeedIds.push(removed.id);
    }
    if (entityType === "fact_check") {
      store.evidenceItems = store.evidenceItems.filter((e) => e.factCheckId !== removed.id);
      store.corrections = store.corrections.filter((c) => c.factCheckId !== removed.id);
    } else if (entityType === "fact_file") {
      store.factFileItems = store.factFileItems.filter((i) => i.factFileId !== removed.id);
      store.corrections = store.corrections.filter((c) => c.factFileId !== removed.id);
    }
    return { ok: true, resolvedId: removed.id };
  });
}

export function emptyLocalTrash(entityType?: TrashEntityType): number {
  const types: TrashEntityType[] = entityType
    ? [entityType]
    : ["fact_check", "fact_file", "triage_submission", "admin_alert", "feed_hit"];
  return mutateLocalStore((store) => {
    let removedTotal = 0;
    for (const et of types) {
      const key = getCollectionKey(et);
      const list = store[key] as Array<{
        id: string;
        status: string;
        deletedAt?: string | null;
      }>;
      const toRemove = list.filter((r) => isTrashedRecord(r));
      const keep = list.filter((r) => !isTrashedRecord(r));
      for (const r of toRemove) {
        if (!store.removedSeedIds.includes(r.id)) store.removedSeedIds.push(r.id);
        if (et === "fact_check") {
          store.evidenceItems = store.evidenceItems.filter((e) => e.factCheckId !== r.id);
          store.corrections = store.corrections.filter((c) => c.factCheckId !== r.id);
        } else if (et === "fact_file") {
          store.factFileItems = store.factFileItems.filter((i) => i.factFileId !== r.id);
        }
      }
      removedTotal += toRemove.length;
      (store as unknown as Record<string, unknown>)[key] = keep;
    }
    return removedTotal;
  });
}

export function listLocalTrashItems(): TrashItemSummary[] {
  const store = readLocalStore();
  const out: TrashItemSummary[] = [];

  for (const r of store.factChecks) {
    if (isTrashedRecord(r)) {
      out.push({
        id: r.id,
        entityType: "fact_check",
        titleBn: r.titleBn,
        titleEn: r.titleEn,
        previousStatus: r.previousStatus || "published",
        deletedAt: r.deletedAt || r.updatedAt,
        deletedBy: r.deletedBy || null,
        slug: r.slug,
      });
    }
  }
  for (const r of store.factFiles) {
    if (isTrashedRecord(r)) {
      out.push({
        id: r.id,
        entityType: "fact_file",
        titleBn: r.titleBn,
        titleEn: r.titleEn,
        previousStatus: r.previousStatus || "published",
        deletedAt: r.deletedAt || r.updatedAt,
        deletedBy: r.deletedBy || null,
        slug: r.slug,
      });
    }
  }
  for (const r of store.triageSubmissions) {
    if (isTrashedRecord(r)) {
      out.push({
        id: r.id,
        entityType: "triage_submission",
        titleBn: `[${r.trackingCode}] ${r.claimText.slice(0, 90)}`,
        titleEn: `[${r.trackingCode}] ${r.claimText.slice(0, 90)}`,
        previousStatus: r.previousStatus || "new",
        deletedAt: r.deletedAt || r.updatedAt,
        deletedBy: r.deletedBy || null,
      });
    }
  }
  for (const r of store.adminAlerts) {
    if (isTrashedRecord(r)) {
      out.push({
        id: r.id,
        entityType: "admin_alert",
        titleBn: r.title,
        titleEn: r.title,
        previousStatus: r.previousStatus || "unread",
        deletedAt: r.deletedAt || r.updatedAt,
        deletedBy: r.deletedBy || null,
      });
    }
  }
  for (const r of store.feedHits) {
    if (isTrashedRecord(r)) {
      out.push({
        id: r.id,
        entityType: "feed_hit",
        titleBn: r.title,
        titleEn: r.title,
        previousStatus: r.previousStatus || "new",
        deletedAt: r.deletedAt || r.createdAt,
        deletedBy: r.deletedBy || null,
      });
    }
  }

  return out.sort((a, b) => (b.deletedAt || "").localeCompare(a.deletedAt || ""));
}
