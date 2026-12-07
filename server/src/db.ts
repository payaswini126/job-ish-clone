import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { seedWorkspace } from './seed.js';
export { newId } from './ids.js';

export type DB = Database.Database;

function resolveFile(): string {
  if (process.env.SQLITE_FILE) return process.env.SQLITE_FILE;
  // Vercel functions only have a writable /tmp.
  if (process.env.VERCEL) return '/tmp/hireish.sqlite';
  const dir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'hireish.sqlite');
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace TEXT NOT NULL,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  salary TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 2,
  position REAL NOT NULL DEFAULT 0,
  applied_at TEXT,
  last_activity_at TEXT NOT NULL,
  followed_up_at TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_apps_ws ON applications(workspace, stage);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace TEXT NOT NULL,
  application_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  stage TEXT,
  body TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_app ON events(application_id);
`;

let db: DB | null = null;


export function getDb(): DB {
  if (db) return db;
  let file = resolveFile();
  try {
    db = new Database(file);
  } catch (err) {
    console.warn(`Could not open ${file}, falling back to in-memory SQLite`, err);
    file = ':memory:';
    db = new Database(file);
  }
  db.pragma('journal_mode = WAL');
  db.exec(SCHEMA);
  return db;
}

/** Creates the workspace and loads demo data the first time it is seen. */
export function ensureWorkspace(id: string): void {
  const d = getDb();
  const row = d.prepare('SELECT id FROM workspaces WHERE id = ?').get(id);
  if (row) return;
  d.transaction(() => {
    d.prepare('INSERT OR IGNORE INTO workspaces (id, created_at) VALUES (?, ?)').run(id, new Date().toISOString());
    seedWorkspace(d, id);
  })();
}

export function resetWorkspace(id: string): void {
  const d = getDb();
  d.transaction(() => {
    d.prepare('DELETE FROM events WHERE workspace = ?').run(id);
    d.prepare('DELETE FROM applications WHERE workspace = ?').run(id);
    seedWorkspace(d, id);
  })();
}
