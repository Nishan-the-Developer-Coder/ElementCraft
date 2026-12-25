import { firebaseConfig, isFirebaseConfigured } from '../../firebase-config.js';

export type SyncStatus = 'synced' | 'syncing' | 'offline';

export interface SavedMixture {
  id: string;
  name: string;
  atoms: Record<string, number>;
  tempK: number;
  catalystOn: boolean;
  createdAt: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  temperatureK: number;
  skipExplosionShake: boolean;
}

export interface UserProfileData {
  discoveredCompounds: string[];
  savedMixtures: SavedMixture[];
  favoriteElements: number[];
  preferences: UserPreferences;
  updatedAt?: string;
}

export interface AuthUser {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  isGuest: boolean;
}

const LOCAL_STORAGE_KEY = 'elementcraft_profile_v1';

export const DEFAULT_PROFILE: UserProfileData = {
  discoveredCompounds: [],
  savedMixtures: [],
  favoriteElements: [1, 6, 8, 26, 79],
  preferences: {
    theme: 'light',
    temperatureK: 298,
    skipExplosionShake: false,
  },
};

export function loadLocalProfile(): UserProfileData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<UserProfileData>;
    return {
      discoveredCompounds: Array.isArray(parsed.discoveredCompounds) ? parsed.discoveredCompounds : [],
      savedMixtures: Array.isArray(parsed.savedMixtures) ? parsed.savedMixtures : [],
      favoriteElements: Array.isArray(parsed.favoriteElements) ? parsed.favoriteElements : DEFAULT_PROFILE.favoriteElements,
      preferences: {
        ...DEFAULT_PROFILE.preferences,
        ...(parsed.preferences || {}),
      },
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveLocalProfile(profile: UserProfileData): void {
  try {
    localStorage.setItem(
      LOCAL_STORAGE_KEY,
      JSON.stringify({
        ...profile,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore quota errors in restricted browsing modes
  }
}

interface FirebaseRuntime {
  auth: any;
  db: any;
  authMod: any;
  fsMod: any;
}

let firebaseRuntimePromise: Promise<FirebaseRuntime | null> | null = null;

/**
 * Dynamically imports Firebase v10+ modular SDK from official CDN only when
 * valid credentials are supplied in firebase-config.js.
 */
async function getFirebaseRuntime(): Promise<FirebaseRuntime | null> {
  if (!isFirebaseConfigured()) return null;
  if (firebaseRuntimePromise) return firebaseRuntimePromise;

  firebaseRuntimePromise = (async () => {
    try {
      const appUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
      const authUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
      const fsUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

      const [appMod, authMod, fsMod] = await Promise.all([
        import(/* @vite-ignore */ appUrl),
        import(/* @vite-ignore */ authUrl),
        import(/* @vite-ignore */ fsUrl),
      ]);

      const app = appMod.getApps().length
        ? appMod.getApps()[0]
        : appMod.initializeApp(firebaseConfig);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app);
      return { auth, db, authMod, fsMod };
    } catch (err) {
      console.warn('Firebase CDN initialization unavailable; falling back to offline localStorage mode.', err);
      return null;
    }
  })();

  return firebaseRuntimePromise;
}

export function checkFirebaseReady(): boolean {
  return isFirebaseConfigured();
}

export async function subscribeAuthChanges(
  onUser: (user: AuthUser | null) => void
): Promise<() => void> {
  const runtime = await getFirebaseRuntime();
  if (!runtime) {
    onUser(null);
    return () => {};
  }
  const unsub = runtime.authMod.onAuthStateChanged(runtime.auth, (fbUser: any) => {
    if (fbUser) {
      onUser({
        uid: fbUser.uid,
        displayName: fbUser.displayName || 'Chemist',
        email: fbUser.email || null,
        photoURL: fbUser.photoURL || null,
        isGuest: false,
      });
    } else {
      onUser(null);
    }
  });
  return unsub;
}

export async function signInWithGoogleFirebase(): Promise<{
  ok: boolean;
  needsSetup?: boolean;
  error?: string;
}> {
  if (!isFirebaseConfigured()) {
    return { ok: false, needsSetup: true };
  }
  const runtime = await getFirebaseRuntime();
  if (!runtime) {
    return { ok: false, error: 'Unable to load Firebase Auth SDK from CDN. Check network access.' };
  }
  try {
    const provider = new runtime.authMod.GoogleAuthProvider();
    await runtime.authMod.signInWithPopup(runtime.auth, provider);
    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || 'Google Sign-In was cancelled or failed.',
    };
  }
}

export async function signOutFirebase(): Promise<void> {
  const runtime = await getFirebaseRuntime();
  if (!runtime) return;
  try {
    await runtime.authMod.signOut(runtime.auth);
  } catch {
    // Ignore sign-out errors
  }
}

export async function subscribeUserFirestore(
  uid: string,
  onProfile: (profile: UserProfileData) => void,
  onStatus: (status: SyncStatus) => void
): Promise<() => void> {
  const runtime = await getFirebaseRuntime();
  if (!runtime) {
    onStatus('offline');
    return () => {};
  }

  onStatus('syncing');
  const userDocRef = runtime.fsMod.doc(runtime.db, 'users', uid);

  const unsub = runtime.fsMod.onSnapshot(
    userDocRef,
    (snap: any) => {
      if (snap.exists()) {
        const data = snap.data() as Partial<UserProfileData>;
        const merged: UserProfileData = {
          discoveredCompounds: Array.isArray(data.discoveredCompounds) ? data.discoveredCompounds : [],
          savedMixtures: Array.isArray(data.savedMixtures) ? data.savedMixtures : [],
          favoriteElements: Array.isArray(data.favoriteElements) ? data.favoriteElements : [],
          preferences: {
            ...DEFAULT_PROFILE.preferences,
            ...(data.preferences || {}),
          },
          updatedAt: data.updatedAt,
        };
        saveLocalProfile(merged);
        onProfile(merged);
      }
      onStatus('synced');
    },
    () => {
      onStatus('offline');
    }
  );

  return unsub;
}

export async function syncProfileToFirestore(
  uid: string,
  profile: UserProfileData,
  onStatus: (status: SyncStatus) => void
): Promise<void> {
  saveLocalProfile(profile);
  const runtime = await getFirebaseRuntime();
  if (!runtime) {
    onStatus('offline');
    return;
  }

  onStatus('syncing');
  try {
    const userDocRef = runtime.fsMod.doc(runtime.db, 'users', uid);
    await runtime.fsMod.setDoc(
      userDocRef,
      {
        ...profile,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    onStatus('synced');
  } catch {
    onStatus('offline');
  }
}
