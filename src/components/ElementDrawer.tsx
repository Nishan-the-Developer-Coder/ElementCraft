import React, { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Star,
  Thermometer,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  ElementData,
  getCategoryStyles,
  getStateAtTemperature,
  kelvinToCelsius,
} from '../data/elementsData';
import { BohrModel } from './BohrModel';

interface ElementDrawerProps {
  element: ElementData | null;
  temperatureK: number;
  onTemperatureChange: (k: number) => void;
  isFavorite: boolean;
  onToggleFavorite: (atomicNumber: number) => void;
  onAddToLab: (symbol: string) => void;
  onSelectElementNumber: (num: number) => void;
  onClose: () => void;
}

export const ElementDrawer: React.FC<ElementDrawerProps> = ({
  element,
  temperatureK,
  onTemperatureChange,
  isFavorite,
  onToggleFavorite,
  onAddToLab,
  onSelectElementNumber,
  onClose,
}) => {
  useEffect(() => {
    if (!element) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && element.number > 1) onSelectElementNumber(element.number - 1);
      if (e.key === 'ArrowRight' && element.number < 118) onSelectElementNumber(element.number + 1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [element, onClose, onSelectElementNumber]);

  if (!element) return null;

  const styles = getCategoryStyles(element.category);
  const currentState = getStateAtTemperature(element, temperatureK);
  const categoryLabel = CATEGORY_META[element.category].label;

  const meltPct = element.melt !== null ? Math.min(100, (element.melt / 6000) * 100) : null;
  const boilPct = element.boil !== null ? Math.min(100, (element.boil / 6000) * 100) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px] transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-labelledby="element-drawer-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl h-full overflow-y-auto bg-white dark:bg-[#131A26] text-slate-900 dark:text-slate-100 border-l border-[#DCE3EE] dark:border-[#263247] shadow-2xl p-6 sm:p-8 flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar with Prev/Next and Close */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={element.number <= 1}
              onClick={() => onSelectElementNumber(element.number - 1)}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              aria-label="Previous element"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
              {element.number} / 118
            </span>
            <button
              type="button"
              disabled={element.number >= 118}
              onClick={() => onSelectElementNumber(element.number + 1)}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              aria-label="Next element"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            aria-label="Close element details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hero Identity Block */}
        <div className="flex items-start gap-5">
          <div
            className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-[24px] flex flex-col items-center justify-center border-2 select-none"
            style={{
              backgroundColor: styles.bg,
              color: styles.fg,
              borderColor: styles.border,
            }}
          >
            <span className="font-mono text-xs font-semibold tabular-nums opacity-85">
              {element.number}
            </span>
            <span className="text-4xl font-extrabold tracking-tight leading-none my-1">
              {element.symbol}
            </span>
            <span className="font-mono text-[11px] tabular-nums opacity-85">
              {element.mass}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {categoryLabel} · {element.block}-block · Period {element.period}
              {element.group !== null ? ` · Group ${element.group}` : ''}
            </p>
            <h2
              id="element-drawer-title"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1"
            >
              {element.name}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
              {element.summary}
            </p>
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onAddToLab(element.symbol)}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <FlaskConical className="w-4 h-4" />
            <span>Add {element.symbol} to Lab Flask</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(element.number)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              isFavorite
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-500 text-amber-500' : ''}`} />
            <span>{isFavorite ? 'Favorited' : 'Favorite'}</span>
          </button>
        </div>

        <hr className="border-[#DCE3EE] dark:border-[#263247]" />

        {/* Interactive Bohr Model Visualizer */}
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Bohr Model & Electron Shells
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {element.electronConfig}
            </span>
          </div>
          <BohrModel element={element} />
        </section>

        <hr className="border-[#DCE3EE] dark:border-[#263247]" />

        {/* Live Temperature & Phase State Controller */}
        <section>
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Thermometer className="w-4 h-4 text-[#1D4ED8] dark:text-sky-400" />
              <span>Phase at Temperature</span>
            </div>
            <div className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">{temperatureK} K</strong>
              <span className="mx-1.5 text-slate-400">/</span>
              <span>{kelvinToCelsius(temperatureK)} °C</span>
              <span className="mx-1.5 text-slate-400">·</span>
              <strong className="text-[#1D4ED8] dark:text-sky-400">{currentState}</strong>
            </div>
          </div>

          <div className="relative pt-2 pb-4">
            <input
              type="range"
              min={0}
              max={6000}
              step={10}
              value={temperatureK}
              onChange={(e) => onTemperatureChange(Number(e.target.value))}
              aria-label="Global temperature in Kelvin"
              className="w-full md3-slider bg-gradient-to-r from-sky-400 via-amber-400 to-rose-500"
            />
            {/* Melting and Boiling Point Markers */}
            {meltPct !== null && (
              <div
                className="absolute top-6 -translate-x-1/2 text-[10px] font-mono text-sky-700 dark:text-sky-300 whitespace-nowrap"
                style={{ left: `${Math.max(8, Math.min(92, meltPct))}%` }}
              >
                ▲ Melt {element.melt} K
              </div>
            )}
            {boilPct !== null && Math.abs((boilPct || 0) - (meltPct || 0)) > 14 && (
              <div
                className="absolute top-6 -translate-x-1/2 text-[10px] font-mono text-rose-700 dark:text-rose-300 whitespace-nowrap"
                style={{ left: `${Math.max(8, Math.min(92, boilPct))}%` }}
              >
                ▲ Boil {element.boil} K
              </div>
            )}
          </div>
        </section>

        <hr className="border-[#DCE3EE] dark:border-[#263247]" />

        {/* Atomic & Physical Properties Matrix */}
        <section>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Atomic & Physical Properties
          </h3>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Standard State (298 K)</dt>
              <dd className="font-semibold text-slate-900 dark:text-white mt-0.5">{element.standardState}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Electronegativity (Pauling)</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                {element.electronegativity !== null ? element.electronegativity.toFixed(2) : 'N/A'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Atomic Radius</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                {element.atomicRadius !== null ? `${element.atomicRadius} pm` : 'Unknown'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">1st Ionization Energy</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                {element.ionizationEnergy !== null ? `${element.ionizationEnergy} kJ/mol` : 'Unknown'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Melting Point</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                {element.melt !== null ? `${element.melt} K (${kelvinToCelsius(element.melt)} °C)` : 'Unknown'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Boiling Point</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                {element.boil !== null ? `${element.boil} K (${kelvinToCelsius(element.boil)} °C)` : 'Unknown'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Oxidation States</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                {element.oxidationStates}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Electron Configuration</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                {element.electronConfig}
              </dd>
            </div>
          </dl>
        </section>

        <hr className="border-[#DCE3EE] dark:border-[#263247]" />

        {/* Real-world uses & Discovery History */}
        <section className="space-y-4 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Real-World Uses</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
              {element.uses}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Discovery Year</p>
              <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                {element.discoveryYear}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Discoverer</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                {element.discoverer}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
