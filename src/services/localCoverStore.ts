const DB_NAME = 'hotdeals_cover_store';
const DB_VERSION = 1;
const STORE_NAME = 'covers';
export const LOCAL_COVER_PREFIX = 'idb-cover://';

const objectUrlCache = new Map<string, string>();
let dbPromise: Promise<IDBDatabase> | null = null;

export function isLocalCoverRef(url?: string | null): boolean {
  return Boolean(url && url.startsWith(LOCAL_COVER_PREFIX));
}

function getCoverIdFromRef(refUrl: string): string {
  return refUrl.slice(LOCAL_COVER_PREFIX.length);
}

function openCoverDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('indexeddb_unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('indexeddb_open_failed'));
    };
  });
  return dbPromise;
}

/**
 * Stores a compressed binary JPEG Blob inside IndexedDB (never Base64 in Firestore or localStorage).
 * Returns a stable idb-cover:// reference string.
 */
export async function saveLocalCoverBlob(blob: Blob, ownerUid?: string): Promise<string> {
  const safeUid = (ownerUid || 'user').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'user';
  const coverId = `${safeUid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const refUrl = `${LOCAL_COVER_PREFIX}${coverId}`;

  const db = await openCoverDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(blob, coverId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('indexeddb_write_failed'));
    tx.onabort = () => reject(tx.error ?? new Error('indexeddb_write_aborted'));
  });

  // Prime in-memory object URL cache for immediate zero-flicker display
  try {
    const objUrl = URL.createObjectURL(blob);
    objectUrlCache.set(refUrl, objUrl);
  } catch {
    // Ignore if createObjectURL fails; lazy loader will retry later
  }

  return refUrl;
}

/**
 * Resolves an idb-cover:// reference to a renderable browser Blob URL.
 */
export async function getLocalCoverObjectUrl(refUrl: string): Promise<string | undefined> {
  if (!isLocalCoverRef(refUrl)) return refUrl || undefined;

  const cached = objectUrlCache.get(refUrl);
  if (cached) return cached;

  try {
    const coverId = getCoverIdFromRef(refUrl);
    const db = await openCoverDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(coverId);
      req.onsuccess = () => {
        const result = req.result;
        resolve(result instanceof Blob ? result : undefined);
      };
      req.onerror = () => reject(req.error ?? new Error('indexeddb_read_failed'));
    });

    if (!blob) return undefined;
    const objUrl = URL.createObjectURL(blob);
    objectUrlCache.set(refUrl, objUrl);
    return objUrl;
  } catch (err) {
    console.error('[Local Cover Store] Failed to read cover blob:', err);
    return undefined;
  }
}

export function getCachedLocalCoverUrl(refUrl?: string | null): string | undefined {
  if (!refUrl) return undefined;
  if (!isLocalCoverRef(refUrl)) return refUrl;
  return objectUrlCache.get(refUrl);
}

export async function deleteLocalCoverBlob(refUrl?: string | null): Promise<void> {
  if (!refUrl || !isLocalCoverRef(refUrl)) return;
  const cached = objectUrlCache.get(refUrl);
  if (cached) {
    try {
      URL.revokeObjectURL(cached);
    } catch {
      // Ignore revoke error
    }
    objectUrlCache.delete(refUrl);
  }

  try {
    const coverId = getCoverIdFromRef(refUrl);
    const db = await openCoverDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(coverId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('indexeddb_delete_failed'));
    });
  } catch {
    // Non-fatal cleanup error
  }
}
