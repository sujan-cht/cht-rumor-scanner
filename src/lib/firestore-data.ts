import { getAdminDb } from "./firebase-admin";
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
  const snap = await getAdminDb().collection(name).get();
  return snap.docs.map((doc) => ({ id: doc.id, ...(doc.data() as object) }) as T);
}

export async function listFactChecks(filters?: {
  includeDrafts?: boolean;
  q?: string;
  district?: string;
  verdict?: string;
  platform?: string;
  mediaType?: string;
  topic?: string;
  from?: string;
  to?: string;
}): Promise<FactCheckRecord[]> {
  let rows = await listCollection<FactCheckRecord>("fact_checks");

  if (!filters?.includeDrafts) {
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

export async function getFactCheckByIdOrSlug(idOrSlug: string): Promise<FactCheckRecord | null> {
  const db = getAdminDb();
  const direct = await db.collection("fact_checks").doc(idOrSlug).get();
  if (direct.exists) return { id: direct.id, ...(direct.data() as object) } as FactCheckRecord;
  const bySlug = await db.collection("fact_checks").where("slug", "==", idOrSlug).limit(1).get();
  if (!bySlug.empty) {
    const d = bySlug.docs[0];
    return { id: d.id, ...(d.data() as object) } as FactCheckRecord;
  }
  return null;
}

export async function listFactFiles(includeDrafts = false): Promise<FactFileRecord[]> {
  let rows = await listCollection<FactFileRecord>("fact_files");
  if (!includeDrafts) rows = rows.filter((r) => r.status === "published");
  return rows.sort(
    (a, b) =>
      Number(b.isFeatured) - Number(a.isFeatured) ||
      (b.lastUpdatedAt || "").localeCompare(a.lastUpdatedAt || "")
  );
}

export async function getFactFileByIdOrSlug(idOrSlug: string): Promise<FactFileRecord | null> {
  const db = getAdminDb();
  const direct = await db.collection("fact_files").doc(idOrSlug).get();
  if (direct.exists) return { id: direct.id, ...(direct.data() as object) } as FactFileRecord;
  const bySlug = await db.collection("fact_files").where("slug", "==", idOrSlug).limit(1).get();
  if (!bySlug.empty) {
    const d = bySlug.docs[0];
    return { id: d.id, ...(d.data() as object) } as FactFileRecord;
  }
  return null;
}

export async function listFactFileItems(factFileId?: string): Promise<FactFileItemRecord[]> {
  const rows = factFileId
    ? (
        await getAdminDb()
          .collection("fact_file_items")
          .where("factFileId", "==", factFileId)
          .get()
      ).docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as FactFileItemRecord)
    : await listCollection<FactFileItemRecord>("fact_file_items");
  return rows.sort((a, b) => a.entryNumber.localeCompare(b.entryNumber));
}

export async function listEvidenceItems(factCheckId?: string): Promise<EvidenceItemRecord[]> {
  if (factCheckId) {
    const snap = await getAdminDb()
      .collection("evidence_items")
      .where("factCheckId", "==", factCheckId)
      .get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as EvidenceItemRecord);
  }
  return listCollection<EvidenceItemRecord>("evidence_items");
}

export async function listCorrections(factCheckId?: string): Promise<CorrectionRecord[]> {
  const rows = factCheckId
    ? (
        await getAdminDb()
          .collection("corrections")
          .where("factCheckId", "==", factCheckId)
          .get()
      ).docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as CorrectionRecord)
    : await listCollection<CorrectionRecord>("corrections");
  return rows.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function listInvestigations(): Promise<InvestigationRecord[]> {
  const rows = await listCollection<InvestigationRecord>("investigations");
  return rows.sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
}

export async function listFeedSources(onlyActive = false): Promise<FeedSourceRecord[]> {
  let rows = await listCollection<FeedSourceRecord>("feed_sources");
  if (onlyActive) rows = rows.filter((r) => r.isActive);
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export async function listFeedHits(limit = 80): Promise<FeedHitRecord[]> {
  const rows = await listCollection<FeedHitRecord>("feed_hits");
  return rows
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .slice(0, limit);
}

export async function listRiskKeywords(onlyActive = false): Promise<RiskKeywordRecord[]> {
  let rows = await listCollection<RiskKeywordRecord>("risk_keywords");
  if (onlyActive) rows = rows.filter((r) => r.isActive);
  return rows.sort(
    (a, b) => a.category.localeCompare(b.category) || a.term.localeCompare(b.term)
  );
}

export async function listTriageSubmissions(statusFilter?: string): Promise<TriageSubmissionRecord[]> {
  let rows = await listCollection<TriageSubmissionRecord>("triage_submissions");
  if (statusFilter && statusFilter !== "all") {
    rows = rows.filter((r) => r.status === statusFilter);
  }
  return rows.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function listAdminAlerts(filters?: {
  status?: string;
  severity?: string;
  limit?: number;
}): Promise<AdminAlertRecord[]> {
  let rows = await listCollection<AdminAlertRecord>("admin_alerts");
  if (filters?.status && filters.status !== "all") {
    rows = rows.filter((r) => r.status === filters.status);
  }
  if (filters?.severity && filters.severity !== "all") {
    rows = rows.filter((r) => r.alertLevel === filters.severity);
  }
  return rows
    .sort(
      (a, b) =>
        (b.createdAt || "").localeCompare(a.createdAt || "") ||
        (b.riskScore ?? 0) - (a.riskScore ?? 0)
    )
    .slice(0, filters?.limit ?? 120);
}

export async function listAuditLogs(limit = 150): Promise<AuditLogRecord[]> {
  const rows = await listCollection<AuditLogRecord>("audit_logs");
  return rows
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .slice(0, limit);
}
