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
  updateProfile,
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

function getSavedNameFromDoc(data: Record<string, unknown> | undefined): string | undefined {
  if (!data) return undefined;
  const candidate =
    typeof data.displayName === 'string' && data.displayName.trim()
      ? data.displayName.trim()
      : typeof data.name === 'string' && data.name.trim()
        ? data.name.trim()
        : '';
  return candidate ? candidate.slice(0, MAX_NAME_LEN) : undefined;
}

function getGoogleFallbackName(user: User, lang: Language): string {
  return (
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    (lang === 'ar' ? 'مستخدم HotDeals' : 'HotDeals User')
  ).slice(0, MAX_NAME_LEN);
}

function buildUserProfile(
  user: User,
  role: 'user' | 'admin',
  lang: Language,
  savedDisplayName?: string
): UserProfile {
  const displayName = (savedDisplayName?.trim() || getGoogleFallbackName(user, lang)).slice(
    0,
    MAX_NAME_LEN
  );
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
 * - Sets role: "user" ONLY when creating the document for the first time
 *   so existing admin roles are never overwritten.
 * - Sets displayName from Google ONLY when creating a new document or if
 *   no saved name exists yet, so customized user names are never overwritten.
 */
export async function syncGoogleUserToFirestore(
  user: User,
  lang: Language
): Promise<{ role: 'user' | 'admin'; displayName: string }> {
  const googleDisplayName = getGoogleFallbackName(user, lang);
  if (!db) return { role: 'user', displayName: googleDisplayName };

  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const email = (user.email?.trim() || '').slice(0, MAX_EMAIL_LEN);
  const photoURL = sanitizePhotoUrl(user.photoURL) ?? '';

  if (!email) {
    return { role: 'user', displayName: googleDisplayName };
  }

  let exists = false;
  let existingRole: 'user' | 'admin' = 'user';
  let existingDisplayName: string | undefined;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      exists = true;
      const data = snap.data();
      existingRole = data.role === 'admin' ? 'admin' : 'user';
      existingDisplayName = getSavedNameFromDoc(data);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  try {
    if (!exists) {
      await setDoc(
        userRef,
        {
          displayName: googleDisplayName,
          email,
          photoURL,
          role: 'user',
          lastLoginAt: serverTimestamp(),
        },
        { merge: true }
      );
      return { role: 'user', displayName: googleDisplayName };
    }

    // Document already exists: omit `role` and preserve any saved `displayName`
    const updatePayload: {
      email: string;
      photoURL: string;
      lastLoginAt: ReturnType<typeof serverTimestamp>;
      displayName?: string;
    } = {
      email,
      photoURL,
      lastLoginAt: serverTimestamp(),
    };
    if (!existingDisplayName) {
      updatePayload.displayName = googleDisplayName;
    }

    await setDoc(userRef, updatePayload, { merge: true });
    return {
      role: existingRole,
      displayName: existingDisplayName || googleDisplayName,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Saves an edited display name to Firebase Auth (updateProfile)
 * and Firestore users/{uid}.displayName without altering role or other fields.
 */
export async function updateUserDisplayName(
  newName: string,
  expectedUid?: string
): Promise<boolean> {
  const cleanName = newName.trim().slice(0, MAX_NAME_LEN);
  if (!cleanName || !isFirebaseConfigured || !auth?.currentUser) return false;

  const currentUser = auth.currentUser;
  if (expectedUid && currentUser.uid !== expectedUid) return false;

  let updatedAny = false;

  try {
    await updateProfile(currentUser, { displayName: cleanName });
    updatedAny = true;
  } catch (err) {
    console.error('Firebase Auth updateProfile failed:', err);
  }

  if (db && currentUser.email) {
    const path = `users/${currentUser.uid}`;
    const userRef = doc(db, 'users', currentUser.uid);
    const email = currentUser.email.trim().slice(0, MAX_EMAIL_LEN);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        await setDoc(
          userRef,
          {
            displayName: cleanName,
            email,
            lastLoginAt: serverTimestamp(),
          },
          { merge: true }
        );
      } else {
        await setDoc(
          userRef,
          {
            displayName: cleanName,
            email,
            photoURL: sanitizePhotoUrl(currentUser.photoURL) ?? '',
            role: 'user',
            lastLoginAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
      updatedAny = true;
    } catch (err) {
      console.error('Firestore displayName update failed:', err);
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  return updatedAny;
}

export function isMobileBrowser(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  const iPadOs =
    navigator.platform === 'MacIntel' &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1;
  const standalonePwa =
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const smallTouchViewport =
    window.innerWidth <= 768 &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  return mobileUa || iPadOs || standalonePwa || smallTouchViewport;
}

function shouldFallbackToRedirect(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code ?? '';
  if (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported'
  ) {
    return true;
  }
  if (
    (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') &&
    isMobileBrowser()
  ) {
    return true;
  }
  return false;
}

export function getAuthErrorMessage(error: unknown, lang: Language): string {
  const code = (error as { code?: string } | null)?.code ?? 'unknown';

  if (code === 'auth/unauthorized-domain') {
    const projectId = auth?.app?.options?.projectId ?? '';
    const authDomain = auth?.app?.options?.authDomain ?? '';
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const base =
      lang === 'ar'
        ? 'هذا النطاق غير مصرح به في إعدادات Firebase Auth (Authorized Domains).'
        : 'This domain is not authorized in Firebase Auth settings.';
    return `${base} (auth/unauthorized-domain)\nprojectId: ${projectId}\nauthDomain: ${authDomain}\nhostname: ${hostname}`;
  }

  const suffix = code && code !== 'unknown' ? ` (${code})` : '';
  if (code === 'firebase/not-configured') {
    return `${
      lang === 'ar'
        ? 'إعدادات Firebase غير مضبوطة حالياً. يمكنك استخدام الدخول السريع مؤقتاً.'
        : 'Firebase is not configured yet. You can use Quick Sign-In instead.'
    }${suffix}`;
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return lang === 'ar'
      ? 'تم إغلاق نافذة تسجيل الدخول قبل الإكمال. يمكنك المحاولة مجدداً أو استخدام الدخول السريع.'
      : 'Sign-in was closed before finishing. Try again or use Quick Sign-In.';
  }
  if (code === 'auth/popup-blocked') {
    return lang === 'ar'
      ? 'تم حظر النافذة المنبثقة. جارٍ التحويل لتسجيل الدخول المباشر عبر Google...'
      : 'Popup blocked. Redirecting to Google sign-in...';
  }
  if (code === 'auth/network-request-failed') {
    return `${
      lang === 'ar'
        ? 'تعذر الاتصال بالشبكة. تحقق من الإنترنت وحاول مجدداً.'
        : 'Network error. Please check your connection and try again.'
    }${suffix}`;
  }
  if (code === 'auth/operation-not-allowed') {
    return `${
      lang === 'ar'
        ? 'تسجيل الدخول عبر Google غير مفعّل في لوحة تحكم Firebase.'
        : 'Google sign-in is not enabled in Firebase Console.'
    }${suffix}`;
  }

  return `${
    lang === 'ar'
      ? 'حدث خطأ أثناء تسجيل الدخول باستخدام Google. يرجى المحاولة مرة أخرى.'
      : 'Something went wrong while signing in with Google. Please try again.'
  }${suffix}`;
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

  // On mobile browsers / standalone PWAs, go straight to redirect flow to avoid popup closure issues
  if (isMobileBrowser()) {
    await signInWithRedirect(auth, provider);
    return { status: 'redirecting' };
  }

  try {
    const credential = await signInWithPopup(auth, provider);
    const synced = await syncGoogleUserToFirestore(credential.user, lang).catch((syncErr) => {
      console.error('Failed to sync Google user to Firestore:', syncErr);
      return { role: 'user' as const, displayName: getGoogleFallbackName(credential.user, lang) };
    });
    return {
      status: 'signed_in',
      profile: buildUserProfile(credential.user, synced.role, lang, synced.displayName),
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
    const synced = await syncGoogleUserToFirestore(result.user, lang).catch((syncErr) => {
      console.error('Failed to sync redirected Google user to Firestore:', syncErr);
      return { role: 'user' as const, displayName: getGoogleFallbackName(result.user, lang) };
    });
    return buildUserProfile(result.user, synced.role, lang, synced.displayName);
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
    let savedDisplayName: string | undefined;
    if (db) {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) {
          const data = snap.data();
          if (data.role === 'admin') {
            role = 'admin';
          }
          savedDisplayName = getSavedNameFromDoc(data);
        }
      } catch {
        // Keep graceful defaults if offline or rules still propagating
      }
    }

    onUser(buildUserProfile(user, role, lang, savedDisplayName));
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
