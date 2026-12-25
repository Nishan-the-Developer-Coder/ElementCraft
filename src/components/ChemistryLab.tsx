import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  ELEMENTS,
  ELEMENTS_BY_SYMBOL,
  getCategoryStyles,
  kelvinToCelsius,
} from '../data/elementsData';
import {
  ChemicalReaction,
  LAB_REAGENTS,
  REACTIONS,
  evaluateFlaskReaction,
} from '../data/reactionsData';
import { SavedMixture } from '../services/firebaseSync';
import { FlaskCanvas } from './FlaskCanvas';
import { LAB_FEATURE_TIERS, LabFeaturesPanel } from './LabFeaturesPanel';

interface ChemistryLabProps {
  flaskAtoms: Record<string, number>;
  onChangeAtoms: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  discoveredIds: string[];
  onDiscoverReaction: (reaction: ChemicalReaction) => void;
  savedMixtures: SavedMixture[];
  onSaveMixture: (mixture: Omit<SavedMixture, 'id' | 'createdAt'>) => void;
  onDeleteMixture: (id: string) => void;
  skipExplosionShake: boolean;
  onToggleSkipExplosionShake: () => void;
  isDark: boolean;
}

interface QuickPreset {
  label: string;
  formula: string;
  atoms: Record<string, number>;
  reagents?: Record<string, number>;
  tempK?: number;
  catalyst?: boolean;
  triggerSpark?: boolean;
}

const QUICK_EXPERIMENTS: QuickPreset[] = [
  { label: 'Water Synthesis', formula: '2H + O + Spark', atoms: { H: 2, O: 1 }, triggerSpark: true },
  { label: 'Table Salt', formula: 'Na + Cl', atoms: { Na: 1, Cl: 1 } },
  { label: 'Cesium + Water Explosion', formula: 'Cs + H₂O', atoms: { Cs: 1, H: 2, O: 1 }, reagents: { Cs: 1, H2O: 1 } },
  { label: 'Acid-Base Neutralization', formula: 'NaOH + HCl', atoms: { Na: 1, O: 1, H: 2, Cl: 1 }, reagents: { NaOH: 1, HCl: 1 } },
  { label: 'Elephant Toothpaste', formula: '2 H₂O₂ + Catalyst', atoms: { H: 4, O: 4 }, reagents: { H2O2: 2 }, catalyst: true },
  { label: 'Limestone Calcination', formula: 'CaCO₃ + 1200 K', atoms: { Ca: 1, C: 1, O: 3 }, reagents: { CaCO3: 1 }, tempK: 1200 },
  { label: 'Haber Ammonia', formula: 'N + 3H + Cat + 700 K', atoms: { N: 1, H: 3 }, tempK: 700, catalyst: true },
  { label: 'Thermite Meltdown', formula: '2Al + 2Fe + 3O', atoms: { Al: 2, Fe: 2, O: 3 }, tempK: 1600, triggerSpark: true },
  { label: 'Golden Rain', formula: 'Pb + 2I', atoms: { Pb: 1, I: 2 } },
];

const FEATURED_SYMBOLS = [
  'H', 'C', 'N', 'O', 'F', 'Na', 'Mg', 'Al', 'Si', 'P',
  'S', 'Cl', 'K', 'Ca', 'Ti', 'Fe', 'Cu', 'Zn', 'Br', 'Ag',
  'I', 'Xe', 'Cs', 'Ba', 'W', 'Au', 'Hg', 'Pb', 'Li', 'Rb',
];

function phClassification(ph: number | null): { label: string; colorClass: string } {
  if (ph === null) return { label: 'N/A', colorClass: 'text-slate-500 dark:text-slate-400' };
  if (ph < 6.5) return { label: 'Acidic', colorClass: 'text-rose-700 dark:text-rose-400' };
  if (ph <= 7.5) return { label: 'Neutral', colorClass: 'text-emerald-700 dark:text-emerald-400' };
  return { label: 'Alkaline (Basic)', colorClass: 'text-indigo-700 dark:text-indigo-400' };
}

export const ChemistryLab: React.FC<ChemistryLabProps> = ({
  flaskAtoms,
  onChangeAtoms,
  discoveredIds,
  onDiscoverReaction,
  savedMixtures,
  onSaveMixture,
  onDeleteMixture,
  skipExplosionShake,
  onToggleSkipExplosionShake,
  isDark,
}) => {
  const [burnerTempK, setBurnerTempK] = useState(298);
  const [catalystOn, setCatalystOn] = useState(false);
  const [sparkActive, setSparkActive] = useState(false);
  const [sparkPulseId, setSparkPulseId] = useState(0);
  const [explosionPulseId, setExplosionPulseId] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [reagentsUsed, setReagentsUsed] = useState<Record<string, number>>({});
  const [pickerTab, setPickerTab] = useState<'elements' | 'reagents' | 'presets' | 'saved'>('elements');
  const [elementSearch, setElementSearch] = useState('');
  const [dragOverFlask, setDragOverFlask] = useState(false);
  const [newlyDiscoveredId, setNewlyDiscoveredId] = useState<string | null>(null);
  const [mixtureName, setMixtureName] = useState('');
  const [lastExplosionId, setLastExplosionId] = useState<string | null>(null);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [pressureAtm, setPressureAtm] = useState(1.0);
  const [batchMultiplier, setBatchMultiplier] = useState(1);

  const unlockedFeatureCount = useMemo(
    () => LAB_FEATURE_TIERS.filter((t) => discoveredIds.length >= t.requiredCount).length,
    [discoveredIds.length]
  );

  const activeEntries = useMemo(
    () => Object.entries(flaskAtoms).filter(([, count]) => count > 0),
    [flaskAtoms]
  );

  const totalAtoms = useMemo(
    () => activeEntries.reduce((sum, [, c]) => sum + c, 0),
    [activeEntries]
  );

  const evaluation = useMemo(
    () =>
      evaluateFlaskReaction({
        atoms: flaskAtoms,
        tempK: burnerTempK,
        catalystOn,
        sparkTriggered: sparkActive,
        reagentsUsed,
      }),
    [flaskAtoms, burnerTempK, catalystOn, sparkActive, reagentsUsed]
  );

  const matchedReaction = evaluation.status === 'matched' ? evaluation.reaction || null : null;

  // Record discovery and trigger explosive animation if matched
  useEffect(() => {
    if (!matchedReaction) {
      setLastExplosionId(null);
      return;
    }

    if (!discoveredIds.includes(matchedReaction.id)) {
      setNewlyDiscoveredId(matchedReaction.id);
      onDiscoverReaction(matchedReaction);
    }

    if (matchedReaction.isExplosive && lastExplosionId !== matchedReaction.id) {
      setLastExplosionId(matchedReaction.id);
      setExplosionPulseId((n) => n + 1);
      if (!skipExplosionShake) {
        setShaking(true);
        const timer = window.setTimeout(() => setShaking(false), 620);
        return () => window.clearTimeout(timer);
      }
    }
  }, [matchedReaction, discoveredIds, onDiscoverReaction, lastExplosionId, skipExplosionShake]);

  const adjustAtom = (symbol: string, delta: number) => {
    setSparkActive(false);
    setNewlyDiscoveredId(null);
    setReagentsUsed((prev) => {
      const next = { ...prev };
      const cur = (next[symbol] || 0) + delta;
      if (cur <= 0) delete next[symbol];
      else next[symbol] = cur;
      return next;
    });
    onChangeAtoms((prev) => {
      const next = { ...prev };
      const updated = (next[symbol] || 0) + delta;
      if (updated <= 0) delete next[symbol];
      else next[symbol] = Math.min(20, updated);
      return next;
    });
  };

  const addReagent = (reagentId: string, atoms: Record<string, number>) => {
    setSparkActive(false);
    setNewlyDiscoveredId(null);
    setReagentsUsed((prev) => ({
      ...prev,
      [reagentId]: (prev[reagentId] || 0) + 1,
    }));
    onChangeAtoms((prev) => {
      const next = { ...prev };
      for (const [sym, cnt] of Object.entries(atoms)) {
        next[sym] = Math.min(24, (next[sym] || 0) + cnt);
      }
      return next;
    });
  };

  const resetFlask = () => {
    onChangeAtoms({});
    setReagentsUsed({});
    setBurnerTempK(298);
    setPressureAtm(1.0);
    setBatchMultiplier(1);
    setCatalystOn(false);
    setSparkActive(false);
    setNewlyDiscoveredId(null);
    setLastExplosionId(null);
  };

  const triggerSpark = () => {
    setSparkActive(true);
    setSparkPulseId((n) => n + 1);
  };

  const applyPreset = (preset: QuickPreset) => {
    setNewlyDiscoveredId(null);
    setLastExplosionId(null);
    onChangeAtoms({ ...preset.atoms });
    setReagentsUsed(preset.reagents ? { ...preset.reagents } : {});
    setBurnerTempK(preset.tempK ?? 298);
    setCatalystOn(Boolean(preset.catalyst));
    if (preset.triggerSpark) {
      setSparkActive(true);
      setSparkPulseId((n) => n + 1);
    } else {
      setSparkActive(false);
    }
  };

  const handleSaveCurrentMixture = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalAtoms === 0) return;
    const defaultLabel = activeEntries.map(([s, c]) => `${s}${c > 1 ? c : ''}`).join(' + ');
    onSaveMixture({
      name: mixtureName.trim() || defaultLabel,
      atoms: { ...flaskAtoms },
      tempK: burnerTempK,
      pressureAtm,
      catalystOn,
    });
    setMixtureName('');
  };

  const handleDropOnFlask = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverFlask(false);
    const symbol = e.dataTransfer.getData('text/element-symbol');
    const reagentId = e.dataTransfer.getData('text/reagent-id');
    if (reagentId) {
      const reagent = LAB_REAGENTS.find((r) => r.id === reagentId);
      if (reagent) addReagent(reagent.id, reagent.atoms);
    } else if (symbol && ELEMENTS_BY_SYMBOL[symbol]) {
      adjustAtom(symbol, 1);
    }
  };

  const filteredElements = useMemo(() => {
    const q = elementSearch.trim().toLowerCase();
    if (!q) {
      // Show featured reactive lab elements first, followed by remaining elements
      const featured = FEATURED_SYMBOLS.map((s) => ELEMENTS_BY_SYMBOL[s]).filter(Boolean);
      const featuredSet = new Set(FEATURED_SYMBOLS);
      const rest = ELEMENTS.filter((el) => !featuredSet.has(el.symbol));
      return [...featured, ...rest];
    }
    return ELEMENTS.filter(
      (el) =>
        el.name.toLowerCase().includes(q) ||
        el.symbol.toLowerCase().includes(q) ||
        String(el.number) === q
    );
  }, [elementSearch]);

  const phValue = matchedReaction?.ph ?? (totalAtoms > 0 ? 7.0 : null);
  const phInfo = phClassification(phValue);

  return (
    <div className="space-y-6">
      {featuresOpen && (
        <LabFeaturesPanel
          discoveredCount={discoveredIds.length}
          flaskAtoms={flaskAtoms}
          matchedReaction={matchedReaction}
          candidateReaction={evaluation.reaction || null}
          burnerTempK={burnerTempK}
          catalystOn={catalystOn}
          pressureAtm={pressureAtm}
          onPressureChange={setPressureAtm}
          batchMultiplier={batchMultiplier}
          onBatchMultiplierChange={setBatchMultiplier}
          onCompleteStoichiometry={(rxn) => {
            onChangeAtoms({ ...rxn.reactants });
            setReagentsUsed(rxn.reagentRecipe ? { ...rxn.reagentRecipe } : {});
            setSparkActive(false);
          }}
          onAutoActivate={(rxn) => {
            if (rxn.minTempK && burnerTempK < rxn.minTempK) {
              setBurnerTempK(rxn.minTempK);
            }
            if (rxn.requiresCatalyst) setCatalystOn(true);
            if (rxn.requiresSpark) {
              setSparkActive(true);
              setSparkPulseId((n) => n + 1);
            }
          }}
          onClose={() => setFeaturesOpen(false)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT STAGE: Interactive Reaction Vessel & Live Instruments */}
      <section
        className={`lg:col-span-7 md-card p-5 sm:p-6 space-y-5 ${
          shaking ? 'animate-lab-shake' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Virtual Reaction Vessel
            </h2>
            <p className="text-xs text-[var(--md-on-surface-variant)]">
              Drag elements or reagents into the flask · {discoveredIds.length}/{REACTIONS.length} discovered
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Small icon tab button for Advanced Lab Features */}
            <button
              type="button"
              onClick={() => setFeaturesOpen((o) => !o)}
              className={`md-spring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                featuresOpen
                  ? 'bg-[var(--md-primary)] text-white dark:text-[#0A1938] border-[var(--md-primary)]'
                  : 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border-transparent hover:brightness-95'
              }`}
              title="Toggle Advanced Lab Features (unlocks up to 10 discovered compounds)"
              aria-expanded={featuresOpen}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{unlockedFeatureCount}/5</span>
            </button>

            <button
              type="button"
              onClick={onToggleSkipExplosionShake}
              className={`md-spring rounded-full px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                skipExplosionShake
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                  : 'bg-[var(--md-surface-low)] text-slate-600 dark:text-slate-300 border-[var(--md-outline-variant)]'
              }`}
              title="Toggle screen shake effect during volatile lab reactions"
            >
              {skipExplosionShake ? 'Shake: Off' : 'Shake: On'}
            </button>
            <button
              type="button"
              onClick={resetFlask}
              disabled={totalAtoms === 0 && burnerTempK === 298 && !catalystOn}
              className="md-spring inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold bg-[var(--md-surface-container)] text-slate-700 dark:text-slate-200 hover:bg-[var(--md-surface-high)] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Interactive Flask Canvas Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOverFlask(true);
          }}
          onDragLeave={() => setDragOverFlask(false)}
          onDrop={handleDropOnFlask}
          className={`relative rounded-[20px] border-2 transition-colors px-4 py-3 ${
            dragOverFlask
              ? 'border-[#1D4ED8] bg-blue-50/70 dark:border-sky-400 dark:bg-sky-950/40 border-dashed'
              : matchedReaction?.isExplosive
                ? 'border-rose-400/80 dark:border-rose-600/70 bg-rose-50/40 dark:bg-rose-950/20'
                : 'border-[#DCE3EE] dark:border-[#263247] bg-[#F6F8FC] dark:bg-[#0D131F]'
          }`}
        >
          <FlaskCanvas
            totalAtoms={totalAtoms}
            tempK={burnerTempK}
            catalystOn={catalystOn}
            sparkPulseId={sparkPulseId}
            activeReaction={matchedReaction}
            explosionPulseId={explosionPulseId}
            isDark={isDark}
          />

          {/* Compact Corner Instrument Badges (text-first) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DCE3EE] dark:border-[#263247] text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            <span>
              Burner: <strong className="text-slate-900 dark:text-white">{burnerTempK} K</strong> ({kelvinToCelsius(burnerTempK)} °C)
            </span>
            <span>
              Catalyst: <strong className={catalystOn ? 'text-emerald-700 dark:text-emerald-400' : ''}>{catalystOn ? 'Active' : 'Off'}</strong>
            </span>
            <span>
              Atoms: <strong className="text-slate-900 dark:text-white">{totalAtoms}</strong>
            </span>
          </div>
        </div>

        {/* Active Atoms Inside Flask with +/- Steppers */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Flask Contents
            </h3>
            {activeEntries.length > 0 && (
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Empirical: {activeEntries.map(([sym, c]) => `${sym}${c > 1 ? c : ''}`).join('')}
              </span>
            )}
          </div>

          {activeEntries.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
              Flask is empty. Add elements or click a Quick Experiment on the right to start reacting.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {activeEntries.map(([symbol, count]) => {
                const el = ELEMENTS_BY_SYMBOL[symbol];
                const st = el ? getCategoryStyles(el.category) : null;
                return (
                  <div
                    key={symbol}
                    style={
                      st
                        ? { backgroundColor: st.bg, color: st.fg, borderColor: st.border }
                        : undefined
                    }
                    className="inline-flex items-center gap-2 rounded-full border pl-3.5 pr-1.5 py-1 text-sm font-semibold"
                  >
                    <span className="font-bold">{symbol}</span>
                    <span className="font-mono tabular-nums text-xs">×{count}</span>
                    <div className="inline-flex items-center gap-0.5 ml-1">
                      <button
                        type="button"
                        onClick={() => adjustAtom(symbol, -1)}
                        className="w-6 h-6 rounded-full inline-flex items-center justify-center bg-white/75 dark:bg-slate-950/40 hover:bg-white dark:hover:bg-slate-950/70 transition-colors cursor-pointer"
                        aria-label={`Remove one ${symbol} atom`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustAtom(symbol, 1)}
                        className="w-6 h-6 rounded-full inline-flex items-center justify-center bg-white/75 dark:bg-slate-950/40 hover:bg-white dark:hover:bg-slate-950/70 transition-colors cursor-pointer"
                        aria-label={`Add one ${symbol} atom`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live pH Meter & Reaction Telemetry Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#DCE3EE] dark:border-[#263247]">
          {/* pH Meter */}
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">pH Meter</span>
              <span className={`text-xs font-semibold ${phInfo.colorClass}`}>{phInfo.label}</span>
            </div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
              {phValue !== null ? phValue.toFixed(1) : '—'}
            </div>
            <div className="relative h-2 rounded-full bg-gradient-to-r from-rose-500 via-emerald-500 to-indigo-600">
              {phValue !== null && (
                <span
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-900 dark:border-slate-100 shadow"
                  style={{ left: `${Math.max(2, Math.min(98, (phValue / 14) * 100))}%` }}
                />
              )}
            </div>
          </div>

          {/* State Readout */}
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Resulting State</span>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {matchedReaction ? matchedReaction.productState : totalAtoms > 0 ? 'Unreacted' : 'Empty'}
            </p>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {matchedReaction ? matchedReaction.enthalpyLabel : 'Ready for synthesis'}
            </p>
          </div>

          {/* Balanced Equation */}
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Balanced Equation</span>
            <p className="font-mono text-xs sm:text-sm font-semibold text-slate-900 dark:text-white break-words leading-snug">
              {matchedReaction ? matchedReaction.equation : '—'}
            </p>
          </div>
        </div>

        {/* Scientific Outcome & Reaction Feedback Banner */}
        <div className="pt-4 border-t border-[#DCE3EE] dark:border-[#263247]">
          {matchedReaction ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  {matchedReaction.isExplosive && (
                    <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {matchedReaction.name}{' '}
                    <span className="font-mono text-[#1D4ED8] dark:text-sky-400">
                      ({matchedReaction.formula})
                    </span>
                  </h3>
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {matchedReaction.category} · {matchedReaction.isExothermic ? 'Exothermic' : 'Endothermic'}
                </span>
              </div>

              {newlyDiscoveredId === matchedReaction.id && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  New compound recorded in your Discovery Log ({discoveredIds.length}/{REACTIONS.length}).
                </p>
              )}

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {matchedReaction.explanation}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-slate-700 dark:text-slate-200">Applications:</strong>{' '}
                {matchedReaction.realWorldUse}
              </p>
            </div>
          ) : evaluation.status === 'needs-condition' ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                Activation Energy Needed
              </p>
              <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {evaluation.missingConditions?.map((cond, idx) => (
                  <li key={idx}>{cond}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-400">{evaluation.message}</p>
          )}
        </div>
      </section>

      {/* RIGHT DECK: Equipment Controls + Element/Reagent Picker */}
      <aside className="lg:col-span-5 space-y-6">
        {/* Lab Equipment Card */}
        <section className="rounded-[24px] bg-white dark:bg-[#131A26] border border-[#DCE3EE] dark:border-[#263247] p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Lab Equipment Controls
          </h2>

          {/* Bunsen Burner Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Flame className="w-4 h-4 text-orange-500" />
                <span>Bunsen Burner</span>
              </span>
              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                {burnerTempK} K ({kelvinToCelsius(burnerTempK)} °C)
              </span>
            </div>
            <input
              type="range"
              min={298}
              max={3000}
              step={10}
              value={burnerTempK}
              onChange={(e) => setBurnerTempK(Number(e.target.value))}
              aria-label="Bunsen burner temperature in Kelvin"
              className="w-full md3-slider bg-gradient-to-r from-sky-400 via-orange-400 to-rose-600"
            />
            <div className="flex flex-wrap gap-1.5">
              {[298, 600, 1000, 1600, 2500].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setBurnerTempK(t)}
                  className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                    burnerTempK === t
                      ? 'bg-orange-600 text-white'
                      : 'bg-[#EDF1F8] dark:bg-[#1A2333] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {t} K
                </button>
              ))}
            </div>
          </div>

          {/* Catalyst & Spark Igniter Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setCatalystOn((c) => !c)}
              className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                catalystOn
                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                  : 'bg-[#F6F8FC] dark:bg-[#0D131F] text-slate-700 dark:text-slate-200 border-[#DCE3EE] dark:border-[#263247] hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{catalystOn ? 'Catalyst: On' : 'Catalyst: Off'}</span>
            </button>

            <button
              type="button"
              onClick={triggerSpark}
              className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white transition-colors active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>Spark Igniter</span>
            </button>
          </div>

          {/* Save Custom Mixture Form */}
          <form onSubmit={handleSaveCurrentMixture} className="flex items-center gap-2 pt-3 border-t border-[#DCE3EE] dark:border-[#263247]">
            <input
              type="text"
              value={mixtureName}
              onChange={(e) => setMixtureName(e.target.value)}
              placeholder="Name custom mixture to save..."
              className="flex-1 min-w-0 rounded-full bg-[#F6F8FC] dark:bg-[#0D131F] border border-[#DCE3EE] dark:border-[#263247] px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            <button
              type="submit"
              disabled={totalAtoms === 0}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-35 transition-opacity whitespace-nowrap cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </form>
        </section>

        {/* Element & Reagent Dispenser Card */}
        <section className="rounded-[24px] bg-white dark:bg-[#131A26] border border-[#DCE3EE] dark:border-[#263247] p-5 sm:p-6 space-y-4">
          {/* Segmented Picker Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-[#EDF1F8] dark:bg-[#1A2333] overflow-x-auto">
            {(
              [
                { id: 'elements', label: 'Elements' },
                { id: 'reagents', label: 'Reagents' },
                { id: 'presets', label: 'Experiments' },
                { id: 'saved', label: `Saved (${savedMixtures.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPickerTab(t.id)}
                className={`flex-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  pickerTab === t.id
                    ? 'bg-white dark:bg-[#0D131F] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab 1: All 118 Elements Dispenser */}
          {pickerTab === 'elements' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={elementSearch}
                  onChange={(e) => setElementSearch(e.target.value)}
                  placeholder="Find any of the 118 elements..."
                  className="w-full rounded-full bg-[#F6F8FC] dark:bg-[#0D131F] border border-[#DCE3EE] dark:border-[#263247] pl-10 pr-4 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 max-h-[340px] overflow-y-auto pr-1">
                {filteredElements.map((el) => {
                  const st = getCategoryStyles(el.category);
                  const countInFlask = flaskAtoms[el.symbol] || 0;
                  return (
                    <button
                      key={el.number}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/element-symbol', el.symbol);
                      }}
                      onClick={() => adjustAtom(el.symbol, 1)}
                      style={{
                        backgroundColor: st.bg,
                        color: st.fg,
                        borderColor: st.border,
                      }}
                      className="relative rounded-2xl border p-2 flex flex-col items-center justify-center hover:brightness-95 active:scale-95 transition-transform cursor-grab active:cursor-grabbing"
                      title={`Click or drag to add ${el.name} (${el.symbol})`}
                    >
                      <span className="font-mono text-[9px] opacity-80 leading-none">
                        {el.number}
                      </span>
                      <span className="text-sm font-extrabold leading-tight mt-0.5">
                        {el.symbol}
                      </span>
                      <span className="text-[9px] truncate w-full text-center opacity-85">
                        {el.name}
                      </span>
                      {countInFlask > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-mono text-[10px] font-bold flex items-center justify-center">
                          {countInFlask}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 2: Common Bench Reagents */}
          {pickerTab === 'reagents' && (
            <div className="grid grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
              {LAB_REAGENTS.map((reagent) => (
                <button
                  key={reagent.id}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/reagent-id', reagent.id);
                  }}
                  onClick={() => addReagent(reagent.id, reagent.atoms)}
                  className="rounded-2xl border border-[#DCE3EE] dark:border-[#263247] bg-[#F6F8FC] dark:bg-[#0D131F] hover:border-[#1D4ED8] dark:hover:border-sky-400 p-3 text-left transition-colors cursor-grab active:cursor-grabbing"
                >
                  <p className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                    {reagent.formula}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {reagent.name}
                  </p>
                </button>
              ))}
            </div>
          )}

          {/* Tab 3: Guided Quick Experiments */}
          {pickerTab === 'presets' && (
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {QUICK_EXPERIMENTS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="w-full rounded-2xl border border-[#DCE3EE] dark:border-[#263247] bg-[#F6F8FC] dark:bg-[#0D131F] hover:border-[#1D4ED8] dark:hover:border-sky-400 px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {preset.label}
                    </p>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {preset.formula}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-sky-400 shrink-0">
                    Load →
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Tab 4: Saved Custom Mixtures */}
          {pickerTab === 'saved' && (
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {savedMixtures.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                  No saved mixtures yet. Mix atoms in the flask and click Save above.
                </p>
              ) : (
                savedMixtures.map((mix) => (
                  <div
                    key={mix.id}
                    className="rounded-2xl border border-[#DCE3EE] dark:border-[#263247] bg-[#F6F8FC] dark:bg-[#0D131F] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChangeAtoms({ ...mix.atoms });
                        setReagentsUsed({});
                        setBurnerTempK(mix.tempK);
                        setPressureAtm(mix.pressureAtm ?? 1);
                        setCatalystOn(mix.catalystOn);
                        setSparkActive(false);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {mix.name}
                      </p>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                        {Object.entries(mix.atoms)
                          .map(([s, c]) => `${s}${c > 1 ? c : ''}`)
                          .join(' + ')}{' '}
                        · {mix.tempK} K · {(mix.pressureAtm ?? 1).toFixed(1)} atm{mix.catalystOn ? ' · Cat' : ''}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMixture(mix.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      aria-label={`Delete saved mixture ${mix.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      </aside>
      </div>
    </div>
  );
};
