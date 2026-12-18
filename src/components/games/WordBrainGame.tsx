import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Lightbulb, RotateCcw, Zap } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface MiniGameProps {
  mode?: 'word' | 'matrix';
  isPaused: boolean;
  soundEnabled: boolean;
  resetSignal: number;
  onScoreChange: (score: number) => void;
  onLevelProgress: (level: number, progressPct: number) => void;
  onGameOver: (finalScore: number) => void;
}

const WORD_PUZZLES = [
  { word: 'ARENA', hint: 'Competitive tournament hub' },
  { word: 'DRIFT', hint: 'Sliding through a racing corner' },
  { word: 'PUZZLE', hint: 'Logic and pattern challenge' },
  { word: 'VECTOR', hint: 'Direction and velocity line' },
  { word: 'SPRINT', hint: 'High-speed short dash' },
  { word: 'TROPHY', hint: 'Championship victory cup' },
  { word: 'MATRIX', hint: 'Structured grid of nodes' },
  { word: 'COMBO', hint: 'Chained scoring streak' },
  { word: 'ARCADE', hint: 'Fast reflex gaming hall' },
  { word: 'CHAMPION', hint: 'Top-ranked bracket winner' },
];

function scrambleWord(word: string): { id: string; char: string }[] {
  const letters = word.split('').map((char, idx) => ({ id: `${idx}-${char}`, char }));
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return letters;
}

export const WordBrainGame: React.FC<MiniGameProps> = ({
  mode = 'word',
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  if (mode === 'matrix') {
    return (
      <SynapseMatrixMode
        isPaused={isPaused}
        soundEnabled={soundEnabled}
        resetSignal={resetSignal}
        onScoreChange={onScoreChange}
        onLevelProgress={onLevelProgress}
        onGameOver={onGameOver}
      />
    );
  }

  return (
    <WordSprintMode
      isPaused={isPaused}
      soundEnabled={soundEnabled}
      resetSignal={resetSignal}
      onScoreChange={onScoreChange}
      onLevelProgress={onLevelProgress}
      onGameOver={onGameOver}
    />
  );
};

/* ---------------- 1. LEXICON WORD SPRINT ---------------- */

const WordSprintMode: React.FC<Omit<MiniGameProps, 'mode'>> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [tiles, setTiles] = useState<{ id: string; char: string }[]>(() =>
    scrambleWord(WORD_PUZZLES[0].word)
  );
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<'ok' | 'err' | null>(null);

  const loadRound = useCallback((idx: number) => {
    const target = WORD_PUZZLES[idx % WORD_PUZZLES.length];
    setTiles(scrambleWord(target.word));
    setPickedIds([]);
    setShowHint(false);
    setFeedback(null);
  }, []);

  const resetAll = useCallback(() => {
    setRoundIdx(0);
    setScore(0);
    setStreak(0);
    loadRound(0);
    onScoreChange(0);
    onLevelProgress(1, 0);
  }, [loadRound, onLevelProgress, onScoreChange]);

  useEffect(() => {
    resetAll();
  }, [resetSignal, resetAll]);

  const currentPuzzle = WORD_PUZZLES[roundIdx % WORD_PUZZLES.length];
  const assembled = pickedIds.map((id) => tiles.find((t) => t.id === id)?.char ?? '').join('');

  const handlePickTile = useCallback(
    (tileId: string) => {
      if (isPaused || pickedIds.includes(tileId) || feedback !== null) return;
      soundEngine.click(soundEnabled);
      const nextPicked = [...pickedIds, tileId];
      setPickedIds(nextPicked);

      const nextWord = nextPicked.map((id) => tiles.find((t) => t.id === id)?.char ?? '').join('');
      if (nextWord.length === currentPuzzle.word.length) {
        if (nextWord === currentPuzzle.word) {
          const nextStreak = streak + 1;
          const earned = (showHint ? 70 : 110) + (nextStreak > 1 ? nextStreak * 20 : 0);
          const nextScore = score + earned;
          setScore(nextScore);
          setStreak(nextStreak);
          onScoreChange(nextScore);
          soundEngine.match(soundEnabled);
          setFeedback('ok');

          const nextRound = roundIdx + 1;
          const level = Math.floor(nextRound / 3) + 1;
          const pct = Math.round(((nextRound % 3) / 3) * 100);
          onLevelProgress(level, pct);

          setTimeout(() => {
            if (nextRound >= WORD_PUZZLES.length) {
              onGameOver(nextScore);
            } else {
              setRoundIdx(nextRound);
              loadRound(nextRound);
            }
          }, 420);
        } else {
          setStreak(0);
          setFeedback('err');
          soundEngine.gameOver(soundEnabled);
          setTimeout(() => {
            setPickedIds([]);
            setFeedback(null);
          }, 420);
        }
      }
    },
    [
      currentPuzzle.word,
      feedback,
      isPaused,
      loadRound,
      onGameOver,
      onLevelProgress,
      onScoreChange,
      pickedIds,
      roundIdx,
      score,
      showHint,
      soundEnabled,
      streak,
      tiles,
    ]
  );

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPaused || feedback !== null) return;
      if (e.key === 'Backspace') {
        setPickedIds((prev) => prev.slice(0, -1));
        return;
      }
      const ch = e.key.toUpperCase();
      if (/^[A-Z]$/.test(ch)) {
        const match = tiles.find((t) => t.char === ch && !pickedIds.includes(t.id));
        if (match) handlePickTile(match.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feedback, handlePickTile, isPaused, pickedIds, tiles]);

  return (
    <div className="w-full max-w-md mx-auto bg-[#151A28] border border-white/10 rounded-3xl p-6 shadow-[0_18px_50px_rgba(0,0,0,0.6)] flex flex-col items-center gap-6 select-none">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="font-mono tabular-nums text-[#A0A5B1]">
          Round {roundIdx + 1}/{WORD_PUZZLES.length}
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-[#10B981]">
          <Zap className="w-3.5 h-3.5" aria-hidden="true" />
          Streak x{Math.max(1, streak)}
        </span>
      </div>

      {/* Answer Slots */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {currentPuzzle.word.split('').map((_, idx) => {
          const ch = assembled[idx] ?? '';
          return (
            <div
              key={idx}
              className={`w-11 h-12 rounded-xl border-2 flex items-center justify-center font-display font-bold text-xl transition-all ${
                feedback === 'ok'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : feedback === 'err'
                    ? 'bg-red-500/20 border-red-400 text-red-300'
                    : ch
                      ? 'bg-[#FF781F]/18 border-[#FF781F] text-white shadow-[0_4px_0_#9A3D00]'
                      : 'bg-[#0D111B] border-white/10 text-[#A0A5B1]'
              }`}
            >
              {ch}
            </div>
          );
        })}
      </div>

      {showHint ? (
        <p className="text-xs text-[#FF781F] bg-[#FF781F]/10 border border-[#FF781F]/30 rounded-xl px-3.5 py-2 text-center">
          Clue: {currentPuzzle.hint}
        </p>
      ) : (
        <p className="text-xs text-[#A0A5B1]">Tap tiles or type letters on your keyboard</p>
      )}

      {/* Beveled Keycap Tiles */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {tiles.map((tile) => {
          const used = pickedIds.includes(tile.id);
          return (
            <button
              key={tile.id}
              type="button"
              disabled={used || isPaused}
              onClick={() => handlePickTile(tile.id)}
              className={`w-12 h-13 rounded-xl font-display font-bold text-lg border transition-all cursor-pointer ${
                used
                  ? 'opacity-20 bg-[#0D111B] border-white/5 text-[#A0A5B1] translate-y-1'
                  : 'bg-gradient-to-b from-[#283149] to-[#1D2436] hover:from-[#323D5A] border-white/20 text-white shadow-[0_4px_0_#0B0E17] active:translate-y-1 active:shadow-none'
              }`}
            >
              {tile.char}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          disabled={isPaused}
          onClick={() => setPickedIds([])}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1E2436] hover:bg-[#272F45] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Clear
        </button>
        <button
          type="button"
          disabled={isPaused || showHint}
          onClick={() => setShowHint(true)}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1E2436] hover:bg-[#272F45] border border-white/10 text-xs font-semibold text-[#FF781F] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
        >
          <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
          Clue
        </button>
      </div>
    </div>
  );
};

/* ---------------- 2. SYNAPSE PATTERN MATRIX ---------------- */

const MATRIX_SIZE = 16; // 4x4

function pickPattern(count: number): number[] {
  const indices = Array.from({ length: MATRIX_SIZE }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, count);
}

const SynapseMatrixMode: React.FC<Omit<MiniGameProps, 'mode'>> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const [level, setLevel] = useState(1);
  const [targetPattern, setTargetPattern] = useState<number[]>(() => pickPattern(4));
  const [selected, setSelected] = useState<number[]>([]);
  const [phase, setPhase] = useState<'memorize' | 'recall' | 'error'>('memorize');
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);

  const startRound = useCallback((lv: number) => {
    const count = Math.min(9, 3 + lv);
    setTargetPattern(pickPattern(count));
    setSelected([]);
    setPhase('memorize');
  }, []);

  const resetAll = useCallback(() => {
    setLevel(1);
    setLives(3);
    setScore(0);
    onScoreChange(0);
    onLevelProgress(1, 0);
    startRound(1);
  }, [onLevelProgress, onScoreChange, startRound]);

  useEffect(() => {
    resetAll();
  }, [resetSignal, resetAll]);

  useEffect(() => {
    if (phase !== 'memorize' || isPaused) return;
    const timer = setTimeout(() => {
      setPhase('recall');
    }, 1500);
    return () => clearTimeout(timer);
  }, [phase, isPaused, targetPattern]);

  const handleTapCell = (idx: number) => {
    if (isPaused || phase !== 'recall' || selected.includes(idx)) return;

    if (targetPattern.includes(idx)) {
      const nextSelected = [...selected, idx];
      setSelected(nextSelected);
      soundEngine.pop(soundEnabled);

      if (nextSelected.length === targetPattern.length) {
        const gained = targetPattern.length * 35;
        const nextScore = score + gained;
        const nextLevel = level + 1;
        setScore(nextScore);
        setLevel(nextLevel);
        onScoreChange(nextScore);
        onLevelProgress(nextLevel, Math.min(100, (nextLevel % 4) * 25));
        soundEngine.match(soundEnabled);
        setTimeout(() => startRound(nextLevel), 480);
      }
    } else {
      soundEngine.gameOver(soundEnabled);
      const nextLives = lives - 1;
      setLives(nextLives);
      setPhase('error');
      setTimeout(() => {
        if (nextLives <= 0) {
          onGameOver(score);
        } else {
          startRound(level);
        }
      }, 650);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-[#131A26] border border-cyan-400/20 rounded-3xl p-6 shadow-[0_18px_50px_rgba(0,0,0,0.6)] flex flex-col items-center gap-5 select-none">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
          <Eye className="w-4 h-4" aria-hidden="true" />
          {phase === 'memorize'
            ? 'Memorize glowing nodes...'
            : phase === 'error'
              ? 'Pattern mismatch!'
              : `Tap ${targetPattern.length - selected.length} remaining nodes`}
        </span>
        <span className="font-mono tabular-nums text-white">Lives: {lives}/3</span>
      </div>

      {/* 4x4 Neural Grid */}
      <div className="grid grid-cols-4 gap-2.5 w-full max-w-[290px] aspect-square p-3 rounded-2xl bg-[#0B101A] border border-white/10">
        {Array.from({ length: MATRIX_SIZE }).map((_, idx) => {
          const isTarget = targetPattern.includes(idx);
          const isChosen = selected.includes(idx);
          const lit = (phase === 'memorize' && isTarget) || isChosen || (phase === 'error' && isTarget);

          return (
            <button
              key={idx}
              type="button"
              disabled={isPaused || phase !== 'recall'}
              onClick={() => handleTapCell(idx)}
              aria-label={`Matrix node ${idx + 1}`}
              className={`rounded-xl border transition-all duration-150 cursor-pointer ${
                lit
                  ? 'bg-gradient-to-br from-[#38BDF8] to-[#0284C7] border-cyan-200 shadow-[0_0_20px_rgba(56,189,248,0.55)] scale-[1.02]'
                  : 'bg-[#172033] hover:bg-[#1E2A42] border-white/[0.08]'
              }`}
            />
          );
        })}
      </div>

      <p className="text-xs text-[#A0A5B1] text-center">
        Pattern complexity scales every round ({targetPattern.length} nodes active)
      </p>
    </div>
  );
};
