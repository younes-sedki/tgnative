import { Buffer } from 'buffer';

export interface TDMeta {
  v: number;
  app: 'teledrive';
  name: string;
  mime: string;
  size: number;
  folder: string;
  tags: string[];
  uploaded: number;
}

export function parseMeta(caption: string): TDMeta | null {
  try {
    const json = caption.replace('#TD ', '');
    const meta = JSON.parse(json);
    if (meta.app === 'teledrive') return meta as TDMeta;
    return null;
  } catch {
    return null;
  }
}

export function serializeMeta(meta: TDMeta): string {
  return `#TD ${JSON.stringify(meta)}`;
}

export function encodeFolderPath(path: string): string {
  return Buffer.from(path, 'utf-8').toString('base64url');
}

export function decodeFolderPath(id: string): string {
  return Buffer.from(id, 'base64url').toString('utf-8');
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export const MAX_FILE_SIZE = 2 * 1024 * 1024 * 1024;
