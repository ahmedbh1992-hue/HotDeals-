import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { FirebaseStorage, getStorage } from 'firebase/storage';
import appletConfig from '../../firebase-applet-config.json';

interface FirebaseConfigShape {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

const resolvedConfig: FirebaseConfigShape = {
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || appletConfig.projectId || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || appletConfig.appId || '',
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || appletConfig.apiKey || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain || '',
  firestoreDatabaseId:
    import.meta.env.VITE_FIREBASE_DATABASE_ID || appletConfig.firestoreDatabaseId || '',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || appletConfig.storageBucket || '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    appletConfig.messagingSenderId ||
    '',
};

const isPlaceholder = (value: string) =>
  !value || /remixed-project-id|your[-_ ]|placeholder/i.test(value);

export const isFirebaseConfigured = Boolean(
  !isPlaceholder(resolvedConfig.apiKey) &&
    !isPlaceholder(resolvedConfig.authDomain) &&
    !isPlaceholder(resolvedConfig.projectId) &&
    !isPlaceholder(resolvedConfig.appId)
);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

const resolvedStorageBucket = (resolvedConfig.storageBucket ?? '').trim();

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(resolvedConfig);
    auth = getAuth(app);
    db = resolvedConfig.firestoreDatabaseId
      ? getFirestore(app, resolvedConfig.firestoreDatabaseId)
      : getFirestore(app);
    if (resolvedStorageBucket) {
      const bucketUrl = resolvedStorageBucket.startsWith('gs://')
        ? resolvedStorageBucket
        : `gs://${resolvedStorageBucket}`;
      storage = getStorage(app, bucketUrl);
    } else {
      storage = null;
    }
  } catch (err) {
    console.error('Firebase initialization failed:', err);
    app = null;
    auth = null;
    db = null;
    storage = null;
  }
}

export function getCandidateStorageBuckets(): string[] {
  const activeApp = auth?.app ?? app;
  const candidates: string[] = [];

  const pushUnique = (raw?: string | null) => {
    const clean = (raw ?? '').trim().replace(/^gs:\/\//i, '').replace(/\/+$/, '');
    if (clean && !candidates.includes(clean)) {
      candidates.push(clean);
    }
  };

  pushUnique(activeApp?.options?.storageBucket);
  pushUnique(resolvedStorageBucket);

  const projectId = (activeApp?.options?.projectId ?? resolvedConfig.projectId ?? '').trim();
  if (projectId) {
    pushUnique(`${projectId}.appspot.com`);
    pushUnique(`${projectId}.firebasestorage.app`);
  }

  return candidates;
}

export function getStorageForBucket(bucketName: string): FirebaseStorage | null {
  const activeApp = auth?.app ?? app;
  if (!isFirebaseConfigured || !activeApp) return null;

  const clean = bucketName.trim().replace(/^gs:\/\//i, '').replace(/\/+$/, '');
  if (!clean) return null;

  try {
    return getStorage(activeApp, `gs://${clean}`);
  } catch (err) {
    console.error(`Failed to initialize Firebase Storage for bucket ${clean}:`, err);
    return null;
  }
}

export function getAuthenticatedStorage(): FirebaseStorage | null {
  const [firstBucket] = getCandidateStorageBuckets();
  if (!firstBucket) return storage;
  return getStorageForBucket(firstBucket) ?? storage;
}

export { app, auth, db, storage, resolvedStorageBucket };

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined' && isFirebaseConfigured && db) {
  void testConnection();
}
