import React, { useEffect } from 'react';
import { Award, CheckCircle2, Unlock, X } from 'lucide-react';

export interface CelebrationPayload {
  id: string;
  kind: 'compound' | 'milestone' | 'unlock';
  title: string;
  subtitle: string;
  badgeText: string;
  accentBg: string;
  accentFg: string;
  accentBorder: string;
  detailLine: string;
  unlockedFeature?: string;
}

interface DiscoveryCelebrationProps {
  celebration: CelebrationPayload | null;
  onDismiss: () => void;
  onAction?: () => void;
  actionLabel?: string;
}

const CONFETTI_PIECES = Array.from({ length: 20 }).map((_, i) => {
  const angle = (i / 20) * Math.PI * 2;
  const dist = 90 + (i % 3) * 45;
  const tx = Math.round(Math.cos(angle) * dist);
  const ty = Math.round(Math.sin(angle) * dist - 20);
  const rot = (i % 2 === 0 ? 1 : -1) * (120 + (i % 4) * 75);
  const colors = [
    '#1E56D9',
    '#10B981',
    '#F59E0B',
    '#EC4899',
    '#8B5CF6',
    '#06B6D4',
  ];
  return {
    id: i,
    tx: `${tx}px`,
    ty: `${ty}px`,
    rot: `${rot}deg`,
    color: colors[i % colors.length],
    shape: i % 3 === 0 ? 'rounded-full w-2.5 h-2.5' : 'rounded-sm w-3 h-1.5',
    delay: `${(i % 4) * 35}ms`,
  };
});

export const DiscoveryCelebration: React.FC<DiscoveryCelebrationProps> = ({
  celebration,
  onDismiss,
  onAction,
  actionLabel = 'Open Log',
}) => {
  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(onDismiss, celebration.unlockedFeature ? 6500 : 5000);
    return () => window.clearTimeout(timer);
  }, [celebration, onDismiss]);

  if (!celebration) return null;

  return (
    <div
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {/* Pure CSS Confetti Burst */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
        {CONFETTI_PIECES.map((piece) => (
          <span
            key={`${celebration.id}-${piece.id}`}
            className={`absolute block animate-confetti-piece ${piece.shape}`}
            style={{
              backgroundColor: piece.color,
              animationDelay: piece.delay,
              ['--tx' as string]: piece.tx,
              ['--ty' as string]: piece.ty,
              ['--rot' as string]: piece.rot,
            }}
          />
        ))}
      </div>

      {/* MD3 Expressive Celebration Card */}
      <div
        key={celebration.id}
        className="pointer-events-auto animate-celebration-enter rounded-[28px] bg-white dark:bg-[#141C2C] border border-[#DCE3F0] dark:border-[#2C3A56] shadow-2xl p-4 sm:p-5 flex items-start gap-4"
      >
        {/* Formula / Symbol Expressive Emblem */}
        <div
          className="w-16 h-16 shrink-0 rounded-[20px] border-2 flex items-center justify-center text-center font-mono font-extrabold text-sm leading-tight px-1"
          style={{
            backgroundColor: celebration.accentBg,
            color: celebration.accentFg,
            borderColor: celebration.accentBorder,
          }}
        >
          {celebration.badgeText}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {celebration.kind === 'unlock' ? (
              <Unlock className="w-3.5 h-3.5 shrink-0" />
            ) : celebration.kind === 'milestone' ? (
              <Award className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{celebration.subtitle}</span>
          </div>

          <h3 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-snug">
            {celebration.title}
          </h3>

          <p className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
            {celebration.detailLine}
          </p>

          {celebration.unlockedFeature && (
            <p className="pt-1 text-xs font-semibold text-[#1E56D9] dark:text-[#8BB5FF] flex items-center gap-1.5">
              <Unlock className="w-3.5 h-3.5 shrink-0" />
              <span>Unlocked Lab Tool: {celebration.unlockedFeature}</span>
            </p>
          )}

          {onAction && (
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onAction();
                  onDismiss();
                }}
                className="rounded-full px-4 py-1.5 text-xs font-semibold bg-[#1E56D9] hover:bg-[#1744B2] dark:bg-[#6FA2FF] dark:hover:bg-[#8BB5FF] text-white dark:text-[#0A1938] transition-colors cursor-pointer"
              >
                {actionLabel}
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white transition-colors shrink-0 cursor-pointer"
          aria-label="Close celebration notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
