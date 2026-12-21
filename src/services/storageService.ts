import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Language } from '../types';
import {
  auth,
  getCandidateStorageBuckets,
  getStorageForBucket,
  isFirebaseConfigured,
  resolvedStorageBucket,
} from './firebase';
import { saveLocalCoverBlob } from './localCoverStore';

const MAX_COVER_DIMENSION = 1080;
const COVER_JPEG_QUALITY = 0.78;

let cachedWorkingBucket: string | null = null;

function sanitizePathSegment(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.slice(0, 64) || 'user';
}

interface StorageLikeError {
  name?: string;
  code?: string;
  status_?: number;
  status?: number;
  serverResponse?: string | null;
  customData?: Record<string, unknown> & {
    serverResponse?: string | null;
    _baseMessage?: string;
  };
  message?: string;
  _diagnosticBucket?: string;
  _diagnosticFullPath?: string;
  _diagnosticStoragePath?: string;
  _diagnosticBlobSize?: number | null;
  _diagnosticBlobType?: string | null;
  _diagnosticSameApp?: boolean;
}

function shouldRetryAlternateBucket(error: unknown): boolean {
  const err = (error ?? {}) as StorageLikeError;
  const status = err.status_ ?? err.status;
  const code = err.code ?? '';
  const serverResponse = String(err.serverResponse ?? err.customData?.serverResponse ?? '');
  const message = String(err.message ?? '');

  if (status === 404) return true;
  if (
    code === 'storage/bucket-not-found' ||
    code === 'storage/object-not-found' ||
    code === 'storage/unknown'
  ) {
    return true;
  }
  return /404|not\s*found|does\s+not\s+exist/i.test(`${serverResponse} ${message}`);
}

function buildDiagnosticObject(error: unknown, fallbackBucket = '', fallbackPath = '') {
  const err = (error ?? {}) as StorageLikeError;
  const bucket =
    err._diagnosticBucket ||
    fallbackBucket ||
    auth?.app?.options?.storageBucket ||
    resolvedStorageBucket ||
    '';
  const storagePath = err._diagnosticStoragePath || fallbackPath || '';
  const fullPath =
    err._diagnosticFullPath ||
    (bucket && storagePath ? `gs://${bucket}/${storagePath}` : storagePath);
  const serverResponse =
    err.serverResponse ?? err.customData?.serverResponse ?? null;

  return {
    name: err.name ?? 'Error',
    code: err.code ?? 'unknown',
    message: err.message ?? String(error),
    status_: err.status_ ?? err.status ?? null,
    customData: err.customData ?? null,
    serverResponse,
    bucket: bucket || null,
    fullPath: fullPath || null,
    authenticatedUid: auth?.currentUser?.uid ?? null,
    sameAppInstance: err._diagnosticSameApp ?? null,
    blobSize: err._diagnosticBlobSize ?? null,
    blobType: err._diagnosticBlobType ?? null,
  };
}

function safeJsonStringify(value: unknown): string {
  const seen = new WeakSet<object>();
  try {
    return JSON.stringify(
      value,
      (_key, val) => {
        if (typeof val === 'object' && val !== null) {
          if (seen.has(val)) return '[Circular]';
          seen.add(val);
        }
        return val;
      },
      2
    );
  } catch (e) {
    return String(e);
  }
}

function logStorageUploadError(
  error: unknown,
  storageBucket: string,
  storagePath: string
): void {
  const payload = buildDiagnosticObject(error, storageBucket, storagePath);
  console.error('[Firebase Storage Upload Error]\n' + safeJsonStringify(payload));
}

/**
 * Compresses an image File into a validated, non-empty JPEG Blob (never Base64).
 */
export function compressImageToJpegBlob(
  file: File,
  maxDimension: number = MAX_COVER_DIMENSION,
  quality: number = COVER_JPEG_QUALITY
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('invalid_image_type'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const sourceWidth = img.naturalWidth || img.width;
        const sourceHeight = img.naturalHeight || img.height;
        if (!sourceWidth || !sourceHeight) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('invalid_image_dimensions'));
          return;
        }

        const longestSide = Math.max(sourceWidth, sourceHeight);
        const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;
        const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
        const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('canvas_unavailable'));
          return;
        }

        // Paint opaque dark backdrop so transparent PNGs convert cleanly to JPEG
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob || blob.size === 0) {
              reject(new Error('compression_failed'));
              return;
            }
            const jpegBlob =
              blob.type === 'image/jpeg'
                ? blob
                : new Blob([blob], { type: 'image/jpeg' });
            resolve(jpegBlob);
          },
          'image/jpeg',
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('image_load_failed'));
    };

    img.src = objectUrl;
  });
}

function getOrderedCandidateBuckets(): string[] {
  const candidates = getCandidateStorageBuckets();
  if (cachedWorkingBucket && candidates.includes(cachedWorkingBucket)) {
    return [
      cachedWorkingBucket,
      ...candidates.filter((b) => b !== cachedWorkingBucket),
    ];
  }
  return candidates;
}

/**
 * Compresses the cover image to a valid JPEG Blob and attempts upload to Firebase Storage
 * under reel-covers/{uid}/, automatically retrying the alternate gs://<projectId>.appspot.com
 * bucket if the primary bucket returns 404.
 * If Firebase Storage still fails for any reason, automatically stores the compressed binary
 * JPEG Blob inside the app's IndexedDB store (idb-cover://, never Base64 in Firestore).
 */
export async function uploadReelCoverImage(
  file: File,
  ownerUid?: string
): Promise<string | null> {
  const safeUid = sanitizePathSegment(auth?.currentUser?.uid || ownerUid || 'anonymous');
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const storagePath = `reel-covers/${safeUid}/${Date.now()}-${randomSuffix}.jpg`;

  let validJpegBlob: Blob;
  try {
    const compressedBlob = await compressImageToJpegBlob(file);
    if (!(compressedBlob instanceof Blob) || compressedBlob.size === 0) {
      return null;
    }
    validJpegBlob =
      compressedBlob.type === 'image/jpeg'
        ? compressedBlob
        : new Blob([compressedBlob], { type: 'image/jpeg' });
  } catch (compressionErr) {
    console.warn('[Cover Upload] Image compression failed; falling back to auto thumbnail:', compressionErr);
    return null;
  }

  const candidateBuckets = getOrderedCandidateBuckets();
  let lastStorageError: unknown = null;

  if (isFirebaseConfigured && candidateBuckets.length > 0) {
    // Ensure fresh auth token is attached on the same app before uploading
    if (auth?.currentUser) {
      await auth.currentUser.getIdToken().catch(() => {});
    }

    for (const bucket of candidateBuckets) {
      const activeStorage = getStorageForBucket(bucket);
      const sameAppInstance = Boolean(activeStorage && auth && activeStorage.app === auth.app);
      const fullPath = `gs://${bucket}/${storagePath}`;

      if (!activeStorage) continue;

      try {
        const storageRef = ref(activeStorage, storagePath);
        await uploadBytes(storageRef, validJpegBlob, {
          contentType: 'image/jpeg',
          cacheControl: 'public, max-age=31536000',
        });

        const downloadUrl = await getDownloadURL(storageRef);
        if (downloadUrl && /^https:\/\//i.test(downloadUrl)) {
          cachedWorkingBucket = bucket;
          return downloadUrl;
        }
        throw new Error('invalid_download_url');
      } catch (err) {
        if (err && typeof err === 'object') {
          const target = err as StorageLikeError;
          target._diagnosticBucket = bucket;
          target._diagnosticStoragePath = storagePath;
          target._diagnosticFullPath = fullPath;
          target._diagnosticSameApp = sameAppInstance;
          target._diagnosticBlobSize = validJpegBlob.size;
          target._diagnosticBlobType = validJpegBlob.type;
        }
        lastStorageError = err;
        logStorageUploadError(err, bucket, storagePath);

        if (!shouldRetryAlternateBucket(err)) {
          break;
        }
      }
    }
  } else {
    const err = new Error('Firebase Storage is not configured');
    (err as Error & { code?: string }).code = 'storage/not-configured';
    lastStorageError = err;
    logStorageUploadError(err, resolvedStorageBucket || '', storagePath);
  }

  // Fallback: store lightweight binary JPEG Blob inside the app (IndexedDB, zero Base64 in Firestore)
  try {
    const localCoverRef = await saveLocalCoverBlob(validJpegBlob, safeUid);
    console.warn(
      '[Cover Upload] Firebase Storage upload failed; stored compressed JPEG cover locally in IndexedDB:',
      {
        localCoverRef,
        blobSize: validJpegBlob.size,
        blobType: validJpegBlob.type,
        attemptedBuckets: candidateBuckets,
      }
    );
    return localCoverRef;
  } catch (localErr) {
    console.warn('[Cover Upload] Local cover fallback unavailable; using automatic video thumbnail:', {
      storageError: buildDiagnosticObject(lastStorageError),
      localError: localErr instanceof Error ? localErr.message : String(localErr),
    });
    return null;
  }
}

export function getStorageErrorMessage(error: unknown, lang: Language): string {
  const code = buildDiagnosticObject(error).code;

  if (code === 'storage/not-configured') {
    return lang === 'ar'
      ? 'خدمة Firebase Storage غير مفعّلة حالياً.'
      : 'Firebase Storage is not configured yet.';
  }
  if (code === 'storage/unauthorized') {
    return lang === 'ar'
      ? 'لا توجد صلاحية لرفع الصورة. تأكد من تسجيل الدخول ومن قواعد Firebase Storage.'
      : 'Not authorized to upload image. Make sure you are signed in and check Storage rules.';
  }
  if (code === 'storage/canceled') {
    return lang === 'ar' ? 'تم إلغاء رفع الصورة.' : 'Image upload was cancelled.';
  }
  return lang === 'ar'
    ? 'تعذر رفع صورة الغلاف إلى Firebase Storage.'
    : 'Failed to upload cover image to Firebase Storage.';
}
