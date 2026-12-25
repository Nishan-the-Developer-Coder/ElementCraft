import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  HelpCircle,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  CATEGORY_META,
  ELEMENTS,
  ElementData,
  getCategoryStyles,
} from '../data/elementsData';
import { REACTIONS } from '../data/reactionsData';
import { QuizStats } from '../services/firebaseSync';

type QuizTrack = 'mixed' | 'symbols' | 'categories' | 'reactions';
type QuizDifficulty = 'beginner' | 'standard' | 'expert';

interface QuizQuestion {
  id: string;
  trackLabel: string;
  prompt: string;
  accentBadge?: {
    text: string;
    subtext?: string;
    bg: string;
    fg: string;
    border: string;
  };
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface QuizModeProps {
  quizStats: QuizStats;
  onRecordQuizResult: (payload: {
    score: number;
    bestStreak: number;
    answeredCount: number;
    correctCount: number;
  }) => void;
}

const TOTAL_QUESTIONS = 10;

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getElementPool(difficulty: QuizDifficulty): ElementData[] {
  if (difficulty === 'beginner') return ELEMENTS.filter((e) => e.number <= 30);
  if (difficulty === 'standard') return ELEMENTS.filter((e) => e.number <= 78);
  return ELEMENTS;
}

function generateQuestion(
  track: QuizTrack,
  difficulty: QuizDifficulty,
  index: number
): QuizQuestion {
  const pool = getElementPool(difficulty);
  const chosenTrack: Exclude<QuizTrack, 'mixed'> =
    track === 'mixed'
      ? (['symbols', 'categories', 'reactions'] as const)[index % 3]
      : track;

  if (chosenTrack === 'symbols') {
    const target = pickRandom(pool);
    const askForName = Math.random() > 0.45;
    const distractors = shuffle(pool.filter((e) => e.number !== target.number)).slice(0, 3);
    const st = getCategoryStyles(target.category);

    if (askForName) {
      const options = shuffle([target.name, ...distractors.map((d) => d.name)]);
      return {
        id: `sym-${index}-${target.number}`,
        trackLabel: 'Symbols & Names',
        prompt: `Which element has the chemical symbol ${target.symbol}?`,
        accentBadge: {
          text: target.symbol,
          subtext: `#${target.number}`,
          bg: st.bg,
          fg: st.fg,
          border: st.border,
        },
        options,
        correctIndex: options.indexOf(target.name),
        explanation: `${target.name} (${target.symbol}) is element #${target.number} with atomic mass ${target.mass} u. ${target.summary}`,
      };
    }

    const options = shuffle([target.symbol, ...distractors.map((d) => d.symbol)]);
    return {
      id: `nam-${index}-${target.number}`,
      trackLabel: 'Symbols & Names',
      prompt: `What is the chemical symbol for ${target.name} (#${target.number})?`,
      options,
      correctIndex: options.indexOf(target.symbol),
      explanation: `${target.name} uses the symbol ${target.symbol} and belongs to the ${CATEGORY_META[target.category].label}.`,
    };
  }

  if (chosenTrack === 'categories') {
    const target = pickRandom(pool);
    const st = getCategoryStyles(target.category);
    const askBlock = Math.random() > 0.6;

    if (askBlock) {
      const blocks = ['s-block', 'p-block', 'd-block', 'f-block'];
      const correct = `${target.block}-block`;
      return {
        id: `blk-${index}-${target.number}`,
        trackLabel: 'Periodic Classification',
        prompt: `Which orbital block does ${target.name} (${target.symbol}) belong to?`,
        accentBadge: {
          text: target.symbol,
          subtext: `#${target.number}`,
          bg: st.bg,
          fg: st.fg,
          border: st.border,
        },
        options: blocks,
        correctIndex: blocks.indexOf(correct),
        explanation: `${target.name} sits in Period ${target.period} and the ${correct}, with electron configuration ${target.electronConfig}.`,
      };
    }

    const allCats = Object.values(CATEGORY_META);
    const distractors = shuffle(allCats.filter((c) => c.id !== target.category)).slice(0, 3);
    const options = shuffle([
      CATEGORY_META[target.category].label,
      ...distractors.map((d) => d.label),
    ]);
    return {
      id: `cat-${index}-${target.number}`,
      trackLabel: 'Periodic Classification',
      prompt: `Which element family classifies ${target.name} (${target.symbol}, #${target.number})?`,
      accentBadge: {
        text: target.symbol,
        subtext: `#${target.number}`,
        bg: st.bg,
        fg: st.fg,
        border: st.border,
      },
      options,
      correctIndex: options.indexOf(CATEGORY_META[target.category].label),
      explanation: `${target.name} is classified under ${CATEGORY_META[target.category].label} and is a ${target.standardState.toLowerCase()} at room temperature (298 K).`,
    };
  }

  // Reactions & Compounds Track
  const rxnPool =
    difficulty === 'beginner'
      ? REACTIONS.slice(0, 26)
      : difficulty === 'standard'
        ? REACTIONS.slice(0, 56)
        : REACTIONS;
  const target = pickRandom(rxnPool);
  const distractors = shuffle(rxnPool.filter((r) => r.id !== target.id)).slice(0, 3);
  const askName = Math.random() > 0.45;

  if (askName) {
    const options = shuffle([target.name, ...distractors.map((r) => r.name)]);
    return {
      id: `rxn-n-${index}-${target.id}`,
      trackLabel: 'Virtual Lab Reactions',
      prompt: `Which compound or reaction matches the formula ${target.formula}?`,
      accentBadge: {
        text: target.formula.length > 8 ? target.formula.split(' ')[0] : target.formula,
        subtext: target.category,
        bg: 'var(--md-primary-container)',
        fg: 'var(--md-on-primary-container)',
        border: 'var(--md-outline)',
      },
      options,
      correctIndex: options.indexOf(target.name),
      explanation: `${target.equation} — ${target.explanation}`,
    };
  }

  const options = shuffle([target.formula, ...distractors.map((r) => r.formula)]);
  return {
    id: `rxn-f-${index}-${target.id}`,
    trackLabel: 'Virtual Lab Reactions',
    prompt: `Which product formula results from: ${target.name}?`,
    options,
    correctIndex: options.indexOf(target.formula),
    explanation: `${target.equation} (${target.enthalpyLabel}). ${target.explanation}`,
  };
}

export const QuizMode: React.FC<QuizModeProps> = ({ quizStats, onRecordQuizResult }) => {
  const [track, setTrack] = useState<QuizTrack>('mixed');
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('standard');
  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [sessionBestStreak, setSessionBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const currentQuestion = questions[qIndex] || null;
  const accuracyAllTime = useMemo(() => {
    if (quizStats.totalAnswered === 0) return 0;
    return Math.round((quizStats.totalCorrect / quizStats.totalAnswered) * 100);
  }, [quizStats]);

  const startQuiz = useCallback(() => {
    const generated = Array.from({ length: TOTAL_QUESTIONS }, (_, i) =>
      generateQuestion(track, difficulty, i)
    );
    setQuestions(generated);
    setQIndex(0);
    setSelectedOption(null);
    setScore(0);
    setStreak(0);
    setSessionBestStreak(0);
    setCorrectCount(0);
    setPhase('active');
  }, [track, difficulty]);

  const handleSelectOption = useCallback(
    (idx: number) => {
      if (selectedOption !== null || !currentQuestion) return;
      setSelectedOption(idx);
      const isRight = idx === currentQuestion.correctIndex;
      if (isRight) {
        const nextStreak = streak + 1;
        const points = difficulty === 'expert' ? 150 : difficulty === 'standard' ? 100 : 75;
        const streakBonus = Math.min(nextStreak - 1, 5) * 15;
        setScore((s) => s + points + streakBonus);
        setStreak(nextStreak);
        setSessionBestStreak((b) => Math.max(b, nextStreak));
        setCorrectCount((c) => c + 1);
      } else {
        setStreak(0);
      }
    },
    [selectedOption, currentQuestion, streak, difficulty]
  );

  const handleNext = useCallback(() => {
    if (qIndex + 1 >= TOTAL_QUESTIONS) {
      setPhase('summary');
      onRecordQuizResult({
        score,
        bestStreak: sessionBestStreak,
        answeredCount: TOTAL_QUESTIONS,
        correctCount,
      });
    } else {
      setQIndex((i) => i + 1);
      setSelectedOption(null);
    }
  }, [qIndex, onRecordQuizResult, score, sessionBestStreak, correctCount]);

  // Keyboard support (1-4 to pick, Enter for next)
  useEffect(() => {
    if (phase !== 'active') return;
    const onKey = (e: KeyboardEvent) => {
      if (selectedOption === null && ['1', '2', '3', '4'].includes(e.key)) {
        handleSelectOption(Number(e.key) - 1);
      } else if (selectedOption !== null && e.key === 'Enter') {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, selectedOption, handleSelectOption, handleNext]);

  // --- SETUP SCREEN ---
  if (phase === 'setup') {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <section className="md-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Chemistry Mastery Quiz
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Test your recall across all 118 periodic elements, electron blocks, and virtual chemistry lab equations. Earn streak bonuses and sync your best score across devices.
              </p>
            </div>
            <div className="w-14 h-14 rounded-[20px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] flex items-center justify-center shrink-0">
              <HelpCircle className="w-7 h-7" />
            </div>
          </div>

          {/* All-Time Stats Row (unboxed tabular metrics) */}
          <div className="grid grid-cols-3 gap-4 py-4 border-y border-[var(--md-outline-variant)]">
            <div>
              <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">Best Score</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-[var(--md-primary)] mt-0.5">
                {quizStats.bestScore}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">Best Streak</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                {quizStats.bestStreak}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">Lifetime Accuracy</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">
                {accuracyAllTime}%
              </p>
            </div>
          </div>

          {/* Quiz Track Selector */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Choose Focus Area</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  { id: 'mixed', label: 'Mixed Challenge', desc: 'Symbols, families & reactions' },
                  { id: 'symbols', label: 'Symbols & Names', desc: 'Match elements & symbols' },
                  { id: 'categories', label: 'Families & Blocks', desc: 'Groups, s/p/d/f blocks' },
                  { id: 'reactions', label: 'Lab Formulas', desc: 'Predict real equations' },
                ] as const
              ).map((item) => {
                const active = track === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTrack(item.id)}
                    className={`md-spring rounded-[20px] p-4 text-left border cursor-pointer ${
                      active
                        ? 'bg-[var(--md-primary-container)] border-[var(--md-primary)] text-[var(--md-on-primary-container)]'
                        : 'bg-[var(--md-surface-low)] border-[var(--md-outline-variant)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    <p className="text-sm font-bold">{item.label}</p>
                    <p className="text-xs opacity-80 mt-0.5">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty Selector */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Difficulty Tier</h3>
            <div className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-full bg-[var(--md-surface-container)]">
              {(
                [
                  { id: 'beginner', label: 'Beginner (1–30)' },
                  { id: 'standard', label: 'Standard (1–78)' },
                  { id: 'expert', label: 'Expert (All 118)' },
                ] as const
              ).map((diff) => (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => setDifficulty(diff.id)}
                  className={`md-spring px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    difficulty === diff.id
                      ? 'bg-[var(--md-surface-lowest)] text-slate-900 dark:text-white shadow-xs'
                      : 'text-[var(--md-on-surface-variant)] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {diff.label}
                </button>
              ))}
            </div>
          </div>

          {/* Start CTA */}
          <div className="pt-2">
            <button
              type="button"
              onClick={startQuiz}
              className="md-spring inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold bg-[#1E56D9] hover:bg-[#1744B2] dark:bg-[#6FA2FF] dark:hover:bg-[#8BB5FF] text-white dark:text-[#0A1938] cursor-pointer"
            >
              <span>Start 10-Question Quiz</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  // --- SUMMARY SCREEN ---
  if (phase === 'summary') {
    const pct = Math.round((correctCount / TOTAL_QUESTIONS) * 100);
    const isNewBest = score > quizStats.bestScore;
    return (
      <div className="max-w-2xl mx-auto">
        <section className="md-card p-6 sm:p-8 text-center space-y-6 animate-quiz-pop">
          <div className="w-16 h-16 mx-auto rounded-[24px] bg-[var(--md-primary-container)] text-[var(--md-primary)] flex items-center justify-center">
            <Trophy className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {isNewBest ? 'New Personal Best!' : 'Quiz Round Complete'}
            </p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {pct >= 90 ? 'Outstanding Mastery!' : pct >= 70 ? 'Great Chemistry Work!' : 'Solid Practice Run'}
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-4 py-4 border-y border-[var(--md-outline-variant)]">
            <div>
              <p className="text-xs text-[var(--md-on-surface-variant)]">Final Score</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-[var(--md-primary)] mt-0.5">
                {score}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--md-on-surface-variant)]">Correct</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">
                {correctCount}/{TOTAL_QUESTIONS}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--md-on-surface-variant)]">Top Streak</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                {sessionBestStreak}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startQuiz}
              className="md-spring inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold bg-[#1E56D9] hover:bg-[#1744B2] dark:bg-[#6FA2FF] text-white dark:text-[#0A1938] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="md-spring rounded-full px-6 py-3 text-sm font-semibold bg-[var(--md-surface-container)] hover:bg-[var(--md-surface-high)] text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              Change Settings
            </button>
          </div>
        </section>
      </div>
    );
  }

  // --- ACTIVE QUESTION ---
  if (!currentQuestion) return null;
  const progressPct = ((qIndex + (selectedOption !== null ? 1 : 0)) / TOTAL_QUESTIONS) * 100;
  const isCorrect = selectedOption === currentQuestion.correctIndex;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Live Score & Progress Header */}
      <div className="md-card px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
          <div className="flex items-center gap-3">
            <span className="font-bold text-slate-900 dark:text-white">
              Question {qIndex + 1} / {TOTAL_QUESTIONS}
            </span>
            <span className="text-slate-400">·</span>
            <span className="font-sans text-[var(--md-on-surface-variant)]">
              {currentQuestion.trackLabel}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
              <Flame className="w-3.5 h-3.5" />
              {streak} streak
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--md-primary)] font-bold">
              <Award className="w-3.5 h-3.5" />
              {score} pts
            </span>
          </div>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[var(--md-surface-container)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--md-primary)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <section key={currentQuestion.id} className="md-card p-6 sm:p-8 space-y-6 animate-quiz-pop">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {currentQuestion.accentBadge && (
            <div
              className="w-20 h-20 rounded-[22px] border-2 shrink-0 flex flex-col items-center justify-center text-center px-2 select-none"
              style={{
                backgroundColor: currentQuestion.accentBadge.bg,
                color: currentQuestion.accentBadge.fg,
                borderColor: currentQuestion.accentBadge.border,
              }}
            >
              <span className="text-xl font-extrabold font-mono leading-tight">
                {currentQuestion.accentBadge.text}
              </span>
              {currentQuestion.accentBadge.subtext && (
                <span className="text-[10px] font-mono opacity-80 mt-0.5 truncate max-w-full">
                  {currentQuestion.accentBadge.subtext}
                </span>
              )}
            </div>
          )}

          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
            {currentQuestion.prompt}
          </h2>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {currentQuestion.options.map((opt, idx) => {
            const picked = selectedOption === idx;
            const correct = idx === currentQuestion.correctIndex;
            const revealed = selectedOption !== null;

            let classes =
              'bg-[var(--md-surface-low)] border-[var(--md-outline-variant)] text-slate-900 dark:text-slate-100 hover:bg-[var(--md-surface-container)] hover:border-[var(--md-primary)]';
            if (revealed) {
              if (correct) {
                classes =
                  'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200';
              } else if (picked) {
                classes =
                  'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
              } else {
                classes =
                  'bg-[var(--md-surface-low)] border-[var(--md-outline-variant)] text-slate-400 dark:text-slate-500 opacity-65';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={revealed}
                onClick={() => handleSelectOption(idx)}
                className={`md-spring rounded-[20px] border-2 px-5 py-4 text-left flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${classes}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-bold opacity-65 shrink-0">
                    {idx + 1}.
                  </span>
                  <span className="text-sm sm:text-base font-semibold truncate">{opt}</span>
                </div>
                {revealed && correct && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                {revealed && picked && !correct && <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Instant Explanation & Next Button */}
        {selectedOption !== null && (
          <div className="pt-4 border-t border-[var(--md-outline-variant)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p
                className={`text-xs font-bold ${
                  isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {isCorrect ? 'Correct answer!' : 'Not quite right'}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {currentQuestion.explanation}
              </p>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="md-spring inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold bg-[#1E56D9] hover:bg-[#1744B2] dark:bg-[#6FA2FF] text-white dark:text-[#0A1938] shrink-0 whitespace-nowrap cursor-pointer"
            >
              <span>{qIndex + 1 >= TOTAL_QUESTIONS ? 'View Results' : 'Next Question'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
