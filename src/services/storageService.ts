import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Language } from '../types';
import {
  auth,
  getAuthenticatedStorage,
  isFirebaseConfigured,
  resolvedStorageBucket,
} from './firebase';

const MAX_COVER_DIMENSION = 1080;
const COVER_JPEG_QUALITY = 0.78;

function sanitizePathSegment(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.slice(0, 64) || 'user';
}

interface StorageLikeError {
  code?: string;
  status_?: number;
  status?: number;
  serverResponse?: string | null;
  customData?: {
    serverResponse?: string | null;
    _baseMessage?: string;
  };
  message?: string;
}

function logStorageUploadError(
  error: unknown,
  storageBucket: string,
  storagePath: string,
  sameAppInstance: boolean,
  blob?: Blob | null
): void {
  const err = (error ?? {}) as StorageLikeError;
  const fullPath = storageBucket ? `gs://${storageBucket}/${storagePath}` : storagePath;
  const serverResponse =
    err.serverResponse ?? err.customData?.serverResponse ?? null;

  console.error('[Firebase Storage Upload Error]', {
    code: err.code ?? 'unknown',
    message: err.message ?? String(error),
    serverResponse,
    status: err.status ?? err.status_ ?? null,
    storageBucket: storageBucket || null,
    fullUploadPath: fullPath,
    storagePath,
    authenticatedUid: auth?.currentUser?.uid ?? null,
    sameAppInstance,
    blobSize: blob?.size ?? null,
    blobType: blob?.type ?? null,
  });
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

/**
 * Compresses the cover image to a valid JPEG Blob and uploads it to Firebase Storage
 * using the exact same authenticated app instance as Firebase Auth under reel-covers/{uid}/.
 * Returns ONLY the public HTTPS download URL (never Base64).
 */
export async function uploadReelCoverImage(
  file: File,
  ownerUid?: string
): Promise<string> {
  const activeStorage = getAuthenticatedStorage();
  const activeBucket = (
    activeStorage?.app?.options?.storageBucket ??
    auth?.app?.options?.storageBucket ??
    resolvedStorageBucket ??
    ''
  )
    .trim()
    .replace(/^gs:\/\//, '');
  const sameAppInstance = Boolean(activeStorage && auth && activeStorage.app === auth.app);

  const safeUid = sanitizePathSegment(auth?.currentUser?.uid || ownerUid || 'anonymous');
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const storagePath = `reel-covers/${safeUid}/${Date.now()}-${randomSuffix}.jpg`;
  const fullPath = activeBucket ? `gs://${activeBucket}/${storagePath}` : storagePath;

  const attachDiagnostics = (rawError: unknown): unknown => {
    if (rawError && typeof rawError === 'object') {
      const target = rawError as StorageLikeError & {
        _diagnosticBucket?: string;
        _diagnosticFullPath?: string;
      };
      target._diagnosticBucket = activeBucket || '';
      target._diagnosticFullPath = fullPath;
    }
    return rawError;
  };

  if (!isFirebaseConfigured || !activeStorage || !activeBucket) {
    const err = new Error('Firebase Storage is not configured');
    (err as Error & { code?: string }).code = 'storage/not-configured';
    attachDiagnostics(err);
    logStorageUploadError(err, activeBucket, storagePath, sameAppInstance, null);
    throw err;
  }

  let compressedBlob: Blob | null = null;
  try {
    // Ensure fresh auth token is attached on the same app before uploading
    if (auth?.currentUser) {
      await auth.currentUser.getIdToken().catch(() => {});
    }

    compressedBlob = await compressImageToJpegBlob(file);
    if (!(compressedBlob instanceof Blob) || compressedBlob.size === 0) {
      throw new Error('empty_compressed_blob');
    }

    const validJpegBlob =
      compressedBlob.type === 'image/jpeg'
        ? compressedBlob
        : new Blob([compressedBlob], { type: 'image/jpeg' });

    const storageRef = ref(activeStorage, storagePath);
    await uploadBytes(storageRef, validJpegBlob, {
      contentType: 'image/jpeg',
      cacheControl: 'public, max-age=31536000',
    });

    return await getDownloadURL(storageRef);
  } catch (err) {
    attachDiagnostics(err);
    logStorageUploadError(err, activeBucket, storagePath, sameAppInstance, compressedBlob);
    throw err;
  }
}

export function getStorageErrorMessage(error: unknown, lang: Language): string {
  const err = (error ?? {}) as StorageLikeError & {
    _diagnosticBucket?: string;
    _diagnosticFullPath?: string;
  };
  const code = err.code ?? 'unknown';
  const status = err.status_ ?? err.status ?? 'none';
  const rawServerResponse = err.serverResponse ?? err.customData?.serverResponse ?? '';
  const serverResponse = rawServerResponse ? String(rawServerResponse).slice(0, 300) : 'none';
  const bucket =
    err._diagnosticBucket ||
    auth?.app?.options?.storageBucket ||
    resolvedStorageBucket ||
    'none';
  const fullPath = err._diagnosticFullPath || 'none';

  let base: string;
  if (code === 'storage/not-configured') {
    base =
      lang === 'ar'
        ? 'خدمة Firebase Storage غير مفعّلة حالياً.'
        : 'Firebase Storage is not configured yet.';
  } else if (code === 'storage/unauthorized') {
    base =
      lang === 'ar'
        ? 'لا توجد صلاحية لرفع الصورة. تأكد من تسجيل الدخول ومن قواعد Firebase Storage.'
        : 'Not authorized to upload image. Make sure you are signed in and check Storage rules.';
  } else if (code === 'storage/canceled') {
    base =
      lang === 'ar' ? 'تم إلغاء رفع الصورة.' : 'Image upload was cancelled.';
  } else {
    base =
      lang === 'ar'
        ? 'تعذر رفع صورة الغلاف إلى Firebase Storage.'
        : 'Failed to upload cover image to Firebase Storage.';
  }

  return `${base}\ncode: ${code}\nstatus_: ${status}\nserverResponse: ${serverResponse}\nbucket: ${bucket}\nfullPath: ${fullPath}`;
}
