import { initializeApp, getApps } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// --- Initialize Firebase App, Auth & Named Firestore Database ---
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// --- Startup Connection Verification ---
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}
void testConnection();

// --- Structured Firestore Error Handling ---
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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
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

// --- Domain Types ---
export type SyncStatus = 'synced' | 'syncing' | 'offline';

export interface SavedMixture {
  id: string;
  name: string;
  atoms: Record<string, number>;
  tempK: number;
  pressureAtm: number;
  catalystOn: boolean;
  createdAt: string;
}

export interface QuizStats {
  bestScore: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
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
  quizStats: QuizStats;
  updatedAt?: string;
}

export interface AuthUser {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  isGuest: boolean;
}

const LOCAL_STORAGE_KEY = 'elementcraft_profile_v2';

export const DEFAULT_PROFILE: UserProfileData = {
  discoveredCompounds: [],
  savedMixtures: [],
  favoriteElements: [1, 6, 8, 26, 79],
  preferences: {
    theme: 'light',
    temperatureK: 298,
    skipExplosionShake: false,
  },
  quizStats: {
    bestScore: 0,
    bestStreak: 0,
    totalAnswered: 0,
    totalCorrect: 0,
  },
};

// --- Input Sanitization Helpers (Matches firebase-blueprint.json & firestore.rules) ---
function sanitizeDiscovered(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    if (typeof item === 'string' && item.length >= 1 && item.length <= 64 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
      if (out.length >= 120) break;
    }
  }
  return out;
}

function sanitizeFavorites(arr: unknown): number[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const item of arr) {
    const n = Number(item);
    if (Number.isInteger(n) && n >= 1 && n <= 118 && !seen.has(n)) {
      seen.add(n);
      out.push(n);
      if (out.length >= 118) break;
    }
  }
  return out;
}

function sanitizeDisplayName(name: string | null | undefined): string {
  const trimmed = (name || 'Chemist').trim().slice(0, 120);
  return trimmed.length > 0 ? trimmed : 'Chemist';
}

function sanitizeTempK(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 298;
  return Math.max(0, Math.min(6000, Math.round(n)));
}

function sanitizeBurnerTempK(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 298;
  return Math.max(298, Math.min(3000, Math.round(n)));
}

function sanitizePressureAtm(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 1;
  return Math.max(0.5, Math.min(10, Math.round(n * 10) / 10));
}

function sanitizeAtoms(atoms: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  const entries = Object.entries(atoms).filter(([, c]) => Number.isFinite(c) && c > 0);
  for (const [sym, c] of entries.slice(0, 20)) {
    out[sym.slice(0, 8)] = Math.min(50, Math.max(1, Math.round(c)));
  }
  return out;
}

// --- Local Storage Guest / Cache Helpers ---
export function loadLocalProfile(): UserProfileData {
  try {
    const raw =
      localStorage.getItem(LOCAL_STORAGE_KEY) ||
      localStorage.getItem('elementcraft_profile_v1');
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<UserProfileData>;
    return {
      discoveredCompounds: sanitizeDiscovered(parsed.discoveredCompounds),
      savedMixtures: Array.isArray(parsed.savedMixtures)
        ? parsed.savedMixtures.slice(0, 30).map((m) => ({
            id: typeof m.id === 'string' && /^[a-zA-Z0-9_\-]+$/.test(m.id) ? m.id : `mix_${Date.now()}`,
            name: String(m.name || 'Saved Mixture').slice(0, 80),
            atoms: sanitizeAtoms(m.atoms || {}),
            tempK: sanitizeBurnerTempK(m.tempK),
            pressureAtm: sanitizePressureAtm((m as SavedMixture).pressureAtm ?? 1),
            catalystOn: Boolean(m.catalystOn),
            createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
          }))
        : [],
      favoriteElements: Array.isArray(parsed.favoriteElements)
        ? sanitizeFavorites(parsed.favoriteElements)
        : DEFAULT_PROFILE.favoriteElements,
      preferences: {
        theme: parsed.preferences?.theme === 'dark' ? 'dark' : 'light',
        temperatureK: sanitizeTempK(parsed.preferences?.temperatureK ?? 298),
        skipExplosionShake: Boolean(parsed.preferences?.skipExplosionShake),
      },
      quizStats: {
        bestScore: Math.max(0, Math.round(Number(parsed.quizStats?.bestScore ?? 0))),
        bestStreak: Math.max(0, Math.round(Number(parsed.quizStats?.bestStreak ?? 0))),
        totalAnswered: Math.max(0, Math.round(Number(parsed.quizStats?.totalAnswered ?? 0))),
        totalCorrect: Math.max(
          0,
          Math.min(
            Math.max(0, Math.round(Number(parsed.quizStats?.totalAnswered ?? 0))),
            Math.round(Number(parsed.quizStats?.totalCorrect ?? 0))
          )
        ),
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
    // Ignore storage quota errors
  }
}

// --- Firebase Auth Helpers (Google Sign-In via Popup) ---
export function checkFirebaseReady(): boolean {
  return Boolean(firebaseConfig.projectId && firebaseConfig.apiKey);
}

function mapFirebaseUser(fbUser: User): AuthUser {
  return {
    uid: fbUser.uid,
    displayName: fbUser.displayName || 'Chemist',
    email: fbUser.email || null,
    photoURL: fbUser.photoURL || null,
    isGuest: false,
  };
}

export function subscribeAuthChanges(onUser: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(auth, (fbUser) => {
    onUser(fbUser ? mapFirebaseUser(fbUser) : null);
  });
}

export async function signInWithGoogleFirebase(): Promise<{
  ok: boolean;
  error?: string;
}> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
    return { ok: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.';
    if (message.includes('popup-closed-by-user')) {
      return { ok: false };
    }
    return { ok: false, error: message };
  }
}

export async function signOutFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // Ignore sign-out errors
  }
}

// --- Firestore Profile & Saved Mixtures Sync ---
function profileFieldsPayload(uid: string, profile: UserProfileData, displayName?: string) {
  const totalAnswered = Math.max(0, Math.min(1000000, Math.round(profile.quizStats.totalAnswered)));
  const totalCorrect = Math.max(0, Math.min(totalAnswered, Math.round(profile.quizStats.totalCorrect)));
  const payload: Record<string, unknown> = {
    uid,
    displayName: sanitizeDisplayName(displayName ?? auth.currentUser?.displayName),
    discoveredCompounds: sanitizeDiscovered(profile.discoveredCompounds),
    favoriteElements: sanitizeFavorites(profile.favoriteElements),
    theme: profile.preferences.theme === 'dark' ? 'dark' : 'light',
    temperatureK: sanitizeTempK(profile.preferences.temperatureK),
    skipExplosionShake: Boolean(profile.preferences.skipExplosionShake),
    quizBestScore: Math.max(0, Math.min(100000, Math.round(profile.quizStats.bestScore))),
    quizBestStreak: Math.max(0, Math.min(10000, Math.round(profile.quizStats.bestStreak))),
    quizTotalAnswered: totalAnswered,
    quizTotalCorrect: totalCorrect,
    updatedAt: serverTimestamp(),
  };
  return payload;
}

export async function ensureUserProfileDoc(
  user: AuthUser,
  localFallback: UserProfileData
): Promise<UserProfileData> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...profileFieldsPayload(user.uid, localFallback, user.displayName),
        createdAt: serverTimestamp(),
      });
      return localFallback;
    }

    const d = snap.data();
    const remoteDiscovered = sanitizeDiscovered(d.discoveredCompounds);
    const mergedDiscovered = sanitizeDiscovered([
      ...remoteDiscovered,
      ...localFallback.discoveredCompounds,
    ]);
    const remoteFavs = sanitizeFavorites(d.favoriteElements);
    const mergedFavs = sanitizeFavorites([...remoteFavs, ...localFallback.favoriteElements]);

    const merged: UserProfileData = {
      discoveredCompounds: mergedDiscovered,
      favoriteElements: mergedFavs,
      savedMixtures: localFallback.savedMixtures,
      preferences: {
        theme: d.theme === 'dark' ? 'dark' : 'light',
        temperatureK: sanitizeTempK(d.temperatureK ?? 298),
        skipExplosionShake: Boolean(d.skipExplosionShake),
      },
      quizStats: {
        bestScore: Math.max(Number(d.quizBestScore ?? 0), localFallback.quizStats.bestScore),
        bestStreak: Math.max(Number(d.quizBestStreak ?? 0), localFallback.quizStats.bestStreak),
        totalAnswered: Math.max(Number(d.quizTotalAnswered ?? 0), localFallback.quizStats.totalAnswered),
        totalCorrect: Math.max(Number(d.quizTotalCorrect ?? 0), localFallback.quizStats.totalCorrect),
      },
    };

    // Only push an update if local guest progress added new discoveries/favorites/scores
    const hasNewData =
      mergedDiscovered.length > remoteDiscovered.length ||
      mergedFavs.length > remoteFavs.length ||
      merged.quizStats.bestScore > Number(d.quizBestScore ?? 0) ||
      merged.quizStats.bestStreak > Number(d.quizBestStreak ?? 0) ||
      merged.quizStats.totalAnswered > Number(d.quizTotalAnswered ?? 0);

    if (hasNewData) {
      const updatePayload = profileFieldsPayload(user.uid, merged, user.displayName);
      delete updatePayload.uid;
      await updateDoc(ref, updatePayload);
    }

    saveLocalProfile(merged);
    return merged;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export function subscribeUserFirestore(
  uid: string,
  onProfilePatch: (patch: Partial<UserProfileData>) => void,
  onMixtures: (mixtures: SavedMixture[]) => void,
  onStatus: (status: SyncStatus) => void
): () => void {
  onStatus('syncing');
  const userPath = `users/${uid}`;
  const userDocRef = doc(db, 'users', uid);

  const unsubProfile = onSnapshot(
    userDocRef,
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        const totalAnswered = Math.max(0, Math.round(Number(d.quizTotalAnswered ?? 0)));
        onProfilePatch({
          discoveredCompounds: sanitizeDiscovered(d.discoveredCompounds),
          favoriteElements: sanitizeFavorites(d.favoriteElements),
          preferences: {
            theme: d.theme === 'dark' ? 'dark' : 'light',
            temperatureK: sanitizeTempK(d.temperatureK ?? 298),
            skipExplosionShake: Boolean(d.skipExplosionShake),
          },
          quizStats: {
            bestScore: Math.max(0, Math.round(Number(d.quizBestScore ?? 0))),
            bestStreak: Math.max(0, Math.round(Number(d.quizBestStreak ?? 0))),
            totalAnswered,
            totalCorrect: Math.max(0, Math.min(totalAnswered, Math.round(Number(d.quizTotalCorrect ?? 0)))),
          },
        });
      }
      onStatus('synced');
    },
    (error) => {
      onStatus('offline');
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  );

  const mixturesPath = `users/${uid}/savedMixtures`;
  const mixturesQuery = query(
    collection(db, 'users', uid, 'savedMixtures'),
    where('ownerId', '==', uid),
    limit(30)
  );

  const unsubMixtures = onSnapshot(
    mixturesQuery,
    (snap) => {
      const items: SavedMixture[] = snap.docs.map((docSnap) => {
        const m = docSnap.data();
        const ts = m.createdAt?.toDate ? m.createdAt.toDate().toISOString() : new Date().toISOString();
        return {
          id: m.id || docSnap.id,
          name: String(m.name || 'Saved Mixture').slice(0, 80),
          atoms: sanitizeAtoms((m.atoms as Record<string, number>) || {}),
          tempK: sanitizeBurnerTempK(m.tempK),
          pressureAtm: sanitizePressureAtm(m.pressureAtm ?? 1),
          catalystOn: Boolean(m.catalystOn),
          createdAt: ts,
        };
      });
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onMixtures(items);
    },
    (error) => {
      onStatus('offline');
      handleFirestoreError(error, OperationType.LIST, mixturesPath);
    }
  );

  return () => {
    unsubProfile();
    unsubMixtures();
  };
}

export async function syncProfileToFirestore(
  uid: string,
  profile: UserProfileData,
  onStatus: (status: SyncStatus) => void
): Promise<void> {
  saveLocalProfile(profile);
  const userPath = `users/${uid}`;
  onStatus('syncing');
  try {
    const userDocRef = doc(db, 'users', uid);
    const updatePayload = profileFieldsPayload(uid, profile);
    delete updatePayload.uid;
    await updateDoc(userDocRef, updatePayload);
    onStatus('synced');
  } catch (err) {
    onStatus('offline');
    try {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    } catch {
      // Log structured error without crashing UI loop during rapid offline toggles
    }
  }
}

export async function saveMixtureToFirestore(
  uid: string,
  mixture: SavedMixture,
  onStatus: (status: SyncStatus) => void
): Promise<void> {
  const safeId = mixture.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const mixPath = `users/${uid}/savedMixtures/${safeId}`;
  const cleanAtoms = sanitizeAtoms(mixture.atoms);
  if (Object.keys(cleanAtoms).length === 0) return;

  onStatus('syncing');
  try {
    await setDoc(doc(db, 'users', uid, 'savedMixtures', safeId), {
      id: safeId,
      ownerId: uid,
      name: mixture.name.trim().slice(0, 80) || 'Custom Mixture',
      atoms: cleanAtoms,
      tempK: sanitizeBurnerTempK(mixture.tempK),
      pressureAtm: sanitizePressureAtm(mixture.pressureAtm),
      catalystOn: Boolean(mixture.catalystOn),
      createdAt: serverTimestamp(),
    });
    onStatus('synced');
  } catch (err) {
    onStatus('offline');
    handleFirestoreError(err, OperationType.CREATE, mixPath);
  }
}

export async function deleteMixtureFromFirestore(
  uid: string,
  mixtureId: string,
  onStatus: (status: SyncStatus) => void
): Promise<void> {
  const mixPath = `users/${uid}/savedMixtures/${mixtureId}`;
  onStatus('syncing');
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedMixtures', mixtureId));
    onStatus('synced');
  } catch (err) {
    onStatus('offline');
    handleFirestoreError(err, OperationType.DELETE, mixPath);
  }
}
