import { DatabaseSync } from 'node:sqlite';
import { DB_PATH, ensureRuntimeDirectories } from '../core/config.ts';

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  ensureRuntimeDirectories();
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'analyst',
      theme_preference TEXT NOT NULL DEFAULT 'dark',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS revoked_tokens (
      token_hash TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_images (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      stored_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      width INTEGER,
      height INTEGER,
      exif_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      image_id TEXT NOT NULL,
      caption TEXT NOT NULL,
      source_url TEXT,
      verdict TEXT NOT NULL,
      confidence_score INTEGER NOT NULL,
      severity TEXT NOT NULL,
      summary_explanation TEXT NOT NULL,
      report_json TEXT NOT NULL,
      provider_mode TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (image_id) REFERENCES uploaded_images(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS evidence_items (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      publisher TEXT NOT NULL,
      published_date TEXT,
      snippet TEXT NOT NULL,
      claim_association TEXT NOT NULL,
      classification TEXT NOT NULL,
      credibility_score INTEGER NOT NULL,
      credibility_rationale TEXT NOT NULL,
      retrieved_at TEXT NOT NULL,
      FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_reports_user_created ON reports(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_reports_user_verdict ON reports(user_id, verdict);
    CREATE INDEX IF NOT EXISTS idx_images_user ON uploaded_images(user_id);
    CREATE INDEX IF NOT EXISTS idx_evidence_report ON evidence_items(report_id);
  `);
}

export function checkDatabaseHealth(): boolean {
  try {
    const db = getDb();
    const row = db.prepare('SELECT 1 AS ok').get() as { ok: number } | undefined;
    return row?.ok === 1;
  } catch {
    return false;
  }
}

export function pruneExpiredRevokedTokens(): void {
  try {
    const db = getDb();
    db.prepare('DELETE FROM revoked_tokens WHERE expires_at < ?').run(Date.now());
  } catch {
    // Non-fatal cleanup error.
  }
}
