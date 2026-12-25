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
  deleteMixtureFromFirestore,
  ensureUserProfileDoc,
  loadLocalProfile,
  saveLocalProfile,
  saveMixtureToFirestore,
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
import { QuizMode } from './components/QuizMode';
import {
  CelebrationPayload,
  DiscoveryCelebration,
} from './components/DiscoveryCelebration';
import { LAB_FEATURE_TIERS } from './components/LabFeaturesPanel';

type WorkspaceView = 'table' | 'lab' | 'discoveries' | 'quiz';

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('table');
  const [profile, setProfile] = useState<UserProfileData>(() => loadLocalProfile());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('offline');
  const [selectedElement, setSelectedElement] = useState<ElementData | null>(null);
  const [flaskAtoms, setFlaskAtoms] = useState<Record<string, number>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<CelebrationPayload | null>(null);

  const isDark = profile.preferences.theme === 'dark';
  const toastTimerRef = useRef<number | null>(null);
  const profileRef = useRef<UserProfileData>(profile);
  profileRef.current = profile;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3000);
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

  // Subscribe to Firebase Auth changes
  useEffect(() => {
    const unsub = subscribeAuthChanges((authUser) => {
      setUser(authUser);
      setAuthReady(true);
      if (!authUser) {
        setSyncStatus('offline');
      }
    });
    return unsub;
  }, []);

  // Provision/merge profile doc and subscribe to real-time Cloud Firestore sync
  useEffect(() => {
    if (!authReady || !user || user.isGuest) return;
    let active = true;
    let cleanup: (() => void) | undefined;

    (async () => {
      setSyncStatus('syncing');
      try {
        const merged = await ensureUserProfileDoc(user, profileRef.current);
        if (!active) return;
        setProfile(merged);

        cleanup = subscribeUserFirestore(
          user.uid,
          (patch) => {
            setProfile((prev) => {
              const next: UserProfileData = {
                ...prev,
                ...patch,
                savedMixtures: prev.savedMixtures,
              };
              saveLocalProfile(next);
              return next;
            });
          },
          (mixtures) => {
            setProfile((prev) => {
              const next = { ...prev, savedMixtures: mixtures };
              saveLocalProfile(next);
              return next;
            });
          },
          setSyncStatus
        );
      } catch {
        if (active) setSyncStatus('offline');
      }
    })();

    return () => {
      active = false;
      if (cleanup) cleanup();
    };
  }, [authReady, user]);

  const persistProfile = useCallback(
    (updater: (prev: UserProfileData) => UserProfileData) => {
      setProfile((prev) => {
        const next = updater(prev);
        if (user && !user.isGuest) {
          void syncProfileToFirestore(user.uid, next, setSyncStatus);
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
    const el = ELEMENTS_BY_NUMBER[atomicNumber];
    persistProfile((prev) => {
      const exists = prev.favoriteElements.includes(atomicNumber);
      const favoriteElements = exists
        ? prev.favoriteElements.filter((n) => n !== atomicNumber)
        : [...prev.favoriteElements, atomicNumber];

      if (!exists && el && (favoriteElements.length === 10 || favoriteElements.length === 25)) {
        setCelebration({
          id: `fav-${favoriteElements.length}-${Date.now()}`,
          kind: 'milestone',
          title: `${favoriteElements.length} Favorite Elements Collected!`,
          subtitle: 'Collector Milestone',
          badgeText: el.symbol,
          accentBg: 'var(--md-primary-container)',
          accentFg: 'var(--md-on-primary-container)',
          accentBorder: 'var(--md-primary)',
          detailLine: `Added ${el.name} (#${el.number}) to your personal collection`,
        });
      }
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
      const prevCount = profileRef.current.discoveredCompounds.length;
      if (profileRef.current.discoveredCompounds.includes(reaction.id)) return;

      const newCount = prevCount + 1;
      const unlockedTier = LAB_FEATURE_TIERS.find((t) => t.requiredCount === newCount);

      persistProfile((prev) => {
        if (prev.discoveredCompounds.includes(reaction.id)) return prev;
        return {
          ...prev,
          discoveredCompounds: [...prev.discoveredCompounds, reaction.id],
        };
      });

      setCelebration({
        id: `disc-${reaction.id}-${Date.now()}`,
        kind: unlockedTier ? 'unlock' : 'compound',
        title: reaction.name,
        subtitle: unlockedTier ? 'Discovery + Lab Upgrade Unlocked!' : 'New Compound Synthesized!',
        badgeText: reaction.formula.length > 9 ? reaction.formula.split(' ')[0] : reaction.formula,
        accentBg: 'var(--md-tertiary-container)',
        accentFg: 'var(--md-on-tertiary-container)',
        accentBorder: 'var(--md-tertiary)',
        detailLine: `${newCount}/${REACTIONS.length} compounds discovered · ${reaction.category}`,
        unlockedFeature: unlockedTier?.title,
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
    setProfile((prev) => {
      const next = {
        ...prev,
        savedMixtures: [entry, ...prev.savedMixtures].slice(0, 30),
      };
      saveLocalProfile(next);
      return next;
    });
    if (user && !user.isGuest) {
      void saveMixtureToFirestore(user.uid, entry, setSyncStatus);
    }
    showToast(`Saved mixture "${entry.name}"`);
  };

  const handleDeleteMixture = (id: string) => {
    setProfile((prev) => {
      const next = {
        ...prev,
        savedMixtures: prev.savedMixtures.filter((m) => m.id !== id),
      };
      saveLocalProfile(next);
      return next;
    });
    if (user && !user.isGuest) {
      void deleteMixtureFromFirestore(user.uid, id, setSyncStatus);
    }
  };

  const handleLoadReactionInLab = (reaction: ChemicalReaction) => {
    setFlaskAtoms({ ...reaction.reactants });
    setActiveView('lab');
    showToast(`Loaded reactants for ${reaction.name} into the flask`);
  };

  const handleRecordQuizResult = useCallback(
    (result: { score: number; bestStreak: number; answeredCount: number; correctCount: number }) => {
      const isNewHigh = result.score > profileRef.current.quizStats.bestScore;
      persistProfile((prev) => ({
        ...prev,
        quizStats: {
          bestScore: Math.max(prev.quizStats.bestScore, result.score),
          bestStreak: Math.max(prev.quizStats.bestStreak, result.bestStreak),
          totalAnswered: prev.quizStats.totalAnswered + result.answeredCount,
          totalCorrect: prev.quizStats.totalCorrect + result.correctCount,
        },
      }));

      if (isNewHigh && result.score > 0) {
        setCelebration({
          id: `quiz-best-${Date.now()}`,
          kind: 'milestone',
          title: `New Quiz High Score: ${result.score} pts`,
          subtitle: 'Personal Record!',
          badgeText: `${result.correctCount}/${result.answeredCount}`,
          accentBg: 'var(--md-primary-container)',
          accentFg: 'var(--md-on-primary-container)',
          accentBorder: 'var(--md-primary)',
          detailLine: `Best streak this round: ${result.bestStreak}`,
        });
      }
    },
    [persistProfile]
  );

  const handleGoogleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      const result = await signInWithGoogleFirebase();
      if (result.ok) {
        showToast('Signed in with Google — syncing to Cloud Firestore');
      } else if (result.error) {
        showToast(`Sign-in error: ${result.error.slice(0, 90)}`);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutFirebase();
    setUser(null);
    setSyncStatus('offline');
    showToast('Signed out — Guest / Offline Mode active');
  };

  const discoveredCount = profile.discoveredCompounds.length;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)] overflow-x-hidden">
      {/* STRICT 3-ZONE TOP BAR CONTRACT (Material Design 3 Expressive) */}
      <header className="sticky top-0 z-40 bg-[var(--md-surface-lowest)]/92 backdrop-blur-md border-b border-[var(--md-outline-variant)]">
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
            className="hidden md:flex items-center gap-6 text-sm font-semibold"
          >
            {(
              [
                { id: 'table', label: 'Periodic Table' },
                { id: 'lab', label: 'Chemistry Lab' },
                { id: 'discoveries', label: 'Discovery Log' },
                { id: 'quiz', label: 'Quiz' },
              ] as const
            ).map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-[var(--md-primary)] border-[var(--md-primary)]'
                      : 'text-[var(--md-on-surface-variant)] border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Firebase Google Sign-In / Account Sign-Out) */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="md-spring inline-flex items-center gap-2 rounded-full pl-1.5 pr-4 py-1.5 text-xs font-semibold bg-[var(--md-surface-container)] text-slate-900 dark:text-white hover:bg-[var(--md-surface-high)] whitespace-nowrap shrink-0 cursor-pointer"
                title={`Signed in as ${user.email || user.displayName}. Click to sign out.`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[var(--md-primary)] text-white dark:text-[#0A1938] text-[11px] font-bold flex items-center justify-center">
                    {user.displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[110px] truncate">{user.displayName}</span>
                <LogOut className="w-3.5 h-3.5 opacity-70" />
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="md-spring inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold bg-[#1E56D9] hover:bg-[#1744B2] dark:bg-[#6FA2FF] dark:hover:bg-[#8BB5FF] text-white dark:text-[#0A1938] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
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
          <div className="flex md:hidden items-center gap-1 p-1 rounded-full bg-[var(--md-surface-container)] self-start overflow-x-auto max-w-full">
            {(
              [
                { id: 'table', label: 'Table' },
                { id: 'lab', label: 'Lab' },
                { id: 'discoveries', label: `Log (${discoveredCount})` },
                { id: 'quiz', label: 'Quiz' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeView === item.id
                    ? 'bg-[var(--md-surface-lowest)] text-slate-900 dark:text-white shadow-xs'
                    : 'text-[var(--md-on-surface-variant)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Contextual Workspace Summary (unboxed clean metadata) */}
          <div className="hidden md:flex items-center gap-2 text-xs text-[var(--md-on-surface-variant)]">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {activeView === 'table'
                ? 'Interactive Periodic Table'
                : activeView === 'lab'
                  ? 'Virtual Chemistry Lab'
                  : activeView === 'discoveries'
                    ? 'Compound Discovery Log'
                    : 'Chemistry Mastery Quiz'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">118 Elements</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {discoveredCount}/{REACTIONS.length} Discovered
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {LAB_FEATURE_TIERS.filter((t) => discoveredCount >= t.requiredCount).length}/5 Lab Tools Unlocked
            </span>
          </div>

          {/* Right Utility Controls: Sync Status + Theme Toggle */}
          <div className="flex items-center gap-4 text-xs">
            <span
              className="inline-flex items-center gap-1.5 text-[var(--md-on-surface-variant)] whitespace-nowrap"
              title={
                syncStatus === 'synced'
                  ? 'Synced with Cloud Firestore'
                  : syncStatus === 'syncing'
                    ? 'Syncing with Cloud Firestore...'
                    : 'Guest / Offline Mode (localStorage). Sign in with Google to sync across devices.'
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
                  <CloudOff className="w-3.5 h-3.5" />
                  <span>Guest · Local</span>
                </>
              )}
            </span>

            <span className="text-[var(--md-outline)]" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={handleToggleTheme}
              className="md-spring inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold bg-[var(--md-surface-lowest)] border border-[var(--md-outline-variant)] text-slate-700 dark:text-slate-200 hover:bg-[var(--md-surface-container)] whitespace-nowrap cursor-pointer"
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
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
            onQuickAddToLab={handleAddToLabFromTable}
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

        {activeView === 'quiz' && (
          <QuizMode
            quizStats={profile.quizStats}
            onRecordQuizResult={handleRecordQuizResult}
          />
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="mt-8 border-t border-[var(--md-outline-variant)] py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--md-on-surface-variant)]">
          <span>ElementCraft · Interactive Periodic Table & Virtual Chemistry Lab</span>
          <span>118 Elements · {REACTIONS.length} Reactions · Quiz Mode & Cloud Sync</span>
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

      {/* Celebratory New Discovery / Unlock Notification */}
      <DiscoveryCelebration
        celebration={celebration}
        onDismiss={() => setCelebration(null)}
        onAction={
          celebration?.kind === 'compound' || celebration?.kind === 'unlock'
            ? () => setActiveView('discoveries')
            : undefined
        }
        actionLabel="View Log"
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
