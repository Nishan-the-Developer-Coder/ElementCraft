import React, { useMemo, useState } from 'react';
import { FlaskConical, RotateCcw, Search, Star, Thermometer, X } from 'lucide-react';
import {
  CATEGORY_LIST,
  CATEGORY_META,
  ELEMENTS,
  ElementCategory,
  ElementData,
  MatterState,
  getCategoryStyles,
  getStateAtTemperature,
  kelvinToCelsius,
} from '../data/elementsData';

interface PeriodicTableProps {
  temperatureK: number;
  onTemperatureChange: (k: number) => void;
  favoriteElements: number[];
  onSelectElement: (element: ElementData) => void;
  onQuickAddToLab: (symbol: string) => void;
}

const TEMP_PRESETS = [
  { label: '0 K', value: 0 },
  { label: '298 K Room', value: 298 },
  { label: '1000 K', value: 1000 },
  { label: '3000 K', value: 3000 },
  { label: '6000 K', value: 6000 },
];

function stateGlyph(state: MatterState): { symbol: string; title: string; className: string } {
  switch (state) {
    case 'Solid':
      return { symbol: '■', title: 'Solid', className: 'text-slate-700 dark:text-slate-200' };
    case 'Liquid':
      return { symbol: '●', title: 'Liquid', className: 'text-sky-600 dark:text-sky-400' };
    case 'Gas':
      return { symbol: '○', title: 'Gas', className: 'text-rose-600 dark:text-rose-400' };
    default:
      return { symbol: '?', title: 'Unknown', className: 'text-slate-400 dark:text-slate-500' };
  }
}

export const PeriodicTable: React.FC<PeriodicTableProps> = ({
  temperatureK,
  onTemperatureChange,
  favoriteElements,
  onSelectElement,
  onQuickAddToLab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ElementCategory | 'all' | 'favorites'>('all');
  const [selectedState, setSelectedState] = useState<MatterState | 'All'>('All');
  const [selectedBlock, setSelectedBlock] = useState<'all' | 's' | 'p' | 'd' | 'f'>('all');
  const [hoveredElement, setHoveredElement] = useState<ElementData | null>(null);

  const phaseCounts = useMemo(() => {
    const counts: Record<MatterState, number> = { Solid: 0, Liquid: 0, Gas: 0, Unknown: 0 };
    for (const el of ELEMENTS) {
      counts[getStateAtTemperature(el, temperatureK)] += 1;
    }
    return counts;
  }, [temperatureK]);

  const matchingSet = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const set = new Set<number>();
    for (const el of ELEMENTS) {
      const stateNow = getStateAtTemperature(el, temperatureK);
      const matchesQuery =
        !q ||
        el.name.toLowerCase().includes(q) ||
        el.symbol.toLowerCase().includes(q) ||
        String(el.number) === q;
      const matchesCat =
        selectedCategory === 'all' ||
        (selectedCategory === 'favorites'
          ? favoriteElements.includes(el.number)
          : el.category === selectedCategory);
      const matchesState = selectedState === 'All' || stateNow === selectedState;
      const matchesBlock = selectedBlock === 'all' || el.block === selectedBlock;

      if (matchesQuery && matchesCat && matchesState && matchesBlock) {
        set.add(el.number);
      }
    }
    return set;
  }, [searchQuery, selectedCategory, selectedState, selectedBlock, favoriteElements, temperatureK]);

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedState !== 'All' ||
    selectedBlock !== 'all';

  const filteredMobileElements = useMemo(
    () => ELEMENTS.filter((el) => matchingSet.has(el.number)),
    [matchingSet]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedState('All');
    setSelectedBlock('all');
  };

  return (
    <div className="space-y-6">
      {/* Control Deck Card (MD3E 24px Rounded Container) */}
      <section className="rounded-[24px] bg-white dark:bg-[#131A26] border border-[#DCE3EE] dark:border-[#263247] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Search Input */}
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 118 elements by name, symbol, or atomic number..."
              className="w-full rounded-full bg-[#F6F8FC] dark:bg-[#0D131F] border border-[#DCE3EE] dark:border-[#263247] pl-11 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-sky-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Interactive Global Temperature Scrubber */}
          <div className="lg:col-span-7 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                <Thermometer className="w-4 h-4 text-[#1D4ED8] dark:text-sky-400" />
                <span>Real-Time Temperature</span>
                <span className="font-mono tabular-nums text-sm font-bold text-[#1D4ED8] dark:text-sky-400 ml-1">
                  {temperatureK} K
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  ({kelvinToCelsius(temperatureK)} °C)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {TEMP_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => onTemperatureChange(preset.value)}
                    className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      temperatureK === preset.value
                        ? 'bg-[#1D4ED8] text-white dark:bg-sky-500 dark:text-slate-950'
                        : 'bg-[#EDF1F8] dark:bg-[#1A2333] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={6000}
              step={5}
              value={temperatureK}
              onChange={(e) => onTemperatureChange(Number(e.target.value))}
              aria-label="Periodic table temperature slider in Kelvin"
              className="w-full md3-slider bg-gradient-to-r from-sky-400 via-amber-400 to-rose-500"
            />

            {/* Clean unboxed phase summary metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>■ Solid: <strong className="text-slate-900 dark:text-slate-100">{phaseCounts.Solid}</strong></span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-700 dark:text-sky-300">● Liquid: <strong>{phaseCounts.Liquid}</strong></span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-700 dark:text-rose-300">○ Gas: <strong>{phaseCounts.Gas}</strong></span>
                <span aria-hidden="true">·</span>
                <span>? Unknown: <strong className="text-slate-700 dark:text-slate-300">{phaseCounts.Unknown}</strong></span>
              </div>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[#1D4ED8] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset filters ({matchingSet.size}/118)</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Filter Controls (Categories, Phase, Block) */}
        <div className="flex flex-col gap-3 pt-3 border-t border-[#DCE3EE] dark:border-[#263247]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-[#EDF1F8] dark:bg-[#1A2333] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All 118
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('favorites')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === 'favorites'
                  ? 'bg-amber-500 text-white'
                  : 'bg-[#EDF1F8] dark:bg-[#1A2333] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Star className="w-3 h-3" />
              <span>Favorites ({favoriteElements.length})</span>
            </button>

            {CATEGORY_LIST.map((cat) => {
              const active = selectedCategory === cat.id;
              const st = getCategoryStyles(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'all' : cat.id)}
                  style={
                    active
                      ? { backgroundColor: st.fg, color: '#FFFFFF', borderColor: st.fg }
                      : { backgroundColor: st.bg, color: st.fg, borderColor: st.border }
                  }
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
                >
                  {cat.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Phase Segmented Control */}
            <div className="flex items-center gap-1 p-1 rounded-full bg-[#EDF1F8] dark:bg-[#1A2333]">
              {(['All', 'Solid', 'Liquid', 'Gas'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedState(st)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    selectedState === st
                      ? 'bg-white dark:bg-[#0D131F] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {st === 'All' ? 'All Phases' : st}
                </button>
              ))}
            </div>

            {/* Block Segmented Control */}
            <div className="flex items-center gap-1 p-1 rounded-full bg-[#EDF1F8] dark:bg-[#1A2333]">
              {(['all', 's', 'p', 'd', 'f'] as const).map((blk) => (
                <button
                  key={blk}
                  type="button"
                  onClick={() => setSelectedBlock(blk)}
                  className={`px-3 py-1 rounded-full text-xs font-mono font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    selectedBlock === blk
                      ? 'bg-white dark:bg-[#0D131F] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {blk === 'all' ? 'All Blocks' : `${blk}-block`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* DESKTOP 18-COLUMN CLASSIC PERIODIC TABLE (Zero horizontal scroll) */}
      <section className="hidden lg:block rounded-[24px] bg-white dark:bg-[#131A26] border border-[#DCE3EE] dark:border-[#263247] p-4 xl:p-6">
        {/* Live Hover Readout Strip inside empty center area (Cols 3-12, Rows 1-3) */}
        <div className="ptable-grid relative">
          {/* Center Live Preview Banner (Grid Area: Row 1..3, Col 3..12) */}
          <div
            style={{ gridColumn: '3 / 13', gridRow: '1 / 4' }}
            className="flex items-center justify-center px-4 py-2 pointer-events-none"
          >
            {hoveredElement ? (
              <div className="w-full max-w-md flex items-center gap-4 rounded-2xl bg-[#F6F8FC] dark:bg-[#0D131F] border border-[#DCE3EE] dark:border-[#263247] px-4 py-3">
                <div
                  className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 border"
                  style={{
                    backgroundColor: getCategoryStyles(hoveredElement.category).bg,
                    color: getCategoryStyles(hoveredElement.category).fg,
                    borderColor: getCategoryStyles(hoveredElement.category).border,
                  }}
                >
                  <span className="font-mono text-[10px] leading-none">{hoveredElement.number}</span>
                  <span className="text-xl font-extrabold leading-tight">{hoveredElement.symbol}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-bold text-base text-slate-900 dark:text-white truncate">
                      {hoveredElement.name}
                    </p>
                    <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400 shrink-0">
                      {hoveredElement.mass} u
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {CATEGORY_META[hoveredElement.category].label} ·{' '}
                    {getStateAtTemperature(hoveredElement, temperatureK)} at {temperatureK} K ·{' '}
                    <span className="font-mono">{hoveredElement.electronConfig}</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-1">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Click any element to inspect Bohr shells & physical constants
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Phase markers at {temperatureK} K: ■ Solid · ● Liquid · ○ Gas · ? Unknown
                </p>
              </div>
            )}
          </div>

          {/* Lanthanide / Actinide Range Reference Cells in Main Grid */}
          <button
            type="button"
            onClick={() => setSelectedCategory(selectedCategory === 'lanthanide' ? 'all' : 'lanthanide')}
            style={{
              gridRow: 6,
              gridColumn: 3,
              backgroundColor: 'var(--cat-lanthanide-bg)',
              color: 'var(--cat-lanthanide-fg)',
              borderColor: 'var(--cat-lanthanide-border)',
            }}
            className="rounded-xl border p-1.5 flex flex-col items-center justify-center text-center cursor-pointer hover:brightness-95 transition-all"
            title="Filter Lanthanides (57–71)"
          >
            <span className="font-mono text-[10px] font-bold">57–71</span>
            <span className="text-[9px] font-semibold leading-tight mt-0.5">La–Lu</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory(selectedCategory === 'actinide' ? 'all' : 'actinide')}
            style={{
              gridRow: 7,
              gridColumn: 3,
              backgroundColor: 'var(--cat-actinide-bg)',
              color: 'var(--cat-actinide-fg)',
              borderColor: 'var(--cat-actinide-border)',
            }}
            className="rounded-xl border p-1.5 flex flex-col items-center justify-center text-center cursor-pointer hover:brightness-95 transition-all"
            title="Filter Actinides (89–103)"
          >
            <span className="font-mono text-[10px] font-bold">89–103</span>
            <span className="text-[9px] font-semibold leading-tight mt-0.5">Ac–Lr</span>
          </button>

          {/* Spacer row 8 visual divider label for f-block */}
          <div
            style={{ gridRow: 8, gridColumn: '1 / 19' }}
            className="h-3"
            aria-hidden="true"
          />

          {/* f-block Row Labels */}
          <div
            style={{ gridRow: 9, gridColumn: '1 / 4' }}
            className="flex items-center justify-end pr-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
          >
            Lanthanides (57–71)
          </div>
          <div
            style={{ gridRow: 10, gridColumn: '1 / 4' }}
            className="flex items-center justify-end pr-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
          >
            Actinides (89–103)
          </div>

          {/* All 118 Elements */}
          {ELEMENTS.map((el) => {
            const st = getCategoryStyles(el.category);
            const stateNow = getStateAtTemperature(el, temperatureK);
            const glyph = stateGlyph(stateNow);
            const isMatch = matchingSet.has(el.number);
            const isFav = favoriteElements.includes(el.number);

            return (
              <button
                key={el.number}
                type="button"
                onClick={() => onSelectElement(el)}
                onMouseEnter={() => setHoveredElement(el)}
                onFocus={() => setHoveredElement(el)}
                style={{
                  gridRow: el.row,
                  gridColumn: el.col,
                  backgroundColor: st.bg,
                  color: st.fg,
                  borderColor: st.border,
                }}
                className={`element-cell relative rounded-xl border p-1 xl:p-1.5 flex flex-col justify-between text-left min-h-[60px] xl:min-h-[68px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] dark:focus-visible:ring-sky-400 ${
                  isMatch ? 'opacity-100' : 'opacity-20 saturate-25'
                }`}
                aria-label={`${el.name}, atomic number ${el.number}, symbol ${el.symbol}, ${stateNow} at ${temperatureK} Kelvin`}
              >
                <div className="flex items-center justify-between w-full leading-none">
                  <span className="font-mono tabular-nums text-[9px] xl:text-[10px] font-semibold opacity-85">
                    {el.number}
                  </span>
                  <span
                    className={`text-[9px] leading-none font-bold ${glyph.className}`}
                    title={`${glyph.title} at ${temperatureK} K`}
                  >
                    {glyph.symbol}
                  </span>
                </div>

                <div className="text-center leading-none my-0.5">
                  <span className="text-sm xl:text-base font-extrabold tracking-tight">
                    {el.symbol}
                  </span>
                </div>

                <div className="w-full text-center leading-none">
                  <span className="block text-[8px] xl:text-[9px] font-medium truncate opacity-90">
                    {el.name}
                  </span>
                </div>

                {isFav && (
                  <Star
                    className="w-2.5 h-2.5 fill-amber-500 text-amber-500 absolute -top-1 -right-1"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* MOBILE / TABLET RESPONSIVE CARD MATRIX (< lg, Zero Horizontal Scroll) */}
      <section className="lg:hidden space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{filteredMobileElements.length}</strong> of 118 elements
          </span>
          <span className="font-mono">Phase at {temperatureK} K</span>
        </div>

        {filteredMobileElements.length === 0 ? (
          <div className="rounded-[24px] bg-white dark:bg-[#131A26] border border-[#DCE3EE] dark:border-[#263247] p-8 text-center">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No elements match your current filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 rounded-full px-4 py-2 text-xs font-semibold bg-[#1D4ED8] text-white cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filteredMobileElements.map((el) => {
              const st = getCategoryStyles(el.category);
              const stateNow = getStateAtTemperature(el, temperatureK);
              const glyph = stateGlyph(stateNow);
              const isFav = favoriteElements.includes(el.number);

              return (
                <div
                  key={el.number}
                  style={{
                    backgroundColor: st.bg,
                    color: st.fg,
                    borderColor: st.border,
                  }}
                  className="rounded-[20px] border p-3.5 flex flex-col justify-between gap-2 transition-transform active:scale-[0.98]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectElement(el)}
                    className="text-left w-full cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="font-bold">{el.number}</span>
                      <span className="flex items-center gap-1">
                        {isFav && <Star className="w-3 h-3 fill-amber-500 text-amber-500" />}
                        <span>{glyph.symbol} {stateNow}</span>
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between">
                      <span className="text-2xl font-extrabold tracking-tight">{el.symbol}</span>
                      <span className="font-mono tabular-nums text-[11px] opacity-80">{el.mass}</span>
                    </div>
                    <p className="text-sm font-bold truncate mt-0.5">{el.name}</p>
                    <p className="text-[11px] opacity-80 truncate">
                      {CATEGORY_META[el.category].shortLabel} · {el.block}-block
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onQuickAddToLab(el.symbol)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 px-3 text-[11px] font-semibold bg-white/75 dark:bg-slate-950/45 hover:bg-white dark:hover:bg-slate-950/70 transition-colors cursor-pointer"
                  >
                    <FlaskConical className="w-3 h-3" />
                    <span>Add to Lab</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
