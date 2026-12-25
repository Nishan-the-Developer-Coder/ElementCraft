import React, { useMemo } from 'react';
import {
  Activity,
  Gauge,
  Layers,
  Lock,
  LockOpen,
  Scale,
  Wand2,
  X,
} from 'lucide-react';
import { ChemicalReaction, REACTIONS } from '../data/reactionsData';

export interface LabFeatureTier {
  id: string;
  requiredCount: number;
  title: string;
  shortDesc: string;
}

export const LAB_FEATURE_TIERS: LabFeatureTier[] = [
  {
    id: 'stoichiometry',
    requiredCount: 2,
    title: 'Stoichiometry Ratio Helper',
    shortDesc: 'Finds closest matching compounds and completes atom ratios in one click.',
  },
  {
    id: 'pressure',
    requiredCount: 4,
    title: 'Pressure Chamber (0.5–10 atm)',
    shortDesc: 'Regulates vessel pressure and models gas compression / boiling shifts.',
  },
  {
    id: 'spectroscope',
    requiredCount: 6,
    title: 'Emission Spectroscope',
    shortDesc: 'Plots visible 400–700 nm flame-test spectral lines for flask elements.',
  },
  {
    id: 'energy-profile',
    requiredCount: 8,
    title: 'Reaction Energy Profile',
    shortDesc: 'Live activation energy diagram with catalyst barrier comparison.',
  },
  {
    id: 'batch-synth',
    requiredCount: 10,
    title: 'Batch Multiplier & Auto-Activate',
    shortDesc: 'Scales molar yield (1×–5×) and auto-tunes burner, catalyst, and spark.',
  },
];

// Authentic visible emission wavelengths (nm) for interactive spectroscope
const SPECTRAL_LINES: Record<string, Array<{ nm: number; intensity: number }>> = {
  H: [
    { nm: 410, intensity: 0.55 },
    { nm: 434, intensity: 0.72 },
    { nm: 486, intensity: 0.88 },
    { nm: 656, intensity: 1.0 },
  ],
  He: [
    { nm: 447, intensity: 0.75 },
    { nm: 502, intensity: 0.55 },
    { nm: 588, intensity: 1.0 },
    { nm: 668, intensity: 0.82 },
  ],
  Li: [
    { nm: 460, intensity: 0.45 },
    { nm: 610, intensity: 0.65 },
    { nm: 671, intensity: 1.0 },
  ],
  Na: [
    { nm: 589, intensity: 1.0 },
    { nm: 590, intensity: 0.96 },
    { nm: 498, intensity: 0.3 },
  ],
  K: [
    { nm: 405, intensity: 0.95 },
    { nm: 580, intensity: 0.4 },
    { nm: 691, intensity: 0.65 },
  ],
  Ca: [
    { nm: 423, intensity: 0.9 },
    { nm: 559, intensity: 0.72 },
    { nm: 616, intensity: 0.95 },
    { nm: 646, intensity: 0.7 },
  ],
  Cu: [
    { nm: 511, intensity: 0.82 },
    { nm: 515, intensity: 0.95 },
    { nm: 522, intensity: 1.0 },
    { nm: 578, intensity: 0.65 },
  ],
  Fe: [
    { nm: 438, intensity: 0.82 },
    { nm: 495, intensity: 0.7 },
    { nm: 527, intensity: 0.9 },
    { nm: 537, intensity: 0.65 },
  ],
  Cs: [
    { nm: 455, intensity: 0.95 },
    { nm: 459, intensity: 0.88 },
    { nm: 621, intensity: 0.65 },
    { nm: 697, intensity: 0.7 },
  ],
  Ba: [
    { nm: 455, intensity: 0.7 },
    { nm: 554, intensity: 1.0 },
    { nm: 614, intensity: 0.75 },
  ],
  Sr: [
    { nm: 461, intensity: 0.85 },
    { nm: 606, intensity: 0.7 },
    { nm: 641, intensity: 0.82 },
    { nm: 687, intensity: 0.95 },
  ],
  Mg: [
    { nm: 470, intensity: 0.45 },
    { nm: 517, intensity: 0.95 },
    { nm: 518, intensity: 1.0 },
    { nm: 553, intensity: 0.6 },
  ],
  O: [
    { nm: 437, intensity: 0.6 },
    { nm: 533, intensity: 0.55 },
    { nm: 616, intensity: 0.8 },
    { nm: 645, intensity: 0.7 },
  ],
  N: [
    { nm: 411, intensity: 0.65 },
    { nm: 500, intensity: 0.78 },
    { nm: 568, intensity: 0.7 },
    { nm: 648, intensity: 0.85 },
  ],
  C: [
    { nm: 427, intensity: 0.75 },
    { nm: 477, intensity: 0.62 },
    { nm: 514, intensity: 0.7 },
    { nm: 658, intensity: 0.8 },
  ],
  Cl: [
    { nm: 479, intensity: 0.8 },
    { nm: 481, intensity: 0.72 },
    { nm: 542, intensity: 0.65 },
  ],
};

function wavelengthToHex(nm: number): string {
  if (nm < 440) return '#8B5CF6';
  if (nm < 490) return '#3B82F6';
  if (nm < 515) return '#06B6D4';
  if (nm < 565) return '#22C55E';
  if (nm < 590) return '#EAB308';
  if (nm < 625) return '#F97316';
  return '#EF4444';
}

function parseEnthalpyKj(label: string): number {
  const cleaned = label.replace('−', '-');
  const match = cleaned.match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

interface LabFeaturesPanelProps {
  discoveredCount: number;
  flaskAtoms: Record<string, number>;
  matchedReaction: ChemicalReaction | null;
  candidateReaction: ChemicalReaction | null;
  burnerTempK: number;
  catalystOn: boolean;
  pressureAtm: number;
  onPressureChange: (p: number) => void;
  batchMultiplier: number;
  onBatchMultiplierChange: (m: number) => void;
  onCompleteStoichiometry: (reaction: ChemicalReaction) => void;
  onAutoActivate: (reaction: ChemicalReaction) => void;
  onClose: () => void;
}

export const LabFeaturesPanel: React.FC<LabFeaturesPanelProps> = ({
  discoveredCount,
  flaskAtoms,
  matchedReaction,
  candidateReaction,
  burnerTempK,
  catalystOn,
  pressureAtm,
  onPressureChange,
  batchMultiplier,
  onBatchMultiplierChange,
  onCompleteStoichiometry,
  onAutoActivate,
  onClose,
}) => {
  const activeSymbols = useMemo(
    () => Object.keys(flaskAtoms).filter((k) => flaskAtoms[k] > 0),
    [flaskAtoms]
  );

  // Suggest closest reaction sharing the most atoms with current flask
  const closestReaction = useMemo(() => {
    if (matchedReaction) return matchedReaction;
    if (candidateReaction) return candidateReaction;
    if (activeSymbols.length === 0) return null;

    let best: { rxn: ChemicalReaction; score: number } | null = null;
    for (const rxn of REACTIONS) {
      const rxnSyms = Object.keys(rxn.reactants);
      const overlap = activeSymbols.filter((s) => rxnSyms.includes(s)).length;
      if (overlap === 0) continue;
      const penalty = Math.abs(rxnSyms.length - activeSymbols.length) * 0.35;
      const score = overlap - penalty;
      if (!best || score > best.score) best = { rxn, score };
    }
    return best?.rxn || null;
  }, [activeSymbols, matchedReaction, candidateReaction]);

  // Spectral lines for active elements
  const visibleLines = useMemo(() => {
    const out: Array<{ symbol: string; nm: number; intensity: number; color: string }> = [];
    for (const sym of activeSymbols) {
      const lines = SPECTRAL_LINES[sym];
      if (lines) {
        for (const l of lines) {
          out.push({ symbol: sym, nm: l.nm, intensity: l.intensity, color: wavelengthToHex(l.nm) });
        }
      } else {
        // Deterministic emission lines for heavier elements without curated tables
        const seed = sym.charCodeAt(0) * 13 + (sym.charCodeAt(1) || 0) * 7;
        const nm1 = 420 + (seed % 110);
        const nm2 = 540 + ((seed * 3) % 130);
        out.push({ symbol: sym, nm: nm1, intensity: 0.72, color: wavelengthToHex(nm1) });
        out.push({ symbol: sym, nm: nm2, intensity: 0.85, color: wavelengthToHex(nm2) });
      }
    }
    return out;
  }, [activeSymbols]);

  const unlockedTotal = LAB_FEATURE_TIERS.filter((t) => discoveredCount >= t.requiredCount).length;
  const maxGoal = 10;
  const progressPct = Math.min(100, (discoveredCount / maxGoal) * 100);

  const energyReaction = matchedReaction || closestReaction;
  const rawDeltaH = energyReaction ? parseEnthalpyKj(energyReaction.enthalpyLabel) : -120;
  const totalYieldKj = Math.round(rawDeltaH * batchMultiplier * 10) / 10;
  const isExo = rawDeltaH <= 0;

  return (
    <section
      className="md-card p-5 sm:p-6 space-y-5 animate-quiz-pop"
      aria-label="Advanced Lab Features"
    >
      {/* Header + 10-Compound Progress Meter */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Advanced Lab Instruments
            </h3>
            <span className="font-mono text-xs font-bold text-[var(--md-primary)] tabular-nums">
              {unlockedTotal}/5 unlocked
            </span>
          </div>
          <p className="text-xs text-[var(--md-on-surface-variant)]">
            Synthesize up to <strong>10 unique compounds</strong> to unlock every professional chemistry instrument.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-[var(--md-surface-container)] text-slate-600 dark:text-slate-300 hover:bg-[var(--md-surface-high)] cursor-pointer"
          aria-label="Close Advanced Lab Features"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 10-Compound Unlock Track */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
          <span className="text-[var(--md-on-surface-variant)]">
            Unlock Progress: <strong className="text-slate-900 dark:text-white">{Math.min(discoveredCount, maxGoal)} / {maxGoal}</strong> compounds
          </span>
          <span className="text-[var(--md-primary)] font-semibold">
            {discoveredCount >= maxGoal ? 'All Tools Unlocked' : `${maxGoal - discoveredCount} more for Max Tier`}
          </span>
        </div>
        <div className="relative h-2.5 rounded-full bg-[var(--md-surface-container)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1E56D9] to-[#0F766E] dark:from-[#6FA2FF] dark:to-[#4FD1C5] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="grid grid-cols-5 gap-1 text-[10px] font-mono text-center text-[var(--md-on-surface-variant)]">
          {LAB_FEATURE_TIERS.map((tier) => {
            const unlocked = discoveredCount >= tier.requiredCount;
            return (
              <span
                key={tier.id}
                className={unlocked ? 'font-bold text-emerald-700 dark:text-emerald-400' : ''}
              >
                {unlocked ? '●' : '○'} {tier.requiredCount}
              </span>
            );
          })}
        </div>
      </div>

      {/* 5 Feature Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* TIER 1 (2 Compounds): Stoichiometry Ratio Helper */}
        {(() => {
          const unlocked = discoveredCount >= 2;
          return (
            <div
              className={`rounded-[22px] border p-4 space-y-3 ${
                unlocked
                  ? 'bg-[var(--md-surface-low)] border-[var(--md-outline-variant)]'
                  : 'bg-[var(--md-surface-container)]/60 border-[var(--md-outline-variant)] opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Scale className={`w-4 h-4 ${unlocked ? 'text-[var(--md-primary)]' : 'text-slate-400'}`} />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Stoichiometry Helper</h4>
                </div>
                <span className="font-mono text-[11px] font-semibold inline-flex items-center gap-1 text-[var(--md-on-surface-variant)]">
                  {unlocked ? <LockOpen className="w-3.5 h-3.5 text-emerald-600" /> : <Lock className="w-3.5 h-3.5" />}
                  {unlocked ? 'Active' : '2 cmpd'}
                </span>
              </div>

              {unlocked ? (
                closestReaction ? (
                  <div className="space-y-2">
                    <p className="text-xs text-[var(--md-on-surface-variant)]">
                      Closest target:{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {closestReaction.name} ({closestReaction.formula})
                      </strong>
                    </p>
                    <p className="font-mono text-xs text-slate-700 dark:text-slate-300">
                      Ideal ratio:{' '}
                      {Object.entries(closestReaction.reactants)
                        .map(([s, c]) => `${c} ${s}`)
                        .join(' + ')}
                    </p>
                    {!matchedReaction && (
                      <button
                        type="button"
                        onClick={() => onCompleteStoichiometry(closestReaction)}
                        className="md-spring rounded-full px-3.5 py-1.5 text-xs font-semibold bg-[var(--md-primary)] text-white dark:text-[#0A1938] cursor-pointer"
                      >
                        Balance Atoms
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--md-on-surface-variant)]">
                    Add any element to the flask to analyze closest stoichiometric recipes.
                  </p>
                )
              ) : (
                <p className="text-xs text-[var(--md-on-surface-variant)]">
                  Discover {2 - discoveredCount} more compound{2 - discoveredCount === 1 ? '' : 's'} to unlock automatic ratio balancing.
                </p>
              )}
            </div>
          );
        })()}

        {/* TIER 2 (4 Compounds): Pressure Chamber */}
        {(() => {
          const unlocked = discoveredCount >= 4;
          const boilingShiftK = Math.round((pressureAtm - 1) * 32);
          return (
            <div
              className={`rounded-[22px] border p-4 space-y-3 ${
                unlocked
                  ? 'bg-[var(--md-surface-low)] border-[var(--md-outline-variant)]'
                  : 'bg-[var(--md-surface-container)]/60 border-[var(--md-outline-variant)] opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gauge className={`w-4 h-4 ${unlocked ? 'text-[var(--md-primary)]' : 'text-slate-400'}`} />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Pressure Chamber</h4>
                </div>
                <span className="font-mono text-[11px] font-semibold inline-flex items-center gap-1 text-[var(--md-on-surface-variant)]">
                  {unlocked ? <LockOpen className="w-3.5 h-3.5 text-emerald-600" /> : <Lock className="w-3.5 h-3.5" />}
                  {unlocked ? 'Active' : '4 cmpd'}
                </span>
              </div>

              {unlocked ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span>Vessel Pressure</span>
                    <strong className="text-slate-900 dark:text-white">{pressureAtm.toFixed(1)} atm</strong>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={pressureAtm}
                    onChange={(e) => onPressureChange(Number(e.target.value))}
                    className="w-full md3-slider bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-600"
                    aria-label="Chamber pressure in atmospheres"
                  />
                  <p className="text-[11px] font-mono tabular-nums text-[var(--md-on-surface-variant)]">
                    Effective boiling shift: {boilingShiftK >= 0 ? `+${boilingShiftK}` : boilingShiftK} K · Gas density {(pressureAtm * (298 / Math.max(burnerTempK, 298))).toFixed(2)}×
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[var(--md-on-surface-variant)]">
                  Discover {4 - discoveredCount} more compound{4 - discoveredCount === 1 ? '' : 's'} to unlock 0.5–10 atm vessel pressure control.
                </p>
              )}
            </div>
          );
        })()}

        {/* TIER 3 (6 Compounds): Emission Spectroscope */}
        {(() => {
          const unlocked = discoveredCount >= 6;
          return (
            <div
              className={`rounded-[22px] border p-4 space-y-3 ${
                unlocked
                  ? 'bg-[var(--md-surface-low)] border-[var(--md-outline-variant)]'
                  : 'bg-[var(--md-surface-container)]/60 border-[var(--md-outline-variant)] opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className={`w-4 h-4 ${unlocked ? 'text-[var(--md-primary)]' : 'text-slate-400'}`} />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Emission Spectroscope</h4>
                </div>
                <span className="font-mono text-[11px] font-semibold inline-flex items-center gap-1 text-[var(--md-on-surface-variant)]">
                  {unlocked ? <LockOpen className="w-3.5 h-3.5 text-emerald-600" /> : <Lock className="w-3.5 h-3.5" />}
                  {unlocked ? 'Active' : '6 cmpd'}
                </span>
              </div>

              {unlocked ? (
                <div className="space-y-2">
                  <div className="rounded-xl bg-[#070B12] p-2 border border-slate-800">
                    <svg viewBox="0 0 300 44" className="w-full h-11 block" role="img" aria-label="Atomic visible emission spectrum from 400 to 700 nanometers">
                      <line x1="0" y1="36" x2="300" y2="36" stroke="#334155" strokeWidth="1" />
                      {visibleLines.map((line, i) => {
                        const x = Math.max(2, Math.min(298, ((line.nm - 400) / 300) * 300));
                        return (
                          <line
                            key={`${line.symbol}-${line.nm}-${i}`}
                            x1={x}
                            y1={35 - line.intensity * 30}
                            x2={x}
                            y2={35}
                            stroke={line.color}
                            strokeWidth="2.4"
                            strokeOpacity="0.92"
                          />
                        );
                      })}
                      <text x="2" y="43" fill="#94A3B8" fontSize="7" fontFamily="IBM Plex Mono, monospace">400nm</text>
                      <text x="140" y="43" fill="#94A3B8" fontSize="7" fontFamily="IBM Plex Mono, monospace">550nm</text>
                      <text x="271" y="43" fill="#94A3B8" fontSize="7" fontFamily="IBM Plex Mono, monospace">700nm</text>
                    </svg>
                  </div>
                  <p className="text-[11px] font-mono text-[var(--md-on-surface-variant)] truncate">
                    {activeSymbols.length > 0
                      ? `Lines for: ${activeSymbols.join(', ')} (${visibleLines.length} peaks)`
                      : 'Add elements to reveal emission signatures.'}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[var(--md-on-surface-variant)]">
                  Discover {6 - discoveredCount} more compound{6 - discoveredCount === 1 ? '' : 's'} to unlock live visible spectral line analysis.
                </p>
              )}
            </div>
          );
        })()}

        {/* TIER 4 (8 Compounds): Reaction Energy Profile */}
        {(() => {
          const unlocked = discoveredCount >= 8;
          const startY = isExo ? 42 : 58;
          const endY = isExo ? 64 : 26;
          const peakUncatY = 10;
          const peakCatY = 26;
          return (
            <div
              className={`rounded-[22px] border p-4 space-y-3 md:col-span-1 xl:col-span-2 ${
                unlocked
                  ? 'bg-[var(--md-surface-low)] border-[var(--md-outline-variant)]'
                  : 'bg-[var(--md-surface-container)]/60 border-[var(--md-outline-variant)] opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className={`w-4 h-4 ${unlocked ? 'text-[var(--md-primary)]' : 'text-slate-400'}`} />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Reaction Energy Profile (ΔH & Activation Ea)
                  </h4>
                </div>
                <span className="font-mono text-[11px] font-semibold inline-flex items-center gap-1 text-[var(--md-on-surface-variant)]">
                  {unlocked ? <LockOpen className="w-3.5 h-3.5 text-emerald-600" /> : <Lock className="w-3.5 h-3.5" />}
                  {unlocked ? 'Active' : '8 cmpd'}
                </span>
              </div>

              {unlocked ? (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-8 rounded-xl bg-white dark:bg-[#0D1320] border border-[var(--md-outline-variant)] p-2">
                    <svg viewBox="0 0 280 78" className="w-full h-20 block" role="img" aria-label="Reaction coordinate energy profile diagram">
                      {/* Reactants / Products baseline */}
                      <path
                        d={`M 12 ${startY} C 75 ${startY}, 95 ${peakUncatY}, 135 ${peakUncatY} C 175 ${peakUncatY}, 195 ${endY}, 268 ${endY}`}
                        fill="none"
                        stroke={catalystOn ? '#94A3B8' : '#1E56D9'}
                        strokeWidth="2.5"
                      />
                      {catalystOn && (
                        <path
                          d={`M 12 ${startY} C 75 ${startY}, 95 ${peakCatY}, 135 ${peakCatY} C 175 ${peakCatY}, 195 ${endY}, 268 ${endY}`}
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="2.5"
                          strokeDasharray="5 3"
                        />
                      )}
                      <text x="12" y={startY - 6} fontSize="8" fill="currentColor" className="text-slate-500">Reactants</text>
                      <text x="228" y={endY - 6} fontSize="8" fill="currentColor" className="text-slate-500">Products</text>
                      <text x="115" y={peakUncatY + 9} fontSize="7" fill="currentColor" className="text-slate-500">Ea</text>
                    </svg>
                  </div>
                  <div className="sm:col-span-4 space-y-1 text-xs font-mono tabular-nums">
                    <p className="font-sans font-semibold text-slate-900 dark:text-white">
                      {energyReaction ? energyReaction.formula : 'Preview'}
                    </p>
                    <p className={isExo ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                      {isExo ? 'Exothermic' : 'Endothermic'}
                    </p>
                    <p className="text-[var(--md-on-surface-variant)]">
                      {energyReaction ? energyReaction.enthalpyLabel : 'ΔH = −120 kJ/mol'}
                    </p>
                    <p className="text-[11px] font-sans text-[var(--md-on-surface-variant)]">
                      {catalystOn ? 'Dashed green curve shows lowered catalyst barrier.' : 'Toggle Catalyst to lower Ea barrier.'}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[var(--md-on-surface-variant)]">
                  Discover {8 - discoveredCount} more compound{8 - discoveredCount === 1 ? '' : 's'} to unlock live enthalpy and activation barrier diagrams.
                </p>
              )}
            </div>
          );
        })()}

        {/* TIER 5 (10 Compounds - Max Tier): Batch Multiplier & Auto-Activate */}
        {(() => {
          const unlocked = discoveredCount >= 10;
          return (
            <div
              className={`rounded-[22px] border p-4 space-y-3 ${
                unlocked
                  ? 'bg-[var(--md-primary-container)]/40 border-[var(--md-primary)]/40'
                  : 'bg-[var(--md-surface-container)]/60 border-[var(--md-outline-variant)] opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className={`w-4 h-4 ${unlocked ? 'text-[var(--md-primary)]' : 'text-slate-400'}`} />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Batch & Auto-Activate</h4>
                </div>
                <span className="font-mono text-[11px] font-semibold inline-flex items-center gap-1 text-[var(--md-on-surface-variant)]">
                  {unlocked ? <LockOpen className="w-3.5 h-3.5 text-emerald-600" /> : <Lock className="w-3.5 h-3.5" />}
                  {unlocked ? 'Max Tier' : '10 cmpd'}
                </span>
              </div>

              {unlocked ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--md-surface-lowest)] border border-[var(--md-outline-variant)]">
                    {[1, 2, 3, 4, 5].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onBatchMultiplierChange(m)}
                        className={`flex-1 py-1 rounded-full font-mono text-xs font-bold transition-colors cursor-pointer ${
                          batchMultiplier === m
                            ? 'bg-[var(--md-primary)] text-white dark:text-[#0A1938]'
                            : 'text-[var(--md-on-surface-variant)] hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {m}×
                      </button>
                    ))}
                  </div>
                  <p className="font-mono tabular-nums text-[11px] text-[var(--md-on-surface-variant)]">
                    Scaled yield: <strong className="text-slate-900 dark:text-white">{batchMultiplier} mol</strong> ({totalYieldKj} kJ)
                  </p>
                  {candidateReaction && !matchedReaction && (
                    <button
                      type="button"
                      onClick={() => onAutoActivate(candidateReaction)}
                      className="md-spring w-full inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold bg-[var(--md-primary)] text-white dark:text-[#0A1938] cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Auto-Activate {candidateReaction.formula}</span>
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--md-on-surface-variant)]">
                  Discover {10 - discoveredCount} more compound{10 - discoveredCount === 1 ? '' : 's'} to unlock the highest lab tier: 1×–5× scaling & auto-activation!
                </p>
              )}
            </div>
          );
        })()}
      </div>
    </section>
  );
};
