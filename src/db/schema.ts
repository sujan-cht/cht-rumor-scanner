import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * PostgreSQL-compatible SQLite Drizzle schema.
 * Uses TEXT ISO-8601 timestamps, TEXT UUID/ID keys, TEXT JSON payloads, and
 * integer booleans (mode: "boolean") so migrating to drizzle-orm/pg-core is
 * a straightforward type swap without altering domain logic.
 */

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull().default("editor"), // admin | editor | reviewer
  passwordHash: text("password_hash").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  csrfToken: text("csrf_token").notNull(),
  expiresAt: text("expires_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const factChecks = sqliteTable("fact_checks", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  titleBn: text("title_bn").notNull(),
  titleEn: text("title_en").notNull(),
  summaryBn: text("summary_bn").notNull(),
  summaryEn: text("summary_en").notNull(),
  verdict: text("verdict").notNull(), // VERDICT_KEYS
  district: text("district").notNull(), // rangamati | khagrachhari | bandarban | all_cht | national
  mediaType: text("media_type").notNull(), // photocard | image | video | text_quote | news_article | audio | mixed
  topicTagsJson: text("topic_tags_json").notNull().default("[]"),
  platformsJson: text("platforms_json").notNull().default("[]"),
  claimDate: text("claim_date"),
  firstPublishedAt: text("first_published_at").notNull(),
  lastUpdatedAt: text("last_updated_at").notNull(),
  claimedTextBn: text("claimed_text_bn").notNull(),
  claimedTextEn: text("claimed_text_en").notNull(),
  spreadSocialJson: text("spread_social_json").notNull().default("[]"),
  spreadMediaJson: text("spread_media_json").notNull().default("[]"),
  factEvidenceBn: text("fact_evidence_bn").notNull(),
  factEvidenceEn: text("fact_evidence_en").notNull(),
  competingPerspectivesBn: text("competing_perspectives_bn"),
  competingPerspectivesEn: text("competing_perspectives_en"),
  coverImageUrl: text("cover_image_url"),
  authorName: text("author_name").notNull().default("CHT Editorial Desk"),
  status: text("status").notNull().default("draft"), // draft | needs_review | published
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  isTrending: integer("is_trending", { mode: "boolean" }).notNull().default(false),
  isDemoTemplate: integer("is_demo_template", { mode: "boolean" }).notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const factFiles = sqliteTable("fact_files", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  titleBn: text("title_bn").notNull(),
  titleEn: text("title_en").notNull(),
  subtitleBn: text("subtitle_bn").notNull(),
  subtitleEn: text("subtitle_en").notNull(),
  incidentSummaryBn: text("incident_summary_bn").notNull(),
  incidentSummaryEn: text("incident_summary_en").notNull(),
  district: text("district").notNull(),
  status: text("status").notNull().default("published"),
  coverImageUrl: text("cover_image_url"),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  isDemoTemplate: integer("is_demo_template", { mode: "boolean" }).notNull().default(false),
  lastChangelogNoteBn: text("last_changelog_note_bn"),
  lastChangelogNoteEn: text("last_changelog_note_en"),
  firstPublishedAt: text("first_published_at").notNull(),
  lastUpdatedAt: text("last_updated_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const factFileItems = sqliteTable("fact_file_items", {
  id: text("id").primaryKey(),
  factFileId: text("fact_file_id")
    .notNull()
    .references(() => factFiles.id, { onDelete: "cascade" }),
  entryNumber: text("entry_number").notNull(), // "01", "02", "03"
  anchorSlug: text("anchor_slug").notNull(),
  titleBn: text("title_bn").notNull(),
  titleEn: text("title_en").notNull(),
  miniVerdict: text("mini_verdict").notNull(),
  claimedBn: text("claimed_bn").notNull(),
  claimedEn: text("claimed_en").notNull(),
  spreadSocialJson: text("spread_social_json").notNull().default("[]"),
  spreadMediaJson: text("spread_media_json").notNull().default("[]"),
  factBn: text("fact_bn").notNull(),
  factEn: text("fact_en").notNull(),
  competingPerspectivesBn: text("competing_perspectives_bn"),
  competingPerspectivesEn: text("competing_perspectives_en"),
  sourcesJson: text("sources_json").notNull().default("[]"),
  publishedAt: text("published_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const evidenceItems = sqliteTable("evidence_items", {
  id: text("id").primaryKey(),
  factCheckId: text("fact_check_id").references(() => factChecks.id, {
    onDelete: "set null",
  }),
  factFileItemId: text("fact_file_item_id").references(() => factFileItems.id, {
    onDelete: "set null",
  }),
  labelBn: text("label_bn").notNull(),
  labelEn: text("label_en").notNull(),
  evidenceType: text("evidence_type").notNull().default("screenshot"), // screenshot | photo | video_frame | document | webpage
  originalUrl: text("original_url"),
  archiveUrl: text("archive_url"),
  filePath: text("file_path"),
  sha256: text("sha256").notNull(),
  phash: text("phash"),
  mimeType: text("mime_type"),
  byteSize: integer("byte_size"),
  isRedacted: integer("is_redacted", { mode: "boolean" }).notNull().default(false),
  redactionNote: text("redaction_note"),
  capturedAt: text("captured_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const sourcesFlagged = sqliteTable("sources_flagged", {
  id: text("id").primaryKey(),
  factCheckId: text("fact_check_id")
    .notNull()
    .references(() => factChecks.id, { onDelete: "cascade" }),
  sourceCategory: text("source_category").notNull(), // social_media | news_outlet | impersonation_portal | messaging_group
  name: text("name").notNull(),
  platform: text("platform").notNull(),
  url: text("url"),
  archiveUrl: text("archive_url"),
  reachNote: text("reach_note"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const corrections = sqliteTable("corrections", {
  id: text("id").primaryKey(),
  factCheckId: text("fact_check_id").references(() => factChecks.id, {
    onDelete: "cascade",
  }),
  factFileId: text("fact_file_id").references(() => factFiles.id, {
    onDelete: "cascade",
  }),
  correctionType: text("correction_type").notNull(), // clarification | update | verdict_change | retraction
  noteBn: text("note_bn").notNull(),
  noteEn: text("note_en").notNull(),
  previousVerdict: text("previous_verdict"),
  newVerdict: text("new_verdict"),
  editorName: text("editor_name").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const triageSubmissions = sqliteTable("triage_submissions", {
  id: text("id").primaryKey(),
  trackingCode: text("tracking_code").notNull().unique(),
  sourceType: text("source_type").notNull().default("public_tip"), // public_tip | feed_hit
  claimText: text("claim_text").notNull(),
  suspectUrl: text("suspect_url"),
  district: text("district").notNull(),
  platform: text("platform").notNull(),
  submitterNote: text("submitter_note"),
  contactOptional: text("contact_optional"),
  attachmentPath: text("attachment_path"),
  attachmentSha256: text("attachment_sha256"),
  attachmentPhash: text("attachment_phash"),
  attachmentMime: text("attachment_mime"),
  status: text("status").notNull().default("new"), // new | investigating | needs_second_review | published | dismissed
  assignedToUserId: text("assigned_to_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  linkedFactCheckId: text("linked_fact_check_id").references(() => factChecks.id, {
    onDelete: "set null",
  }),
  reviewNote: text("review_note"),
  ipHash: text("ip_hash"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const feedSources = sqliteTable("feed_sources", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  feedType: text("feed_type").notNull().default("rss"), // rss | atom | gdelt
  url: text("url").notNull().unique(),
  language: text("language").notNull().default("mixed"),
  districtFocus: text("district_focus").notNull().default("all_cht"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  lastScannedAt: text("last_scanned_at"),
  lastStatus: text("last_status"),
  lastError: text("last_error"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const feedHits = sqliteTable("feed_hits", {
  id: text("id").primaryKey(),
  feedSourceId: text("feed_source_id")
    .notNull()
    .references(() => feedSources.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  url: text("url").notNull(),
  urlHash: text("url_hash").notNull().unique(),
  publishedAt: text("published_at"),
  snippet: text("snippet"),
  matchedDistrictsJson: text("matched_districts_json").notNull().default("[]"),
  matchedKeywordsJson: text("matched_keywords_json").notNull().default("[]"),
  riskScore: integer("risk_score").notNull().default(0),
  riskFlagsJson: text("risk_flags_json").notNull().default("[]"),
  clusterId: text("cluster_id"),
  status: text("status").notNull().default("new"), // new | flagged | sent_to_triage | dismissed
  triageId: text("triage_id").references(() => triageSubmissions.id, {
    onDelete: "set null",
  }),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const riskKeywords = sqliteTable("risk_keywords", {
  id: text("id").primaryKey(),
  term: text("term").notNull().unique(),
  normalizedTerm: text("normalized_term").notNull(),
  language: text("language").notNull().default("bn"),
  category: text("category").notNull(), // slur_dehumanizing | casualty_claim | fake_quote | recurring_trope | impersonation | district_cue
  severity: text("severity").notNull().default("medium"), // low | medium | high
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  note: text("note"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  userEmail: text("user_email").notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  detailsJson: text("details_json").notNull().default("{}"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const investigations = sqliteTable("investigations", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  category: text("category").notNull().default("i_unit"), // i_unit | research
  titleBn: text("title_bn").notNull(),
  titleEn: text("title_en").notNull(),
  summaryBn: text("summary_bn").notNull(),
  summaryEn: text("summary_en").notNull(),
  bodyBn: text("body_bn").notNull(),
  bodyEn: text("body_en").notNull(),
  district: text("district").notNull().default("all_cht"),
  coverImageUrl: text("cover_image_url"),
  authorName: text("author_name").notNull().default("CHT i-Unit Desk"),
  readingMinutes: integer("reading_minutes").notNull().default(6),
  isDemoTemplate: integer("is_demo_template", { mode: "boolean" }).notNull().default(false),
  publishedAt: text("published_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
