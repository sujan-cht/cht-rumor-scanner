import { DEFAULT_FEED_SOURCES, DEFAULT_RISK_KEYWORDS } from "./default-feeds";
import { getAdminDb, hasAdminCredentials } from "./firebase-admin";
import { readLocalStore } from "./local-store";
import { isDemoRecord, isTrashedRecord } from "./real-cht-data";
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
  TriageSubmissionRecord,
} from "./types";

async function listCollection<T>(name: string): Promise<T[]> {
  if (!hasAdminCredentials()) return [];
  try {
    const snap = await getAdminDb().collection(name).get();
    return snap.docs.map((doc) => ({ id: doc.id, ...(doc.data() as object) }) as T);
  } catch {
    return [];
  }
}

export async function listFactChecks(filters?: {
  includeDrafts?: boolean;
  includeTrashed?: boolean;
  onlyTrashed?: boolean;
  includeDemo?: boolean;
  q?: string;
  district?: string;
  verdict?: string;
  platform?: string;
  mediaType?: string;
  topic?: string;
  from?: string;
  to?: string;
}): Promise<FactCheckRecord[]> {
  let rows: FactCheckRecord[] = hasAdminCredentials()
    ? await listCollection<FactCheckRecord>("fact_checks")
    : readLocalStore().factChecks;

  if (!filters?.includeDemo) {
    rows = rows.filter((r) => !isDemoRecord(r));
  }
  if (filters?.onlyTrashed) {
    rows = rows.filter((r) => isTrashedRecord(r));
  } else if (!filters?.includeTrashed) {
    rows = rows.filter((r) => !isTrashedRecord(r));
  }
  if (!filters?.includeDrafts && !filters?.onlyTrashed) {
    rows = rows.filter((r) => r.status === "published");
  }
  if (filters?.district && filters.district !== "all") {
    rows = rows.filter((r) => r.district === filters.district);
  }
  if (filters?.verdict && filters.verdict !== "all") {
    rows = rows.filter((r) => r.verdict === filters.verdict);
  }
  if (filters?.mediaType && filters.mediaType !== "all") {
    rows = rows.filter((r) => r.mediaType === filters.mediaType);
  }
  if (filters?.platform && filters.platform !== "all") {
    rows = rows.filter((r) => (r.platformsJson || "").includes(`"${filters.platform}"`));
  }
  if (filters?.topic && filters.topic !== "all") {
    rows = rows.filter(
      (r) =>
        (r.topicTagsJson || "").includes(`"${filters.topic}"`) ||
        r.district === filters.topic
    );
  }
  if (filters?.from) {
    rows = rows.filter((r) => (r.firstPublishedAt || "") >= filters.from!);
  }
  if (filters?.to) {
    rows = rows.filter((r) => (r.firstPublishedAt || "") <= `${filters.to}T23:59:59.999Z`);
  }
  if (filters?.q) {
    const q = filters.q.toLowerCase();
    rows = rows.filter((r) =>
      [r.titleBn, r.titleEn, r.summaryBn, r.summaryEn, r.claimedTextBn, r.claimedTextEn]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }

  return rows.sort(
    (a, b) =>
      Number(b.isFeatured) - Number(a.isFeatured) ||
      (b.firstPublishedAt || "").localeCompare(a.firstPublishedAt || "")
  );
}

export async function getFactCheckByIdOrSlug(
  idOrSlug: string,
  options?: { includeTrashed?: boolean }
): Promise<FactCheckRecord | null> {
  if (hasAdminCredentials()) {
    try {
      const db = getAdminDb();
      const direct = await db.collection("fact_checks").doc(idOrSlug).get();
      if (direct.exists) {
        const rec = { id: direct.id, ...(direct.data() as object) } as FactCheckRecord;
        if (isDemoRecord(rec)) return null;
        if (!options?.includeTrashed && isTrashedRecord(rec)) return null;
        return rec;
      }
      const bySlug = await db.collection("fact_checks").where("slug", "==", idOrSlug).limit(1).get();
      if (!bySlug.empty) {
        const d = bySlug.docs[0];
        const rec = { id: d.id, ...(d.data() as object) } as FactCheckRecord;
        if (isDemoRecord(rec)) return null;
        if (!options?.includeTrashed && isTrashedRecord(rec)) return null;
        return rec;
      }
      return null;
    } catch {
      return null;
    }
  }
  const found =
    readLocalStore().factChecks.find((r) => r.id === idOrSlug || r.slug === idOrSlug) ?? null;
  if (!found || isDemoRecord(found)) return null;
  if (!options?.includeTrashed && isTrashedRecord(found)) return null;
  return found;
}

export async function listFactFiles(
  includeDrafts = false,
  options?: { includeTrashed?: boolean; onlyTrashed?: boolean }
): Promise<FactFileRecord[]> {
  let rows: FactFileRecord[] = hasAdminCredentials()
    ? await listCollection<FactFileRecord>("fact_files")
    : readLocalStore().factFiles;

  rows = rows.filter((r) => !isDemoRecord(r));
  if (options?.onlyTrashed) {
    rows = rows.filter((r) => isTrashedRecord(r));
  } else if (!options?.includeTrashed) {
    rows = rows.filter((r) => !isTrashedRecord(r));
  }
  if (!includeDrafts && !options?.onlyTrashed) {
    rows = rows.filter((r) => r.status === "published");
  }
  return rows.sort(
    (a, b) =>
      Number(b.isFeatured) - Number(a.isFeatured) ||
      (b.lastUpdatedAt || "").localeCompare(a.lastUpdatedAt || "")
  );
}

export async function getFactFileByIdOrSlug(
  idOrSlug: string,
  options?: { includeTrashed?: boolean }
): Promise<FactFileRecord | null> {
  if (hasAdminCredentials()) {
    try {
      const db = getAdminDb();
      const direct = await db.collection("fact_files").doc(idOrSlug).get();
      if (direct.exists) {
        const rec = { id: direct.id, ...(direct.data() as object) } as FactFileRecord;
        if (isDemoRecord(rec)) return null;
        if (!options?.includeTrashed && isTrashedRecord(rec)) return null;
        return rec;
      }
      const bySlug = await db.collection("fact_files").where("slug", "==", idOrSlug).limit(1).get();
      if (!bySlug.empty) {
        const d = bySlug.docs[0];
        const rec = { id: d.id, ...(d.data() as object) } as FactFileRecord;
        if (isDemoRecord(rec)) return null;
        if (!options?.includeTrashed && isTrashedRecord(rec)) return null;
        return rec;
      }
      return null;
    } catch {
      return null;
    }
  }
  const found =
    readLocalStore().factFiles.find((r) => r.id === idOrSlug || r.slug === idOrSlug) ?? null;
  if (!found || isDemoRecord(found)) return null;
  if (!options?.includeTrashed && isTrashedRecord(found)) return null;
  return found;
}

export async function listFactFileItems(factFileId?: string): Promise<FactFileItemRecord[]> {
  if (!hasAdminCredentials()) {
    const rows = readLocalStore().factFileItems;
    const filtered = factFileId ? rows.filter((r) => r.factFileId === factFileId) : rows;
    return [...filtered].sort((a, b) => (a.entryNumber || "").localeCompare(b.entryNumber || ""));
  }
  try {
    const rows = factFileId
      ? (
          await getAdminDb()
            .collection("fact_file_items")
            .where("factFileId", "==", factFileId)
            .get()
        ).docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as FactFileItemRecord)
      : await listCollection<FactFileItemRecord>("fact_file_items");
    return rows.sort((a, b) => (a.entryNumber || "").localeCompare(b.entryNumber || ""));
  } catch {
    return [];
  }
}

export async function listEvidenceItems(factCheckId?: string): Promise<EvidenceItemRecord[]> {
  if (!hasAdminCredentials()) {
    const rows = readLocalStore().evidenceItems;
    return factCheckId ? rows.filter((r) => r.factCheckId === factCheckId) : rows;
  }
  try {
    if (factCheckId) {
      const snap = await getAdminDb()
        .collection("evidence_items")
        .where("factCheckId", "==", factCheckId)
        .get();
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as EvidenceItemRecord);
    }
    return listCollection<EvidenceItemRecord>("evidence_items");
  } catch {
    return [];
  }
}

export async function listCorrections(factCheckId?: string): Promise<CorrectionRecord[]> {
  if (!hasAdminCredentials()) {
    const rows = readLocalStore().corrections;
    const filtered = factCheckId ? rows.filter((r) => r.factCheckId === factCheckId) : rows;
    return [...filtered].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }
  try {
    const rows = factCheckId
      ? (
          await getAdminDb()
            .collection("corrections")
            .where("factCheckId", "==", factCheckId)
            .get()
        ).docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as CorrectionRecord)
      : await listCollection<CorrectionRecord>("corrections");
    return rows.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  } catch {
    return [];
  }
}

export async function listInvestigations(): Promise<InvestigationRecord[]> {
  const rows = hasAdminCredentials()
    ? await listCollection<InvestigationRecord>("investigations")
    : readLocalStore().investigations;
  return [...rows]
    .filter((r) => !isDemoRecord(r))
    .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
}

export async function listFeedSources(onlyActive = false): Promise<FeedSourceRecord[]> {
  let rows = hasAdminCredentials()
    ? await listCollection<FeedSourceRecord>("feed_sources")
    : readLocalStore().feedSources;
  if (rows.length === 0) rows = DEFAULT_FEED_SOURCES;
  if (onlyActive) rows = rows.filter((r) => r.isActive);
  return [...rows].sort((a, b) => a.name.localeCompare(b.name));
}

export async function listFeedHits(
  limit = 80,
  options?: { includeTrashed?: boolean; onlyTrashed?: boolean }
): Promise<FeedHitRecord[]> {
  let rows = hasAdminCredentials()
    ? await listCollection<FeedHitRecord>("feed_hits")
    : readLocalStore().feedHits;
  if (options?.onlyTrashed) {
    rows = rows.filter((r) => isTrashedRecord(r));
  } else if (!options?.includeTrashed) {
    rows = rows.filter((r) => !isTrashedRecord(r));
  }
  return [...rows]
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .slice(0, limit);
}

export async function listRiskKeywords(onlyActive = false): Promise<RiskKeywordRecord[]> {
  let rows = hasAdminCredentials()
    ? await listCollection<RiskKeywordRecord>("risk_keywords")
    : readLocalStore().riskKeywords;
  if (rows.length === 0) rows = DEFAULT_RISK_KEYWORDS;
  if (onlyActive) rows = rows.filter((r) => r.isActive);
  return [...rows].sort(
    (a, b) => a.category.localeCompare(b.category) || a.term.localeCompare(b.term)
  );
}

export async function listTriageSubmissions(
  statusFilter?: string,
  options?: { includeTrashed?: boolean; onlyTrashed?: boolean }
): Promise<TriageSubmissionRecord[]> {
  let rows = hasAdminCredentials()
    ? await listCollection<TriageSubmissionRecord>("triage_submissions")
    : readLocalStore().triageSubmissions;
  if (options?.onlyTrashed) {
    rows = rows.filter((r) => isTrashedRecord(r));
  } else if (!options?.includeTrashed) {
    rows = rows.filter((r) => !isTrashedRecord(r));
  }
  if (statusFilter && statusFilter !== "all" && !options?.onlyTrashed) {
    rows = rows.filter((r) => r.status === statusFilter);
  }
  return [...rows].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function listAdminAlerts(filters?: {
  status?: string;
  severity?: string;
  includeTrashed?: boolean;
  onlyTrashed?: boolean;
  limit?: number;
}): Promise<AdminAlertRecord[]> {
  let rows = hasAdminCredentials()
    ? await listCollection<AdminAlertRecord>("admin_alerts")
    : readLocalStore().adminAlerts;
  if (filters?.onlyTrashed) {
    rows = rows.filter((r) => isTrashedRecord(r));
  } else if (!filters?.includeTrashed) {
    rows = rows.filter((r) => !isTrashedRecord(r));
  }
  if (filters?.status && filters.status !== "all" && !filters?.onlyTrashed) {
    rows = rows.filter((r) => r.status === filters.status);
  }
  if (filters?.severity && filters.severity !== "all") {
    rows = rows.filter((r) => r.alertLevel === filters.severity);
  }
  return [...rows]
    .sort(
      (a, b) =>
        (b.createdAt || "").localeCompare(a.createdAt || "") ||
        (b.riskScore ?? 0) - (a.riskScore ?? 0)
    )
    .slice(0, filters?.limit ?? 120);
}

export async function listAuditLogs(limit = 150): Promise<AuditLogRecord[]> {
  const rows = hasAdminCredentials()
    ? await listCollection<AuditLogRecord>("audit_logs")
    : readLocalStore().auditLogs;
  return [...rows]
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .slice(0, limit);
}
