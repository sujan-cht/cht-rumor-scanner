export type VerdictGroup =
  | "FALSE"
  | "MISLEADING"
  | "ALTERED_AI"
  | "OUT_OF_CONTEXT"
  | "TRUE";

export type TacticKey =
  | "recycled_video"
  | "fake_notice"
  | "ai_edited"
  | "misleading_claim"
  | "hate_speech"
  | "death_hoax";

export type AreaKey =
  | "rangamati"
  | "khagrachhari"
  | "bandarban"
  | "kaptai"
  | "dighinala"
  | "sajek"
  | "baghaichhari"
  | "ruma"
  | "thanchi";

export interface PartnerSource {
  id: string;
  name: string;
  nameBn: string;
  website: string;
  matchKey: string;
  focusBn: string;
  focusEn: string;
  badgeCode: string;
  accentColor: string;
}

export interface EditorialFactCheck {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  quickTruthBn: string;
  quickTruthEn: string;
  claimedTextBn: string;
  claimedTextEn: string;
  factEvidenceBn: string;
  factEvidenceEn: string;
  conclusionBn: string;
  conclusionEn: string;
  verificationStepsBn: string[];
  verificationStepsEn: string[];
  geoVerificationBn: string;
  geoVerificationEn: string;
  competingPerspectivesBn: string | null;
  competingPerspectivesEn: string | null;
  verdict: string;
  verdictGroup: VerdictGroup;
  district: string;
  areaTags: AreaKey[];
  tacticKey: TacticKey;
  mediaType: string;
  platforms: string[];
  sourceOutlet: string;
  sourceUrl: string;
  coverImageUrl: string;
  isSensitive: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  trendingRank: number | null;
  velocityLabelBn: string;
  velocityLabelEn: string;
  publishedAt: string;
  updatedAt: string;
  claimDate: string | null;
  authorName: string;
  originalVisualCaptionBn: string;
  originalVisualCaptionEn: string;
  debunkedVisualCaptionBn: string;
  debunkedVisualCaptionEn: string;
}

export interface SubmittedCaseRecord {
  trackingId: string;
  claimText: string;
  suspectUrl: string;
  district: string;
  submittedAt: string;
  stage: "submitted" | "investigating" | "published";
  linkedSlug?: string;
}
