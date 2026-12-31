import { z } from "zod";
import { VERDICT_KEYS } from "./constants";

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (v) => {
      if (!v) return true;
      try {
        const u = new URL(v);
        return u.protocol === "http:" || u.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with http:// or https://" }
  );

export const loginSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(6).max(200),
});

export const triageSubmitSchema = z.object({
  claimText: z.string().trim().min(10, "Claim description must be at least 10 characters.").max(3000),
  suspectUrl: safeHttpUrlSchema.optional().or(z.literal("")),
  district: z.enum(["rangamati", "khagrachhari", "bandarban", "all_cht", "national"]),
  platform: z.enum(["facebook", "youtube", "x", "tiktok", "mainstream_media", "messaging", "other"]),
  submitterNote: z.string().trim().max(1500).optional().or(z.literal("")),
  contactOptional: z.string().trim().max(200).optional().or(z.literal("")),
  sourceType: z.enum(["public_tip", "bookmarklet", "pwa_share", "analyzer_report"]).optional(),
});

export const triageUpdateSchema = z.object({
  status: z.enum(["new", "investigating", "needs_second_review", "published", "dismissed"]).optional(),
  reviewNote: z.string().trim().max(2000).optional(),
  linkedFactCheckId: z.string().trim().max(100).nullable().optional(),
});

export const factCheckCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only."),
  titleBn: z.string().trim().min(5).max(300),
  titleEn: z.string().trim().min(5).max(300),
  summaryBn: z.string().trim().min(10).max(1000),
  summaryEn: z.string().trim().min(10).max(1000),
  verdict: z.enum(VERDICT_KEYS),
  district: z.enum(["rangamati", "khagrachhari", "bandarban", "all_cht", "national"]),
  mediaType: z.enum(["photocard", "image", "video", "text_quote", "news_article", "audio", "mixed"]),
  topicTags: z.array(z.string().trim().max(60)).max(12).default([]),
  platforms: z.array(z.string().trim().max(60)).max(10).default([]),
  claimDate: z.string().trim().max(40).optional().or(z.literal("")),
  claimedTextBn: z.string().trim().min(5).max(4000),
  claimedTextEn: z.string().trim().min(5).max(4000),
  spreadSocial: z.array(z.object({ name: z.string().trim().max(200), platform: z.string().trim().max(60), url: safeHttpUrlSchema.optional().or(z.literal("")), archiveUrl: safeHttpUrlSchema.optional().or(z.literal("")) })).max(30).default([]),
  spreadMedia: z.array(z.object({ name: z.string().trim().max(200), url: safeHttpUrlSchema.optional().or(z.literal("")), archiveUrl: safeHttpUrlSchema.optional().or(z.literal("")) })).max(30).default([]),
  factEvidenceBn: z.string().trim().min(10).max(12000),
  factEvidenceEn: z.string().trim().min(10).max(12000),
  competingPerspectivesBn: z.string().trim().max(6000).optional().or(z.literal("")),
  competingPerspectivesEn: z.string().trim().max(6000).optional().or(z.literal("")),
  coverImageUrl: z.string().trim().max(500).optional().or(z.literal("")),
  authorName: z.string().trim().max(120).optional(),
  status: z.enum(["draft", "needs_review", "published"]).default("draft"),
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isDemoTemplate: z.boolean().default(false),
  correctionNoteBn: z.string().trim().max(1000).optional(),
  correctionNoteEn: z.string().trim().max(1000).optional(),
  disorderType: z.enum(["misinformation", "disinformation", "malinformation", "hate_speech", "propaganda", ""]).optional(),
  sevenType: z.enum(["satire_parody", "false_connection", "misleading_content", "false_context", "imposter_content", "manipulated_content", "fabricated_content", ""]).optional(),
  manipulationTactics: z.array(z.string().trim().max(60)).max(12).optional(),
  truthLeadBn: z.string().trim().max(1000).optional().or(z.literal("")),
  truthLeadEn: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const correctionCreateSchema = z.object({
  factCheckId: z.string().trim().min(1).optional(),
  factFileId: z.string().trim().min(1).optional(),
  correctionType: z.enum(["clarification", "update", "verdict_change", "retraction"]),
  noteBn: z.string().trim().min(5).max(1500),
  noteEn: z.string().trim().min(5).max(1500),
  previousVerdict: z.string().trim().max(40).optional(),
  newVerdict: z.string().trim().max(40).optional(),
});

export const feedSourceCreateSchema = z.object({
  name: z.string().trim().min(2).max(150),
  feedType: z.enum(["rss", "atom", "gdelt"]),
  url: z.string().trim().url().max(1000),
  language: z.enum(["bn", "en", "mixed"]).default("mixed"),
  districtFocus: z.enum(["all_cht", "rangamati", "khagrachhari", "bandarban", "national"]).default("all_cht"),
  isActive: z.boolean().default(true),
});

export const riskKeywordCreateSchema = z.object({
  term: z.string().trim().min(2).max(120),
  language: z.enum(["bn", "en", "mixed"]).default("bn"),
  category: z.enum([
    "slur_dehumanizing",
    "incitement_violence",
    "casualty_claim",
    "fake_quote",
    "recurring_trope",
    "impersonation",
    "malinformation_doxxing",
    "urgency_viral_chain",
    "recycled_media_cue",
    "district_cue",
  ]),
  severity: z.enum(["low", "medium", "high"]).default("medium"),
  note: z.string().trim().max(400).optional().or(z.literal("")),
});

export const alertIngestItemSchema = z.object({
  title: z.string().trim().min(4).max(320),
  text: z.string().trim().max(4000).optional().or(z.literal("")),
  url: safeHttpUrlSchema.optional().or(z.literal("")),
  platform: z.string().trim().max(60).optional(),
  sourceLabel: z.string().trim().max(140).optional(),
});

export const alertIngestSchema = z.union([
  alertIngestItemSchema,
  z.object({ items: z.array(alertIngestItemSchema).min(1).max(30) }),
]);

export const alertUpdateSchema = z.object({
  id: z.string().trim().min(1).max(120).optional(),
  action: z.enum(["mark_read", "mark_reviewing", "dismiss", "promote_triage", "mark_all_read"]).optional(),
  reviewNote: z.string().trim().max(1000).optional(),
});

export const urlScanRequestSchema = z.object({
  url: z.string().trim().url().max(1500),
});

export const aiAssistRequestSchema = z.object({
  claimText: z.string().trim().min(8).max(3000),
  district: z.enum(["rangamati", "khagrachhari", "bandarban", "all_cht", "national"]).default("all_cht"),
  language: z.enum(["bn", "en"]).default("bn"),
});

export const factFileItemCreateSchema = z.object({
  factFileId: z.string().trim().min(1),
  entryNumber: z.string().trim().min(1).max(10),
  titleBn: z.string().trim().min(3).max(300),
  titleEn: z.string().trim().min(3).max(300),
  miniVerdict: z.enum(VERDICT_KEYS),
  claimedBn: z.string().trim().min(5).max(3000),
  claimedEn: z.string().trim().min(5).max(3000),
  factBn: z.string().trim().min(5).max(6000),
  factEn: z.string().trim().min(5).max(6000),
  competingPerspectivesBn: z.string().trim().max(3000).optional().or(z.literal("")),
  competingPerspectivesEn: z.string().trim().max(3000).optional().or(z.literal("")),
});

export const factFileCreateSchema = z.object({
  slug: z.string().trim().min(3).max(120).regex(/^[a-z0-9-]+$/),
  titleBn: z.string().trim().min(5).max(300),
  titleEn: z.string().trim().min(5).max(300),
  subtitleBn: z.string().trim().min(5).max(600),
  subtitleEn: z.string().trim().min(5).max(600),
  incidentSummaryBn: z.string().trim().min(10).max(5000),
  incidentSummaryEn: z.string().trim().min(10).max(5000),
  district: z.enum(["rangamati", "khagrachhari", "bandarban", "all_cht", "national"]),
  status: z.enum(["draft", "published"]).default("draft"),
  isFeatured: z.boolean().default(false),
  isDemoTemplate: z.boolean().default(false),
  lastChangelogNoteBn: z.string().trim().max(500).optional(),
  lastChangelogNoteEn: z.string().trim().max(500).optional(),
});
