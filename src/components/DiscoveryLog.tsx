import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, FlaskConical, Lock, Search } from 'lucide-react';
import {
  ChemicalReaction,
  REACTIONS,
  REACTION_CATEGORIES,
  ReactionCategory,
} from '../data/reactionsData';

interface DiscoveryLogProps {
  discoveredIds: string[];
  onLoadReactionInLab: (reaction: ChemicalReaction) => void;
}

export const DiscoveryLog: React.FC<DiscoveryLogProps> = ({
  discoveredIds,
  onLoadReactionInLab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ReactionCategory | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'discovered' | 'locked'>('all');
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});

  const discoveredSet = useMemo(() => new Set(discoveredIds), [discoveredIds]);
  const totalCount = REACTIONS.length;
  const discoveredCount = discoveredIds.filter((id) =>
    REACTIONS.some((r) => r.id === id)
  ).length;
  const pct = totalCount > 0 ? Math.round((discoveredCount / totalCount) * 100) : 0;

  const filteredReactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return REACTIONS.filter((rxn) => {
      const isDiscovered = discoveredSet.has(rxn.id);
      if (statusFilter === 'discovered' && !isDiscovered) return false;
      if (statusFilter === 'locked' && isDiscovered) return false;
      if (categoryFilter !== 'All' && rxn.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        rxn.name.toLowerCase().includes(q) ||
        rxn.formula.toLowerCase().includes(q) ||
        rxn.category.toLowerCase().includes(q) ||
        rxn.equation.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, categoryFilter, statusFilter, discoveredSet]);

  return (
    <div className="space-y-6">
      {/* Progress & Filter Header Card */}
      <section className="rounded-[24px] bg-white dark:bg-[#131A26] border border-[#DCE3EE] dark:border-[#263247] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Compound Discovery Log
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Synthesize real molecules and reactions in the Virtual Chemistry Lab to unlock their full scientific entries.
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <p className="font-mono tabular-nums text-2xl font-extrabold text-[#1D4ED8] dark:text-sky-400">
              {discoveredCount} / {totalCount}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {pct}% catalog discovered
            </p>
          </div>
        </div>

        {/* Linear Progress Track */}
        <div className="w-full h-2.5 rounded-full bg-[#EDF1F8] dark:bg-[#1A2333] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#1D4ED8] dark:bg-sky-400 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between pt-2 border-t border-[#DCE3EE] dark:border-[#263247]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search compounds by formula, name, or category..."
              className="w-full rounded-full bg-[#F6F8FC] dark:bg-[#0D131F] border border-[#DCE3EE] dark:border-[#263247] pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-full bg-[#EDF1F8] dark:bg-[#1A2333] self-start">
            {(
              [
                { id: 'all', label: `All (${totalCount})` },
                { id: 'discovered', label: `Discovered (${discoveredCount})` },
                { id: 'locked', label: `Undiscovered (${totalCount - discoveredCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-[#0D131F] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              categoryFilter === 'All'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-[#EDF1F8] dark:bg-[#1A2333] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All Categories
          </button>
          {REACTION_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(categoryFilter === cat ? 'All' : cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#1D4ED8] text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'bg-[#EDF1F8] dark:bg-[#1A2333] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Compound Grid */}
      {filteredReactions.length === 0 ? (
        <div className="rounded-[24px] bg-white dark:bg-[#131A26] border border-[#DCE3EE] dark:border-[#263247] p-10 text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No compounds match your filter criteria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredReactions.map((rxn, index) => {
            const isDiscovered = discoveredSet.has(rxn.id);
            const hintVisible = Boolean(revealedHints[rxn.id]);
            const entryNumber = String(REACTIONS.findIndex((r) => r.id === rxn.id) + 1).padStart(2, '0');

            return (
              <article
                key={rxn.id}
                className={`rounded-[24px] border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isDiscovered
                    ? 'bg-white dark:bg-[#131A26] border-[#DCE3EE] dark:border-[#263247]'
                    : 'bg-[#F1F5F9]/80 dark:bg-[#101723] border-[#DCE3EE]/80 dark:border-[#1E293B]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      #{entryNumber} · {rxn.category}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium">
                      {isDiscovered ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-700 dark:text-emerald-400">Discovered</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Locked</span>
                        </>
                      )}
                    </span>
                  </div>

                  {isDiscovered ? (
                    <>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {rxn.name}
                        </h3>
                        <span className="font-mono text-sm font-bold text-[#1D4ED8] dark:text-sky-400 shrink-0">
                          {rxn.formula}
                        </span>
                      </div>

                      <p className="font-mono text-xs text-slate-700 dark:text-slate-300 bg-[#F6F8FC] dark:bg-[#0D131F] rounded-xl px-3 py-2">
                        {rxn.equation}
                      </p>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {rxn.explanation}
                      </p>

                      <p className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                        State: {rxn.productState} · pH: {rxn.ph !== null ? rxn.ph.toFixed(1) : 'N/A'} · {rxn.enthalpyLabel}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">
                          {hintVisible ? rxn.name : `Undiscovered Compound #${entryNumber}`}
                        </h3>
                        <span className="font-mono text-sm font-bold text-slate-400 dark:text-slate-500">
                          {hintVisible ? rxn.formula : '???'}
                        </span>
                      </div>

                      {hintVisible ? (
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          <strong className="text-slate-800 dark:text-slate-200">Lab Hint:</strong> {rxn.hint}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Synthesize this {rxn.category.toLowerCase()} compound in the lab or reveal a clue below.
                        </p>
                      )}
                    </>
                  )}
                </div>

                {/* Footer Action */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#DCE3EE]/80 dark:border-[#263247]/80">
                  {isDiscovered ? (
                    <button
                      type="button"
                      onClick={() => onLoadReactionInLab(rxn)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>Run again in Lab</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedHints((prev) => ({
                            ...prev,
                            [rxn.id]: !prev[rxn.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-[#1D4ED8] dark:hover:text-sky-400 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{hintVisible ? 'Hide Hint' : 'Reveal Hint'}</span>
                      </button>

                      {hintVisible && (
                        <button
                          type="button"
                          onClick={() => onLoadReactionInLab(rxn)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-sky-400 hover:underline cursor-pointer"
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          <span>Load Atoms</span>
                        </button>
                      )}
                    </>
                  )}
                  <span className="sr-only">Entry {index + 1}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
