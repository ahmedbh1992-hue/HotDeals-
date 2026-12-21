import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Language } from '../types';
import { auth, isFirebaseConfigured, resolvedStorageBucket, storage } from './firebase';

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
  };
  message?: string;
}

function logStorageUploadError(
  error: unknown,
  storagePath: string,
  blob?: Blob | null
): void {
  const err = (error ?? {}) as StorageLikeError;
  console.error('[Firebase Storage Upload Error]', {
    code: err.code ?? 'unknown',
    status: err.status ?? err.status_ ?? null,
    serverResponse: err.serverResponse ?? err.customData?.serverResponse ?? null,
    message: err.message ?? String(error),
    bucket: storage?.app?.options?.storageBucket || resolvedStorageBucket || null,
    path: storagePath,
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
 * under reel-covers/{uid}/. Returns ONLY the public HTTPS download URL (never Base64).
 */
export async function uploadReelCoverImage(
  file: File,
  ownerUid?: string
): Promise<string> {
  const safeUid = sanitizePathSegment(auth?.currentUser?.uid || ownerUid || 'anonymous');
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const storagePath = `reel-covers/${safeUid}/${Date.now()}-${randomSuffix}.jpg`;

  if (!isFirebaseConfigured || !storage || !resolvedStorageBucket) {
    const err = new Error('Firebase Storage is not configured');
    (err as Error & { code?: string }).code = 'storage/not-configured';
    logStorageUploadError(err, storagePath, null);
    throw err;
  }

  let compressedBlob: Blob | null = null;
  try {
    compressedBlob = await compressImageToJpegBlob(file);
    if (!(compressedBlob instanceof Blob) || compressedBlob.size === 0) {
      throw new Error('empty_compressed_blob');
    }

    const validJpegBlob =
      compressedBlob.type === 'image/jpeg'
        ? compressedBlob
        : new Blob([compressedBlob], { type: 'image/jpeg' });

    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, validJpegBlob, {
      contentType: 'image/jpeg',
      cacheControl: 'public, max-age=31536000',
    });

    return await getDownloadURL(storageRef);
  } catch (err) {
    logStorageUploadError(err, storagePath, compressedBlob);
    throw err;
  }
}

export function getStorageErrorMessage(error: unknown, lang: Language): string {
  const code = (error as StorageLikeError | null)?.code ?? '';
  const suffix = code ? ` (${code})` : '';

  if (code === 'storage/not-configured') {
    return `${
      lang === 'ar'
        ? 'خدمة Firebase Storage غير مفعّلة حالياً.'
        : 'Firebase Storage is not configured yet.'
    }${suffix}`;
  }
  if (code === 'storage/unauthorized') {
    return `${
      lang === 'ar'
        ? 'لا توجد صلاحية لرفع الصورة. تأكد من تسجيل الدخول ومن قواعد Firebase Storage.'
        : 'Not authorized to upload image. Make sure you are signed in and check Storage rules.'
    }${suffix}`;
  }
  if (code === 'storage/canceled') {
    return `${
      lang === 'ar' ? 'تم إلغاء رفع الصورة.' : 'Image upload was cancelled.'
    }${suffix}`;
  }

  return `${
    lang === 'ar'
      ? 'تعذر رفع صورة الغلاف إلى Firebase Storage.'
      : 'Failed to upload cover image to Firebase Storage.'
  }${suffix}`;
}
