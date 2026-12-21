import {
  GoogleAuthProvider,
  User,
  browserLocalPersistence,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Language, UserProfile } from '../types';
import { buildHandleFromName } from '../utils/avatar';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
} from './firebase';

export type GoogleSignInResult =
  | { status: 'signed_in'; profile: UserProfile }
  | { status: 'redirecting' };

const MAX_NAME_LEN = 120;
const MAX_EMAIL_LEN = 254;
const MAX_PHOTO_LEN = 1000;

function sanitizePhotoUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed.startsWith('https://')) return undefined;
  return trimmed.slice(0, MAX_PHOTO_LEN);
}

function buildUserProfile(
  user: User,
  role: 'user' | 'admin',
  lang: Language
): UserProfile {
  const displayName = (
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    (lang === 'ar' ? 'مستخدم HotDeals' : 'HotDeals User')
  ).slice(0, MAX_NAME_LEN);
  const email = (user.email?.trim() || '').slice(0, MAX_EMAIL_LEN);

  return {
    uid: user.uid,
    name: displayName,
    handle: buildHandleFromName(displayName || email || user.uid),
    city: lang === 'ar' ? 'المغرب' : 'Morocco',
    contact: email || undefined,
    avatarUrl: sanitizePhotoUrl(user.photoURL),
    avatarPresetId: 'sunset',
    isAuthenticated: true,
    isGuest: false,
    role,
    provider: 'google',
  };
}

/**
 * Creates or updates users/{uid} in Firestore.
 * Sets role: "user" ONLY when creating the document for the first time
 * so existing admin roles are never overwritten on subsequent sign-ins.
 */
export async function syncGoogleUserToFirestore(
  user: User,
  lang: Language
): Promise<'user' | 'admin'> {
  if (!db) return 'user';
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  const displayName = (
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    (lang === 'ar' ? 'مستخدم HotDeals' : 'HotDeals User')
  ).slice(0, MAX_NAME_LEN);
  const email = (user.email?.trim() || '').slice(0, MAX_EMAIL_LEN);
  const photoURL = sanitizePhotoUrl(user.photoURL) ?? '';

  if (!email) {
    return 'user';
  }

  let exists = false;
  let existingRole: 'user' | 'admin' = 'user';

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      exists = true;
      const data = snap.data();
      existingRole = data.role === 'admin' ? 'admin' : 'user';
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  try {
    if (!exists) {
      await setDoc(
        userRef,
        {
          displayName,
          email,
          photoURL,
          role: 'user',
          lastLoginAt: serverTimestamp(),
        },
        { merge: true }
      );
      return 'user';
    }

    // Document already exists: omit `role` so existing admin privilege is preserved
    await setDoc(
      userRef,
      {
        displayName,
        email,
        photoURL,
        lastLoginAt: serverTimestamp(),
      },
      { merge: true }
    );
    return existingRole;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function shouldFallbackToRedirect(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code ?? '';
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported'
  );
}

export function getAuthErrorMessage(error: unknown, lang: Language): string {
  const code = (error as { code?: string } | null)?.code ?? 'unknown';
  const projectId = auth?.app?.options?.projectId ?? 'undefined';
  const authDomain = auth?.app?.options?.authDomain ?? 'undefined';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'undefined';

  let base: string;
  if (code === 'firebase/not-configured') {
    base =
      lang === 'ar'
        ? 'إعدادات Firebase غير مضبوطة حالياً. يمكنك استخدام الدخول السريع مؤقتاً.'
        : 'Firebase is not configured yet. You can use Quick Sign-In instead.';
  } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    base =
      lang === 'ar'
        ? 'تم إلغاء تسجيل الدخول عبر Google.'
        : 'Google sign-in was cancelled.';
  } else if (code === 'auth/popup-blocked') {
    base =
      lang === 'ar'
        ? 'تم حظر النافذة المنبثقة. جارٍ التحويل لتسجيل الدخول المباشر عبر Google...'
        : 'Popup blocked. Redirecting to Google sign-in...';
  } else if (code === 'auth/network-request-failed') {
    base =
      lang === 'ar'
        ? 'تعذر الاتصال بالشبكة. تحقق من الإنترنت وحاول مجدداً.'
        : 'Network error. Please check your connection and try again.';
  } else if (code === 'auth/unauthorized-domain') {
    base =
      lang === 'ar'
        ? 'هذا النطاق غير مصرح به في إعدادات Firebase Auth (Authorized Domains).'
        : 'This domain is not authorized in Firebase Auth settings.';
  } else if (code === 'auth/operation-not-allowed') {
    base =
      lang === 'ar'
        ? 'تسجيل الدخول عبر Google غير مفعّل في لوحة تحكم Firebase.'
        : 'Google sign-in is not enabled in Firebase Console.';
  } else {
    base =
      lang === 'ar'
        ? 'حدث خطأ أثناء تسجيل الدخول باستخدام Google. يرجى المحاولة مرة أخرى.'
        : 'Something went wrong while signing in with Google. Please try again.';
  }

  return `${base}\ncode: ${code}\nprojectId: ${projectId}\nauthDomain: ${authDomain}\nhostname: ${hostname}`;
}

export async function signInWithGoogle(
  lang: Language = 'ar'
): Promise<GoogleSignInResult> {
  console.log({
    hostname: typeof window !== 'undefined' ? window.location.hostname : '',
    projectId: auth?.app?.options?.projectId,
    authDomain: auth?.app?.options?.authDomain,
  });

  if (!isFirebaseConfigured || !auth) {
    const err = new Error('Firebase is not configured');
    (err as Error & { code?: string }).code = 'firebase/not-configured';
    throw err;
  }

  // Keep user permanently signed in across browser/PWA restarts
  await setPersistence(auth, browserLocalPersistence);

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const credential = await signInWithPopup(auth, provider);
    const role = await syncGoogleUserToFirestore(credential.user, lang).catch((syncErr) => {
      console.error('Failed to sync Google user to Firestore:', syncErr);
      return 'user' as const;
    });
    return {
      status: 'signed_in',
      profile: buildUserProfile(credential.user, role, lang),
    };
  } catch (err) {
    if (shouldFallbackToRedirect(err)) {
      await signInWithRedirect(auth, provider);
      return { status: 'redirecting' };
    }
    throw err;
  }
}

export async function completeGoogleRedirectIfNeeded(
  lang: Language = 'ar'
): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !auth) return null;

  try {
    const result = await getRedirectResult(auth);
    if (!result?.user) return null;
    const role = await syncGoogleUserToFirestore(result.user, lang).catch((syncErr) => {
      console.error('Failed to sync redirected Google user to Firestore:', syncErr);
      return 'user' as const;
    });
    return buildUserProfile(result.user, role, lang);
  } catch (err) {
    console.error('Redirect sign-in result error:', err);
    return null;
  }
}

export function subscribeToFirebaseAuth(
  lang: Language,
  onUser: (profile: UserProfile | null) => void
): () => void {
  if (!isFirebaseConfigured || !auth) {
    return () => {};
  }

  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      onUser(null);
      return;
    }

    let role: 'user' | 'admin' = 'user';
    if (db) {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists() && snap.data().role === 'admin') {
          role = 'admin';
        }
      } catch {
        // Keep graceful default role if offline or rules still propagating
      }
    }

    onUser(buildUserProfile(user, role, lang));
  });
}

export async function signOutFromFirebase(): Promise<void> {
  if (!isFirebaseConfigured || !auth) return;
  try {
    await signOut(auth);
  } catch (err) {
    console.error('Firebase signOut error:', err);
  }
}

export { isFirebaseConfigured };
