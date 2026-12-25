import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { ELEMENTS_BY_NUMBER, ElementData } from './data/elementsData';
import { ChemicalReaction, REACTIONS } from './data/reactionsData';
import {
  AuthUser,
  SavedMixture,
  SyncStatus,
  UserProfileData,
  loadLocalProfile,
  saveLocalProfile,
  signInWithGoogleFirebase,
  signOutFirebase,
  subscribeAuthChanges,
  subscribeUserFirestore,
  syncProfileToFirestore,
} from './services/firebaseSync';
import { PeriodicTable } from './components/PeriodicTable';
import { ElementDrawer } from './components/ElementDrawer';
import { ChemistryLab } from './components/ChemistryLab';
import { DiscoveryLog } from './components/DiscoveryLog';
import { FirebaseSetupModal } from './components/FirebaseSetupModal';

type WorkspaceView = 'table' | 'lab' | 'discoveries';

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('table');
  const [profile, setProfile] = useState<UserProfileData>(() => loadLocalProfile());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('offline');
  const [selectedElement, setSelectedElement] = useState<ElementData | null>(null);
  const [flaskAtoms, setFlaskAtoms] = useState<Record<string, number>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isDark = profile.preferences.theme === 'dark';
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Sync HTML .dark class and localStorage theme key
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('elementcraft_theme', profile.preferences.theme);
    } catch {
      // Ignore storage access errors
    }
  }, [isDark, profile.preferences.theme]);

  // Subscribe to Firebase Auth changes when configured
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    subscribeAuthChanges((authUser) => {
      setUser(authUser);
      if (!authUser) setSyncStatus('offline');
    }).then((unsub) => {
      cleanup = unsub;
    });
    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  // Subscribe to Firestore real-time profile sync under users/{uid} when signed in
  useEffect(() => {
    if (!user || user.isGuest) return;
    let cleanup: (() => void) | undefined;
    subscribeUserFirestore(
      user.uid,
      (remoteProfile) => {
        setProfile(remoteProfile);
      },
      setSyncStatus
    ).then((unsub) => {
      cleanup = unsub;
    });
    return () => {
      if (cleanup) cleanup();
    };
  }, [user]);

  const persistProfile = useCallback(
    (updater: (prev: UserProfileData) => UserProfileData) => {
      setProfile((prev) => {
        const next = updater(prev);
        if (user && !user.isGuest) {
          syncProfileToFirestore(user.uid, next, setSyncStatus);
        } else {
          saveLocalProfile(next);
        }
        return next;
      });
    },
    [user]
  );

  const handleToggleTheme = () => {
    persistProfile((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const handleTemperatureChange = (tempK: number) => {
    persistProfile((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        temperatureK: tempK,
      },
    }));
  };

  const handleToggleFavorite = (atomicNumber: number) => {
    persistProfile((prev) => {
      const exists = prev.favoriteElements.includes(atomicNumber);
      const favoriteElements = exists
        ? prev.favoriteElements.filter((n) => n !== atomicNumber)
        : [...prev.favoriteElements, atomicNumber];
      return { ...prev, favoriteElements };
    });
  };

  const handleAddToLabFromTable = (symbol: string) => {
    setFlaskAtoms((prev) => ({
      ...prev,
      [symbol]: Math.min(20, (prev[symbol] || 0) + 1),
    }));
    showToast(`Added 1 ${symbol} atom to Virtual Chemistry Lab`);
  };

  const handleDiscoverReaction = useCallback(
    (reaction: ChemicalReaction) => {
      persistProfile((prev) => {
        if (prev.discoveredCompounds.includes(reaction.id)) return prev;
        return {
          ...prev,
          discoveredCompounds: [...prev.discoveredCompounds, reaction.id],
        };
      });
    },
    [persistProfile]
  );

  const handleSaveMixture = (mix: Omit<SavedMixture, 'id' | 'createdAt'>) => {
    const entry: SavedMixture = {
      ...mix,
      id: `mix_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    persistProfile((prev) => ({
      ...prev,
      savedMixtures: [entry, ...prev.savedMixtures].slice(0, 30),
    }));
    showToast(`Saved mixture "${entry.name}"`);
  };

  const handleDeleteMixture = (id: string) => {
    persistProfile((prev) => ({
      ...prev,
      savedMixtures: prev.savedMixtures.filter((m) => m.id !== id),
    }));
  };

  const handleLoadReactionInLab = (reaction: ChemicalReaction) => {
    setFlaskAtoms({ ...reaction.reactants });
    setActiveView('lab');
    showToast(`Loaded reactants for ${reaction.name} into the flask`);
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    const result = await signInWithGoogleFirebase();
    if (result.needsSetup) {
      setSetupModalOpen(true);
    } else if (!result.ok && result.error) {
      setAuthError(result.error);
      setSetupModalOpen(true);
    }
  };

  const handleSignOut = async () => {
    await signOutFirebase();
    setUser(null);
    setSyncStatus('offline');
    showToast('Signed out — switched to Guest / Offline Mode');
  };

  const discoveredCount = profile.discoveredCompounds.length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] dark:bg-[#0B0F17] text-[#111827] dark:text-[#F1F5F9] overflow-x-hidden">
      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header className="sticky top-0 z-40 bg-white/92 dark:bg-[#0F1522]/92 backdrop-blur-md border-b border-[#DCE3EE] dark:border-[#263247]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('table')}
            className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            ElementCraft
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary workspace navigation"
            className="hidden md:flex items-center gap-7 text-sm font-semibold"
          >
            {(
              [
                { id: 'table', label: 'Periodic Table' },
                { id: 'lab', label: 'Chemistry Lab' },
                { id: 'discoveries', label: 'Discovery Log' },
              ] as const
            ).map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-[#1D4ED8] dark:text-sky-400 border-[#1D4ED8] dark:border-sky-400'
                      : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Google Sign-In / Account Sign-Out) */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold bg-[#EDF1F8] dark:bg-[#1A2333] text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={`Signed in as ${user.displayName}. Click to sign out.`}
              >
                <span className="max-w-[110px] truncate">{user.displayName}</span>
                <LogOut className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Mobile Workspace Navigation Tabs + Utility Strip (Theme & Sync Status) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Mobile-only navigation switcher */}
          <div className="flex md:hidden items-center gap-1 p-1 rounded-full bg-[#EDF1F8] dark:bg-[#1A2333] self-start">
            {(
              [
                { id: 'table', label: 'Table' },
                { id: 'lab', label: 'Lab' },
                { id: 'discoveries', label: `Log (${discoveredCount})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeView === item.id
                    ? 'bg-white dark:bg-[#0D131F] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Contextual Workspace Summary (unboxed clean metadata) */}
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {activeView === 'table'
                ? 'Interactive Periodic Table'
                : activeView === 'lab'
                  ? 'Virtual Chemistry Lab'
                  : 'Compound Discovery Log'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">118 Elements</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {discoveredCount}/{REACTIONS.length} Discovered
            </span>
          </div>

          {/* Right Utility Controls: Sync Status + Theme Toggle */}
          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => !user && setSetupModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              title={
                syncStatus === 'synced'
                  ? 'Synced with Cloud Firestore'
                  : syncStatus === 'syncing'
                    ? 'Syncing with Cloud Firestore...'
                    : 'Guest / Offline Mode (localStorage). Click for Cloud Firestore setup.'
              }
            >
              {syncStatus === 'synced' ? (
                <>
                  <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">Synced</span>
                </>
              ) : syncStatus === 'syncing' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 animate-spin" />
                  <span className="font-semibold text-sky-700 dark:text-sky-400">Syncing</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Offline · Guest Mode</span>
                </>
              )}
            </button>

            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={handleToggleTheme}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold bg-white dark:bg-[#131A26] border border-[#DCE3EE] dark:border-[#263247] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
        </div>

        {/* Active Workspace View */}
        {activeView === 'table' && (
          <PeriodicTable
            temperatureK={profile.preferences.temperatureK}
            onTemperatureChange={handleTemperatureChange}
            favoriteElements={profile.favoriteElements}
            onSelectElement={setSelectedElement}
            onQuickAddToLab={(sym) => {
              handleAddToLabFromTable(sym);
            }}
          />
        )}

        {activeView === 'lab' && (
          <ChemistryLab
            flaskAtoms={flaskAtoms}
            onChangeAtoms={setFlaskAtoms}
            discoveredIds={profile.discoveredCompounds}
            onDiscoverReaction={handleDiscoverReaction}
            savedMixtures={profile.savedMixtures}
            onSaveMixture={handleSaveMixture}
            onDeleteMixture={handleDeleteMixture}
            skipExplosionShake={profile.preferences.skipExplosionShake}
            onToggleSkipExplosionShake={() =>
              persistProfile((prev) => ({
                ...prev,
                preferences: {
                  ...prev.preferences,
                  skipExplosionShake: !prev.preferences.skipExplosionShake,
                },
              }))
            }
            isDark={isDark}
          />
        )}

        {activeView === 'discoveries' && (
          <DiscoveryLog
            discoveredIds={profile.discoveredCompounds}
            onLoadReactionInLab={handleLoadReactionInLab}
          />
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="mt-8 border-t border-[#DCE3EE] dark:border-[#263247] py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>ElementCraft · Interactive Periodic Table & Virtual Chemistry Lab</span>
          <span>118 Elements · {REACTIONS.length} Chemical Reactions · Static GitHub Pages & Firebase Ready</span>
        </div>
      </footer>

      {/* Element Details Inspection Drawer */}
      <ElementDrawer
        element={selectedElement}
        temperatureK={profile.preferences.temperatureK}
        onTemperatureChange={handleTemperatureChange}
        isFavorite={
          selectedElement ? profile.favoriteElements.includes(selectedElement.number) : false
        }
        onToggleFavorite={handleToggleFavorite}
        onAddToLab={(symbol) => {
          handleAddToLabFromTable(symbol);
          setSelectedElement(null);
          setActiveView('lab');
        }}
        onSelectElementNumber={(num) => {
          const next = ELEMENTS_BY_NUMBER[num];
          if (next) setSelectedElement(next);
        }}
        onClose={() => setSelectedElement(null)}
      />

      {/* Firebase Setup Guidance Dialog */}
      <FirebaseSetupModal
        open={setupModalOpen}
        errorMessage={authError}
        onClose={() => setSetupModalOpen(false)}
      />

      {/* Non-blocking Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-5 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
