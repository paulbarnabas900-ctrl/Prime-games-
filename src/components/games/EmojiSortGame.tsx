import React, { useEffect, useState } from 'react';
import { PlusCircle, Undo2 } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface GameProps {
  isPaused: boolean;
  soundEnabled: boolean;
  resetSignal: number;
  onScoreChange: (score: number) => void;
  onLevelProgress: (level: number, progressPct: number) => void;
  onGameOver: (finalScore: number) => void;
}

type EmojiId = 'happy' | 'devil' | 'cool' | 'icy' | 'flame' | 'star';

const ALL_EMOJIS: EmojiId[] = ['happy', 'devil', 'cool', 'icy', 'flame', 'star'];
const TUBE_CAP = 4;

function renderEmojiBall(id: EmojiId) {
  switch (id) {
    case 'happy':
      return (
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border border-yellow-100/70 shadow-md flex items-center justify-center">
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <circle cx="11" cy="12" r="2.2" fill="#451a03" />
            <circle cx="21" cy="12" r="2.2" fill="#451a03" />
            <path d="M9 17 Q16 25 23 17 Z" fill="#ffffff" stroke="#451a03" strokeWidth="1.5" />
          </svg>
        </div>
      );
    case 'devil':
      return (
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-purple-800 border border-purple-200/60 shadow-md flex items-center justify-center relative">
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <polygon points="7,6 12,10 8,12" fill="#c084fc" />
            <polygon points="25,6 20,10 24,12" fill="#c084fc" />
            <circle cx="11.5" cy="15" r="2" fill="#1e1b4b" />
            <circle cx="20.5" cy="15" r="2" fill="#1e1b4b" />
            <path d="M10 21 Q16 25 22 21" fill="none" stroke="#f3e8ff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      );
    case 'cool':
      return (
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-300 to-orange-600 border border-orange-100/70 shadow-md flex items-center justify-center">
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <rect x="6" y="10" width="9" height="6" rx="2" fill="#0f172a" />
            <rect x="17" y="10" width="9" height="6" rx="2" fill="#0f172a" />
            <line x1="15" y1="12" x2="17" y2="12" stroke="#0f172a" strokeWidth="2" />
            <path d="M11 21 Q16 24 21 20" fill="none" stroke="#431407" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      );
    case 'icy':
      return (
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-300 to-blue-600 border border-cyan-100/70 shadow-md flex items-center justify-center">
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <circle cx="11" cy="13" r="2.2" fill="#082f49" />
            <circle cx="21" cy="13" r="2.2" fill="#082f49" />
            <rect x="10" y="19" width="12" height="5" rx="2" fill="#e0f2fe" stroke="#082f49" strokeWidth="1.2" />
          </svg>
        </div>
      );
    case 'flame':
      return (
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-400 to-red-700 border border-rose-200/70 shadow-md flex items-center justify-center">
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <path d="M9 11 L14 14 M23 11 L18 14" stroke="#450a0a" strokeWidth="2" strokeLinecap="round" />
            <circle cx="11.5" cy="15.5" r="2" fill="#450a0a" />
            <circle cx="20.5" cy="15.5" r="2" fill="#450a0a" />
            <path d="M11 23 Q16 19 21 23" fill="none" stroke="#fecdd3" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      );
    case 'star':
      return (
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-300 to-emerald-600 border border-emerald-100/70 shadow-md flex items-center justify-center">
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <polygon points="11,9 12.5,12.5 16,13 13,15 14,18.5 11,16.5 8,18.5 9,15 6,13 9.5,12.5" fill="#fef08a" />
            <polygon points="21,9 22.5,12.5 26,13 23,15 24,18.5 21,16.5 18,18.5 19,15 16,13 19.5,12.5" fill="#fef08a" />
            <path d="M11 22 Q16 26 21 22" fill="none" stroke="#022c22" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      );
  }
}

function buildLevelTubes(level: number): EmojiId[][] {
  const colorCount = Math.min(ALL_EMOJIS.length, 3 + Math.floor((level - 1) / 1));
  const pool: EmojiId[] = [];
  for (let i = 0; i < colorCount; i++) {
    for (let k = 0; k < TUBE_CAP; k++) pool.push(ALL_EMOJIS[i]);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const tubes: EmojiId[][] = [];
  for (let t = 0; t < colorCount; t++) {
    tubes.push(pool.slice(t * TUBE_CAP, (t + 1) * TUBE_CAP));
  }
  tubes.push([], []);
  return tubes;
}

function isTubeSolved(tube: EmojiId[]): boolean {
  return tube.length === TUBE_CAP && tube.every((e) => e === tube[0]);
}

export const EmojiSortGame: React.FC<GameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
}) => {
  const [level, setLevel] = useState(1);
  const [tubes, setTubes] = useState<EmojiId[][]>(() => buildLevelTubes(1));
  const [history, setHistory] = useState<EmojiId[][][]>([]);
  const [selectedTube, setSelectedTube] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [extraTubeUsed, setExtraTubeUsed] = useState(false);

  useEffect(() => {
    setLevel(1);
    setTubes(buildLevelTubes(1));
    setHistory([]);
    setSelectedTube(null);
    setScore(0);
    setExtraTubeUsed(false);
    onScoreChange(0);
    onLevelProgress(1, 0);
  }, [resetSignal, onLevelProgress, onScoreChange]);

  const handleTubeTap = (idx: number) => {
    if (isPaused) return;
    if (selectedTube === null) {
      if (tubes[idx].length === 0) return;
      setSelectedTube(idx);
      soundEngine.click(soundEnabled);
      return;
    }

    if (selectedTube === idx) {
      setSelectedTube(null);
      return;
    }

    const from = tubes[selectedTube];
    const to = tubes[idx];
    const movingEmoji = from[from.length - 1];
    const canDrop = to.length < TUBE_CAP && (to.length === 0 || to[to.length - 1] === movingEmoji);

    if (!canDrop) {
      soundEngine.click(soundEnabled);
      setSelectedTube(tubes[idx].length > 0 ? idx : null);
      return;
    }

    const snapshot = tubes.map((t) => [...t]);
    const next = tubes.map((t) => [...t]);
    next[selectedTube].pop();
    next[idx].push(movingEmoji);

    soundEngine.pop(soundEnabled);
    setHistory((prev) => [...prev.slice(-12), snapshot]);
    setTubes(next);
    setSelectedTube(null);

    const solvedCount = next.filter((t) => isTubeSolved(t)).length;
    const targetSolved = next.filter((t) => t.length > 0).length;
    const pct = targetSolved > 0 ? Math.round((solvedCount / targetSolved) * 100) : 0;
    const nextScore = score + (isTubeSolved(next[idx]) ? 120 : 15);
    setScore(nextScore);
    onScoreChange(nextScore);
    onLevelProgress(level, pct);

    const allSolved = next.every((t) => t.length === 0 || isTubeSolved(t));
    if (allSolved) {
      soundEngine.match(soundEnabled);
      window.setTimeout(() => {
        const nextLv = level + 1;
        setLevel(nextLv);
        setTubes(buildLevelTubes(nextLv));
        setHistory([]);
        setExtraTubeUsed(false);
        const clearBonus = nextScore + 200;
        setScore(clearBonus);
        onScoreChange(clearBonus);
        onLevelProgress(nextLv, 0);
      }, 420);
    }
  };

  const handleUndo = () => {
    if (isPaused || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setTubes(prev);
    setSelectedTube(null);
    soundEngine.click(soundEnabled);
  };

  const handleAddTube = () => {
    if (isPaused || extraTubeUsed) return;
    setTubes((prev) => [...prev, []]);
    setExtraTubeUsed(true);
    soundEngine.score(soundEnabled);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto rounded-3xl p-5 bg-[#464652] border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.6)] select-none">
      <div className="w-full flex items-center justify-between text-xs font-bold text-white/90">
        <span>Level {level} · Sort identical emojis</span>
        <span className="font-mono tabular-nums text-[#FF781F]">{score} pts</span>
      </div>

      {/* Glass Test Tubes matching Screenshot 10 */}
      <div className="flex flex-wrap items-end justify-center gap-4 py-4 min-h-[260px]">
        {tubes.map((tube, idx) => {
          const isSelected = selectedTube === idx;
          const solved = isTubeSolved(tube);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTubeTap(idx)}
              aria-label={`Test tube ${idx + 1}`}
              className={`relative w-14 h-48 rounded-b-full rounded-t-lg border-2 flex flex-col-reverse items-center justify-start gap-1 pb-2 pt-3 transition-transform cursor-pointer ${
                solved
                  ? 'border-emerald-400 bg-white/15 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                  : isSelected
                  ? 'border-[#FF781F] bg-white/15 -translate-y-2 shadow-[0_0_18px_rgba(255,120,31,0.4)]'
                  : 'border-white/45 bg-white/[0.08] hover:bg-white/[0.12]'
              }`}
            >
              {/* Glass Rim Lip */}
              <div className="absolute -top-1.5 -left-1 -right-1 h-2.5 rounded-full border-2 border-white/55 bg-white/20 pointer-events-none" />
              {/* Vertical Specular Reflection */}
              <div className="absolute top-3 bottom-4 left-1.5 w-1 rounded-full bg-white/25 pointer-events-none" />

              {tube.map((emoji, ballIdx) => {
                const liftTop = isSelected && ballIdx === tube.length - 1;
                return (
                  <div
                    key={ballIdx}
                    className={`transition-transform duration-150 ${liftTop ? '-translate-y-4 scale-105' : ''}`}
                  >
                    {renderEmojiBall(emoji)}
                  </div>
                );
              })}
            </button>
          );
        })}
      </div>

      {/* Undo & Helper Tube Controls */}
      <div className="grid grid-cols-2 gap-2.5 w-full max-w-xs">
        <button
          type="button"
          onClick={handleUndo}
          disabled={history.length === 0}
          className="min-h-[42px] rounded-xl bg-[#272732] hover:bg-[#323240] disabled:opacity-45 border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Undo2 className="w-4 h-4" />
          <span>Undo ({history.length})</span>
        </button>
        <button
          type="button"
          onClick={handleAddTube}
          disabled={extraTubeUsed}
          className="min-h-[42px] rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] disabled:opacity-45 text-xs font-extrabold text-[#0B0D12] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{extraTubeUsed ? 'Tube Added' : '+1 Empty Tube'}</span>
        </button>
      </div>
    </div>
  );
};
