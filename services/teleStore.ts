import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system';
import { CustomFile } from 'telegram/client/uploads';
import { Api } from 'telegram/tl';
import { serializeMeta, TDMeta, parseMeta } from '../constants/metadata';
import { getClient } from './telegram';

export interface TDFile {
  name: string;
  mime: string;
  size: number;
  folder: string;
  tags?: string[];
  localUri: string;
}

export interface TDEntry {
  msgId: number;
  meta: TDMeta;
}

function isFloodWaitError(err: unknown): err is { seconds: number } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'seconds' in err &&
    typeof (err as { seconds: unknown }).seconds === 'number'
  );
}

async function withFloodWaitRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    if (isFloodWaitError(err) && retries > 0) {
      const seconds = (err as { seconds: number }).seconds;
      await new Promise((r) => setTimeout(r, seconds * 1000));
      return withFloodWaitRetry(fn, retries - 1);
    }
    throw err;
  }
}

export async function uploadFile(
  file: TDFile,
  onProgress?: (progress: number) => void
): Promise<number> {
  return withFloodWaitRetry(async () => {
    const client = await getClient();

    const base64 = await FileSystem.readAsStringAsync(file.localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const buffer = Buffer.from(base64, 'base64');

    onProgress?.(0.1);

    const uploaded = await client.uploadFile({
      file: new CustomFile(file.name, file.size, file.localUri, buffer),
      workers: 4,
      onProgress: (progress) => {
        onProgress?.(0.1 + progress * 0.7);
      },
    });

    const meta: TDMeta = {
      v: 1,
      app: 'teledrive',
      name: file.name,
      mime: file.mime,
      size: file.size,
      folder: file.folder,
      tags: file.tags ?? [],
      uploaded: Math.floor(Date.now() / 1000),
    };

    onProgress?.(0.85);

    const result = await client.sendFile('me', {
      file: uploaded,
      caption: serializeMeta(meta),
      forceDocument: true,
    });

    onProgress?.(1);

    const msg = result as Api.Message;
    return msg.id!;
  });
}

export async function createFolder(name: string, parentFolder: string): Promise<number> {
  const client = await getClient();

  const meta: TDMeta = {
    v: 1,
    app: 'teledrive',
    name,
    mime: 'folder',
    size: 0,
    folder: parentFolder,
    tags: [],
    uploaded: Math.floor(Date.now() / 1000),
  };

  const result = await client.sendMessage('me', {
    message: serializeMeta(meta),
  });

  const msg = result as Api.Message;
  return msg.id!;
}

export async function listAllFromTelegram(): Promise<TDEntry[]> {
  const client = await getClient();
  const entries: TDEntry[] = [];

  for await (const msg of client.iterMessages('me', {
    search: '#TD',
    limit: 500,
  })) {
    const meta = parseMeta(msg.message ?? '');
    if (meta) {
      entries.push({ msgId: msg.id!, meta });
    }
  }

  return entries;
}

export async function listFolder(folderPath: string): Promise<TDEntry[]> {
  const client = await getClient();
  const entries: TDEntry[] = [];

  for await (const msg of client.iterMessages('me', {
    search: '#TD',
    limit: 500,
  })) {
    const meta = parseMeta(msg.message ?? '');
    if (meta && meta.folder === folderPath) {
      entries.push({ msgId: msg.id!, meta });
    }
  }

  return entries;
}

export async function deleteFile(msgId: number): Promise<void> {
  const client = await getClient();
  await client.deleteMessages('me', [msgId], { revoke: true });
}

export async function updateMeta(msgId: number, patch: Partial<TDMeta>): Promise<void> {
  const client = await getClient();
  const [msg] = await client.getMessages('me', { ids: [msgId] });
  const existing = parseMeta(msg?.message ?? '');
  if (!existing) return;

  const updated = { ...existing, ...patch };
  await client.editMessage('me', {
    message: msgId,
    text: serializeMeta(updated),
  });
}

export async function downloadFile(
  msgId: number,
  fileName: string
): Promise<string> {
  const client = await getClient();
  const [msg] = await client.getMessages('me', { ids: [msgId] });
  if (!msg || !msg.media) throw new Error('File not found');

  const dest = `${FileSystem.documentDirectory}${fileName}`;
  const buffer = await client.downloadMedia(msg, {});

  if (!buffer) throw new Error('Download failed');

  const base64 =
    typeof buffer === 'string'
      ? Buffer.from(buffer).toString('base64')
      : Buffer.from(buffer as Buffer).toString('base64');

  await FileSystem.writeAsStringAsync(dest, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return dest;
}

export async function getMessageMediaUri(msgId: number): Promise<string | null> {
  const client = await getClient();
  const [msg] = await client.getMessages('me', { ids: [msgId] });
  if (!msg || !msg.media) return null;

  const buffer = await client.downloadMedia(msg, {});
  if (!buffer) return null;

  const base64 =
    typeof buffer === 'string'
      ? Buffer.from(buffer).toString('base64')
      : Buffer.from(buffer as Buffer).toString('base64');

  const dest = `${FileSystem.cacheDirectory}preview_${msgId}`;
  await FileSystem.writeAsStringAsync(dest, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return dest;
}
