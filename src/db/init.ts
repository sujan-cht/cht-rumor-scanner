import type Database from "better-sqlite3";

/**
 * Ensures all tables exist cleanly for zero-config local execution.
 * Keeps DDL strictly aligned with src/db/schema.ts.
 */
export function ensureSchema(sqlite: Database.Database): void {
  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'editor',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      csrf_token TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS fact_checks (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title_bn TEXT NOT NULL,
      title_en TEXT NOT NULL,
      summary_bn TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      verdict TEXT NOT NULL,
      district TEXT NOT NULL,
      media_type TEXT NOT NULL,
      topic_tags_json TEXT NOT NULL DEFAULT '[]',
      platforms_json TEXT NOT NULL DEFAULT '[]',
      claim_date TEXT,
      first_published_at TEXT NOT NULL,
      last_updated_at TEXT NOT NULL,
      claimed_text_bn TEXT NOT NULL,
      claimed_text_en TEXT NOT NULL,
      spread_social_json TEXT NOT NULL DEFAULT '[]',
      spread_media_json TEXT NOT NULL DEFAULT '[]',
      fact_evidence_bn TEXT NOT NULL,
      fact_evidence_en TEXT NOT NULL,
      competing_perspectives_bn TEXT,
      competing_perspectives_en TEXT,
      cover_image_url TEXT,
      author_name TEXT NOT NULL DEFAULT 'CHT Editorial Desk',
      status TEXT NOT NULL DEFAULT 'draft',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_trending INTEGER NOT NULL DEFAULT 0,
      is_demo_template INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS fact_files (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title_bn TEXT NOT NULL,
      title_en TEXT NOT NULL,
      subtitle_bn TEXT NOT NULL,
      subtitle_en TEXT NOT NULL,
      incident_summary_bn TEXT NOT NULL,
      incident_summary_en TEXT NOT NULL,
      district TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      cover_image_url TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_demo_template INTEGER NOT NULL DEFAULT 0,
      last_changelog_note_bn TEXT,
      last_changelog_note_en TEXT,
      first_published_at TEXT NOT NULL,
      last_updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS fact_file_items (
      id TEXT PRIMARY KEY,
      fact_file_id TEXT NOT NULL REFERENCES fact_files(id) ON DELETE CASCADE,
      entry_number TEXT NOT NULL,
      anchor_slug TEXT NOT NULL,
      title_bn TEXT NOT NULL,
      title_en TEXT NOT NULL,
      mini_verdict TEXT NOT NULL,
      claimed_bn TEXT NOT NULL,
      claimed_en TEXT NOT NULL,
      spread_social_json TEXT NOT NULL DEFAULT '[]',
      spread_media_json TEXT NOT NULL DEFAULT '[]',
      fact_bn TEXT NOT NULL,
      fact_en TEXT NOT NULL,
      competing_perspectives_bn TEXT,
      competing_perspectives_en TEXT,
      sources_json TEXT NOT NULL DEFAULT '[]',
      published_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS evidence_items (
      id TEXT PRIMARY KEY,
      fact_check_id TEXT REFERENCES fact_checks(id) ON DELETE SET NULL,
      fact_file_item_id TEXT REFERENCES fact_file_items(id) ON DELETE SET NULL,
      label_bn TEXT NOT NULL,
      label_en TEXT NOT NULL,
      evidence_type TEXT NOT NULL DEFAULT 'screenshot',
      original_url TEXT,
      archive_url TEXT,
      file_path TEXT,
      sha256 TEXT NOT NULL,
      phash TEXT,
      mime_type TEXT,
      byte_size INTEGER,
      is_redacted INTEGER NOT NULL DEFAULT 0,
      redaction_note TEXT,
      captured_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sources_flagged (
      id TEXT PRIMARY KEY,
      fact_check_id TEXT NOT NULL REFERENCES fact_checks(id) ON DELETE CASCADE,
      source_category TEXT NOT NULL,
      name TEXT NOT NULL,
      platform TEXT NOT NULL,
      url TEXT,
      archive_url TEXT,
      reach_note TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS corrections (
      id TEXT PRIMARY KEY,
      fact_check_id TEXT REFERENCES fact_checks(id) ON DELETE CASCADE,
      fact_file_id TEXT REFERENCES fact_files(id) ON DELETE CASCADE,
      correction_type TEXT NOT NULL,
      note_bn TEXT NOT NULL,
      note_en TEXT NOT NULL,
      previous_verdict TEXT,
      new_verdict TEXT,
      editor_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS triage_submissions (
      id TEXT PRIMARY KEY,
      tracking_code TEXT NOT NULL UNIQUE,
      source_type TEXT NOT NULL DEFAULT 'public_tip',
      claim_text TEXT NOT NULL,
      suspect_url TEXT,
      district TEXT NOT NULL,
      platform TEXT NOT NULL,
      submitter_note TEXT,
      contact_optional TEXT,
      attachment_path TEXT,
      attachment_sha256 TEXT,
      attachment_phash TEXT,
      attachment_mime TEXT,
      status TEXT NOT NULL DEFAULT 'new',
      assigned_to_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      linked_fact_check_id TEXT REFERENCES fact_checks(id) ON DELETE SET NULL,
      review_note TEXT,
      ip_hash TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS feed_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      feed_type TEXT NOT NULL DEFAULT 'rss',
      url TEXT NOT NULL UNIQUE,
      language TEXT NOT NULL DEFAULT 'mixed',
      district_focus TEXT NOT NULL DEFAULT 'all_cht',
      is_active INTEGER NOT NULL DEFAULT 1,
      last_scanned_at TEXT,
      last_status TEXT,
      last_error TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS feed_hits (
      id TEXT PRIMARY KEY,
      feed_source_id TEXT NOT NULL REFERENCES feed_sources(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      url_hash TEXT NOT NULL UNIQUE,
      published_at TEXT,
      snippet TEXT,
      matched_districts_json TEXT NOT NULL DEFAULT '[]',
      matched_keywords_json TEXT NOT NULL DEFAULT '[]',
      risk_score INTEGER NOT NULL DEFAULT 0,
      risk_flags_json TEXT NOT NULL DEFAULT '[]',
      cluster_id TEXT,
      status TEXT NOT NULL DEFAULT 'new',
      triage_id TEXT REFERENCES triage_submissions(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS risk_keywords (
      id TEXT PRIMARY KEY,
      term TEXT NOT NULL UNIQUE,
      normalized_term TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'bn',
      category TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'medium',
      is_active INTEGER NOT NULL DEFAULT 1,
      note TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      user_email TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS investigations (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'i_unit',
      title_bn TEXT NOT NULL,
      title_en TEXT NOT NULL,
      summary_bn TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      body_bn TEXT NOT NULL,
      body_en TEXT NOT NULL,
      district TEXT NOT NULL DEFAULT 'all_cht',
      cover_image_url TEXT,
      author_name TEXT NOT NULL DEFAULT 'CHT i-Unit Desk',
      reading_minutes INTEGER NOT NULL DEFAULT 6,
      is_demo_template INTEGER NOT NULL DEFAULT 0,
      published_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_fact_checks_status_pub ON fact_checks(status, first_published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_fact_checks_district ON fact_checks(district);
    CREATE INDEX IF NOT EXISTS idx_fact_checks_verdict ON fact_checks(verdict);
    CREATE INDEX IF NOT EXISTS idx_feed_hits_created ON feed_hits(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_triage_status ON triage_submissions(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_evidence_phash ON evidence_items(phash);
  `);
}
