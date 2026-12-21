import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { Language } from '../types';
import { auth, isFirebaseConfigured, storage } from './firebase';

const MAX_COVER_DIMENSION = 1080;
const COVER_JPEG_QUALITY = 0.78;

function sanitizePathSegment(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.slice(0, 64) || 'user';
}

/**
 * Compresses an image File into a lightweight JPEG Blob (never Base64).
 */
export function compressImageToJpegBlob(
  file: File,
  maxDimension: number = MAX_COVER_DIMENSION,
  quality: number = COVER_JPEG_QUALITY
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('invalid_image_type'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const longestSide = Math.max(img.width, img.height);
        const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('canvas_unavailable'));
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error('compression_failed'));
              return;
            }
            resolve(blob);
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
 * Compresses the cover image and uploads it to Firebase Storage.
 * Returns ONLY the public HTTPS download URL (never Base64).
 */
export async function uploadReelCoverImage(
  file: File,
  ownerUid?: string
): Promise<string> {
  if (!isFirebaseConfigured || !storage) {
    const err = new Error('Firebase Storage is not configured');
    (err as Error & { code?: string }).code = 'storage/not-configured';
    throw err;
  }

  const compressedBlob = await compressImageToJpegBlob(file);
  const safeUid = sanitizePathSegment(auth?.currentUser?.uid || ownerUid || 'anonymous');
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const storagePath = `reel-covers/${safeUid}/${Date.now()}-${randomSuffix}.jpg`;
  const storageRef = ref(storage, storagePath);

  await uploadBytes(storageRef, compressedBlob, {
    contentType: 'image/jpeg',
    cacheControl: 'public, max-age=31536000',
  });

  return getDownloadURL(storageRef);
}

export function getStorageErrorMessage(error: unknown, lang: Language): string {
  const code = (error as { code?: string } | null)?.code ?? '';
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
      ? 'تعذر رفع صورة الغلاف إلى Firebase Storage. حاول مرة أخرى.'
      : 'Failed to upload cover image to Firebase Storage. Please try again.'
  }${suffix}`;
}
