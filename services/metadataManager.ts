import * as SQLite from 'expo-sqlite';
import { TDMeta } from '../constants/metadata';
import { TDEntry, listAllFromTelegram } from './teleStore';

const db = SQLite.openDatabaseSync('teledrive.db');

let initialized = false;

function ensureInit() {
  if (initialized) return;
  db.execSync(`
    CREATE TABLE IF NOT EXISTS files (
      msg_id   INTEGER PRIMARY KEY,
      name     TEXT NOT NULL,
      mime     TEXT,
      size     INTEGER,
      folder   TEXT NOT NULL DEFAULT '/',
      tags     TEXT DEFAULT '[]',
      uploaded INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_folder   ON files(folder);
    CREATE INDEX IF NOT EXISTS idx_name     ON files(name);
    CREATE INDEX IF NOT EXISTS idx_uploaded ON files(uploaded DESC);
  `);
  initialized = true;
}

export interface DBFile {
  msg_id: number;
  name: string;
  mime: string | null;
  size: number | null;
  folder: string;
  tags: string;
  uploaded: number | null;
}

function rowToEntry(row: DBFile): TDEntry {
  return {
    msgId: row.msg_id,
    meta: {
      v: 1,
      app: 'teledrive',
      name: row.name,
      mime: row.mime ?? 'application/octet-stream',
      size: row.size ?? 0,
      folder: row.folder,
      tags: JSON.parse(row.tags || '[]'),
      uploaded: row.uploaded ?? 0,
    },
  };
}

export function upsertFile(msgId: number, meta: TDMeta): void {
  ensureInit();
  db.runSync(
    `INSERT OR REPLACE INTO files (msg_id, name, mime, size, folder, tags, uploaded)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      msgId,
      meta.name,
      meta.mime,
      meta.size,
      meta.folder,
      JSON.stringify(meta.tags),
      meta.uploaded,
    ]
  );
}

export function removeFile(msgId: number): void {
  ensureInit();
  db.runSync('DELETE FROM files WHERE msg_id = ?', [msgId]);
}

export function getFolderContents(folderPath: string): TDEntry[] {
  ensureInit();
  const rows = db.getAllSync<DBFile>(
    'SELECT * FROM files WHERE folder = ? ORDER BY name ASC',
    [folderPath]
  );
  return rows.map(rowToEntry);
}

export function getSubfolders(parentPath: string): string[] {
  ensureInit();
  const prefix = parentPath === '/' ? '/' : parentPath;
  const rows = db.getAllSync<{ folder: string }>(
    'SELECT DISTINCT folder FROM files WHERE folder LIKE ?',
    [`${prefix}/%`]
  );

  const subfolders = new Set<string>();
  for (const row of rows) {
    const relative = row.folder.slice(prefix.length);
    const parts = relative.split('/').filter(Boolean);
    if (parts.length > 0) {
      const subPath = prefix === '/' ? `/${parts[0]}` : `${prefix}/${parts[0]}`;
      subfolders.add(subPath);
    }
  }

  const folderRows = db.getAllSync<DBFile>(
    "SELECT * FROM files WHERE mime = 'folder' AND folder = ?",
    [parentPath]
  );
  for (const row of folderRows) {
    const folderPath =
      parentPath === '/' ? `/${row.name}` : `${parentPath}/${row.name}`;
    subfolders.add(folderPath);
  }

  return Array.from(subfolders).sort();
}

export function searchFiles(query: string): TDEntry[] {
  ensureInit();
  const rows = db.getAllSync<DBFile>(
    'SELECT * FROM files WHERE name LIKE ? ORDER BY uploaded DESC LIMIT 100',
    [`%${query}%`]
  );
  return rows.map(rowToEntry);
}

export function getFileById(msgId: number): TDEntry | null {
  ensureInit();
  const row = db.getFirstSync<DBFile>(
    'SELECT * FROM files WHERE msg_id = ?',
    [msgId]
  );
  return row ? rowToEntry(row) : null;
}

export async function syncFromTelegram(): Promise<number> {
  ensureInit();
  const entries = await listAllFromTelegram();

  db.withTransactionSync(() => {
    for (const entry of entries) {
      upsertFile(entry.msgId, entry.meta);
    }
  });

  return entries.length;
}

export function getFolderEntriesWithSubfolders(folderPath: string): {
  folders: { name: string; path: string }[];
  files: TDEntry[];
} {
  ensureInit();

  const subfolderPaths = getSubfolders(folderPath);
  const folders = subfolderPaths.map((path) => ({
    name: path.split('/').filter(Boolean).pop() ?? path,
    path,
  }));

  const allEntries = getFolderContents(folderPath);
  const files = allEntries.filter((e) => e.meta.mime !== 'folder');

  return {
    folders: folders.sort((a, b) => a.name.localeCompare(b.name)),
    files: files.sort((a, b) => a.meta.name.localeCompare(b.meta.name)),
  };
}
