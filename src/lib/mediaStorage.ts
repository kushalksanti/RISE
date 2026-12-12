import { AttachmentKind, ChatAttachment } from '../types/database';

const DB_NAME = 'rise_mentorship_media_db_v1';
const STORE_NAME = 'attachments';
const DB_VERSION = 1;
const MAX_CHAT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'svg',
  'mp4', 'webm', 'mov',
  'mp3', 'wav', 'ogg', 'm4a',
  'pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'txt', 'csv', 'zip', 'md',
]);

// In-memory cache so object URLs stay responsive within the session
const objectUrlCache = new Map<string, string>();
const fallbackDataUrlCache = new Map<string, string>();

type CloudUploader = (id: string, file: Blob, fileName: string, mimeType: string) => Promise<string | null>;
let cloudMediaUploader: CloudUploader | null = null;

export function registerCloudMediaUploader(uploader: CloudUploader | null): void {
  cloudMediaUploader = uploader;
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open media database'));
  });
}

export async function saveMediaBlob(id: string, blob: Blob, mimeType: string): Promise<void> {
  try {
    const url = URL.createObjectURL(blob);
    objectUrlCache.set(id, url);
  } catch {
    // Ignore object URL errors
  }

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({ id, blob, mimeType, savedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    if (blob.size <= 1.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          fallbackDataUrlCache.set(id, reader.result);
        }
      };
      reader.readAsDataURL(blob);
    }
  }
}

export async function getMediaObjectUrl(id: string, previewUrl?: string): Promise<string | null> {
  // Prefer remote HTTPS cloud URL if already available
  if (previewUrl && (previewUrl.startsWith('https://') || previewUrl.startsWith('http://'))) {
    return previewUrl;
  }
  if (objectUrlCache.has(id)) {
    return objectUrlCache.get(id)!;
  }
  if (fallbackDataUrlCache.has(id)) {
    return fallbackDataUrlCache.get(id)!;
  }

  try {
    const db = await openMediaDb();
    const record = await new Promise<{ id: string; blob: Blob; mimeType: string } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }
    );
    db.close();

    if (record?.blob) {
      const url = URL.createObjectURL(record.blob);
      objectUrlCache.set(id, url);
      return url;
    }
  } catch {
    // Ignore IDB read errors
  }

  return previewUrl || null;
}

export function classifyFileKind(mimeType: string, fileName: string): AttachmentKind {
  const mime = (mimeType || '').toLowerCase();
  const ext = (fileName.split('.').pop() || '').toLowerCase();

  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) {
    return 'image';
  }
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov', 'avi', 'mkv', 'm4v', 'ogv'].includes(ext)) {
    return 'video';
  }
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'].includes(ext)) {
    return 'audio';
  }
  return 'file';
}

export function validateAttachmentFile(file: File | Blob, fileName: string): { valid: boolean; reason?: string } {
  if (file.size > MAX_CHAT_FILE_BYTES) {
    return { valid: false, reason: `File "${fileName}" exceeds the 15 MB limit.` };
  }
  const ext = (fileName.split('.').pop() || '').toLowerCase();
  if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
    return { valid: false, reason: `File type ".${ext}" is not permitted for security reasons.` };
  }
  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDuration(seconds?: number): string {
  if (!seconds || seconds < 0 || !Number.isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function probeMediaDuration(url: string, kind: 'video' | 'audio'): Promise<number | undefined> {
  return new Promise((resolve) => {
    const el = document.createElement(kind);
    el.preload = 'metadata';
    const cleanup = () => {
      el.src = '';
    };
    el.onloadedmetadata = () => {
      const dur = Number.isFinite(el.duration) ? Math.round(el.duration) : undefined;
      cleanup();
      resolve(dur);
    };
    el.onerror = () => {
      cleanup();
      resolve(undefined);
    };
    el.src = url;
  });
}

export async function prepareChatAttachment(file: File | Blob, customName?: string): Promise<ChatAttachment> {
  const fileName =
    customName || (file instanceof File ? file.name : `recording-${Date.now()}.webm`);
  const check = validateAttachmentFile(file, fileName);
  if (!check.valid) {
    throw new Error(check.reason || 'Invalid attachment');
  }

  const mimeType = file.type || 'application/octet-stream';
  const kind = classifyFileKind(mimeType, fileName);
  const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  await saveMediaBlob(id, file, mimeType);

  let remoteUrl: string | undefined;
  if (cloudMediaUploader) {
    try {
      const uploaded = await cloudMediaUploader(id, file, fileName, mimeType);
      if (uploaded) remoteUrl = uploaded;
    } catch {
      // Fallback to local preview if upload fails
    }
  }

  let previewUrl: string | undefined;
  if (!remoteUrl && kind === 'image' && file.size <= 350 * 1024) {
    try {
      previewUrl = await readAsDataUrl(file);
    } catch {
      // Optional inline preview
    }
  }

  let durationSec: number | undefined;
  if (kind === 'video' || kind === 'audio') {
    const tempUrl = URL.createObjectURL(file);
    durationSec = await probeMediaDuration(tempUrl, kind);
    URL.revokeObjectURL(tempUrl);
  }

  return {
    id,
    name: fileName,
    mimeType,
    size: file.size,
    kind,
    url: remoteUrl,
    previewUrl: remoteUrl || previewUrl,
    durationSec,
  };
}
