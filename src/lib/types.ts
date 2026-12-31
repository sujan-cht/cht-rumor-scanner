export interface FactCheckRecord {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  verdict: string;
  district: string;
  mediaType: string;
  topicTagsJson: string;
  platformsJson: string;
  claimDate: string | null;
  firstPublishedAt: string;
  lastUpdatedAt: string;
  claimedTextBn: string;
  claimedTextEn: string;
  spreadSocialJson: string;
  spreadMediaJson: string;
  factEvidenceBn: string;
  factEvidenceEn: string;
  competingPerspectivesBn: string | null;
  competingPerspectivesEn: string | null;
  coverImageUrl: string | null;
  authorName: string;
  status: string;
  isFeatured: boolean;
  isTrending: boolean;
  isDemoTemplate: boolean;
  viewCount: number;
  disorderType?: string | null;
  sevenType?: string | null;
  manipulationTacticsJson?: string | null;
  truthLeadBn?: string | null;
  truthLeadEn?: string | null;
  verificationChecksJson?: string | null;
  deletedAt?: string | null;
  deletedBy?: string | null;
  previousStatus?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FactFileRecord {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  incidentSummaryBn: string;
  incidentSummaryEn: string;
  district: string;
  status: string;
  coverImageUrl: string | null;
  isFeatured: boolean;
  isDemoTemplate: boolean;
  lastChangelogNoteBn: string | null;
  lastChangelogNoteEn: string | null;
  firstPublishedAt: string;
  lastUpdatedAt: string;
  deletedAt?: string | null;
  deletedBy?: string | null;
  previousStatus?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FactFileItemRecord {
  id: string;
  factFileId: string;
  entryNumber: string;
  anchorSlug: string;
  titleBn: string;
  titleEn: string;
  miniVerdict: string;
  claimedBn: string;
  claimedEn: string;
  spreadSocialJson: string;
  spreadMediaJson: string;
  factBn: string;
  factEn: string;
  competingPerspectivesBn: string | null;
  competingPerspectivesEn: string | null;
  sourcesJson: string;
  publishedAt: string;
  updatedAt: string;
}

export interface EvidenceItemRecord {
  id: string;
  factCheckId: string | null;
  factFileItemId: string | null;
  labelBn: string;
  labelEn: string;
  evidenceType: string;
  originalUrl: string | null;
  archiveUrl: string | null;
  filePath: string | null;
  sha256: string;
  phash: string | null;
  mimeType: string | null;
  byteSize: number | null;
  isRedacted: boolean;
  redactionNote: string | null;
  capturedAt: string;
  createdAt: string;
}

export interface CorrectionRecord {
  id: string;
  factCheckId: string | null;
  factFileId: string | null;
  correctionType: string;
  noteBn: string;
  noteEn: string;
  previousVerdict: string | null;
  newVerdict: string | null;
  editorName: string;
  createdAt: string;
}

export interface TriageSubmissionRecord {
  id: string;
  trackingCode: string;
  sourceType: string;
  claimText: string;
  suspectUrl: string | null;
  district: string;
  platform: string;
  submitterNote: string | null;
  contactOptional: string | null;
  attachmentPath: string | null;
  attachmentSha256: string | null;
  attachmentPhash: string | null;
  attachmentMime: string | null;
  status: string;
  assignedToUserId: string | null;
  linkedFactCheckId: string | null;
  reviewNote: string | null;
  ipHash: string | null;
  riskScore?: number;
  alertLevel?: string;
  disorderType?: string;
  matchedTargetsJson?: string;
  manipulationTacticsJson?: string;
  autoAlerted?: boolean;
  deletedAt?: string | null;
  deletedBy?: string | null;
  previousStatus?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FeedSourceRecord {
  id: string;
  name: string;
  feedType: string;
  url: string;
  language: string;
  districtFocus: string;
  isActive: boolean;
  lastScannedAt: string | null;
  lastStatus: string | null;
  lastError: string | null;
  createdAt: string;
}

export interface FeedHitRecord {
  id: string;
  feedSourceId: string;
  title: string;
  url: string;
  urlHash: string;
  publishedAt: string | null;
  snippet: string | null;
  matchedDistrictsJson: string;
  matchedKeywordsJson: string;
  riskScore: number;
  riskFlagsJson: string;
  alertLevel?: string;
  disorderType?: string;
  matchedTargetsJson?: string;
  manipulationTacticsJson?: string;
  clusterId: string | null;
  status: string;
  triageId: string | null;
  deletedAt?: string | null;
  deletedBy?: string | null;
  previousStatus?: string | null;
  createdAt: string;
}

export interface AdminAlertRecord {
  id: string;
  contentHash: string;
  sourceType: string;
  sourceLabel: string;
  title: string;
  excerpt: string;
  url: string | null;
  platform: string;
  districtsJson: string;
  matchedTargetsJson: string;
  matchedTermsJson: string;
  manipulationTacticsJson: string;
  reasonsBnJson: string;
  reasonsEnJson: string;
  riskScore: number;
  alertLevel: string;
  disorderType: string;
  linkedTriageId: string | null;
  linkedFeedHitId: string | null;
  deliveredChannelsJson: string;
  deliveryErrorsJson: string;
  status: string;
  reviewNote: string | null;
  deletedAt?: string | null;
  deletedBy?: string | null;
  previousStatus?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TrashEntityType =
  | "fact_check"
  | "fact_file"
  | "triage_submission"
  | "admin_alert"
  | "feed_hit";

export interface TrashItemSummary {
  id: string;
  entityType: TrashEntityType;
  titleBn: string;
  titleEn: string;
  previousStatus: string;
  deletedAt: string;
  deletedBy: string | null;
  slug?: string;
}

export interface RiskKeywordRecord {
  id: string;
  term: string;
  normalizedTerm: string;
  language: string;
  category: string;
  severity: string;
  isActive: boolean;
  note: string | null;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  userId: string | null;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  detailsJson: string;
  createdAt: string;
}

export interface InvestigationRecord {
  id: string;
  slug: string;
  category: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  bodyBn: string;
  bodyEn: string;
  district: string;
  coverImageUrl: string | null;
  authorName: string;
  readingMinutes: number;
  isDemoTemplate: boolean;
  publishedAt: string;
  updatedAt: string;
}
