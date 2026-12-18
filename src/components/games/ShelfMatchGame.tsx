import React, { useCallback, useEffect, useState } from 'react';
import { Shuffle, Undo2 } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface MiniGameProps {
  isPaused: boolean;
  soundEnabled: boolean;
  resetSignal: number;
  onScoreChange: (score: number) => void;
  onLevelProgress: (level: number, progressPct: number) => void;
  onGameOver: (finalScore: number) => void;
}

type ItemKind = 'trophy' | 'soccer' | 'pineapple' | 'citrus' | 'cap' | 'stopwatch';

interface ShelfToken {
  uid: string;
  kind: ItemKind;
  label: string;
}

const ITEM_KINDS: { kind: ItemKind; label: string }[] = [
  { kind: 'trophy', label: 'Trophy' },
  { kind: 'soccer', label: 'Football' },
  { kind: 'pineapple', label: 'Pineapple' },
  { kind: 'citrus', label: 'Citrus Drink' },
  { kind: 'cap', label: 'Team Cap' },
  { kind: 'stopwatch', label: 'Stopwatch' },
];

function createShelfBoard(level: number): ShelfToken[] {
  const sets = Math.min(8, 5 + level);
  const pool: ShelfToken[] = [];
  for (let s = 0; s < sets; s++) {
    const item = ITEM_KINDS[s % ITEM_KINDS.length];
    for (let k = 0; k < 3; k++) {
      pool.push({
        uid: `t-${s}-${k}-${Math.random().toString(36).slice(2, 6)}`,
        kind: item.kind,
        label: item.label,
      });
    }
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

function ItemSvg({ kind }: { kind: ItemKind }) {
  switch (kind) {
    case 'trophy':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow" aria-hidden="true">
          <defs>
            <linearGradient id="gold-cup" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <path d="M12 10h24v8c0 7-5 13-12 13s-12-6-12-13v-8z" fill="url(#gold-cup)" />
          <path d="M12 12H7c0 6 3 9 5 10" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <path d="M36 12h5c0 6-3 9-5 10" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <rect x="21" y="30" width="6" height="7" fill="#D97706" />
          <rect x="15" y="37" width="18" height="4" rx="2" fill="#92400E" />
          <polygon points="24,14 26,19 31,19 27,22 28,27 24,24 20,27 21,22 17,19 22,19" fill="#FFFBEB" />
        </svg>
      );
    case 'soccer':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow" aria-hidden="true">
          <circle cx="24" cy="24" r="16" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
          <polygon points="24,16 30,20 28,27 20,27 18,20" fill="#1E293B" />
          <polygon points="24,8 29,12 24,16 19,12" fill="#1E293B" />
          <polygon points="10,20 15,18 18,20 15,27 10,26" fill="#1E293B" />
          <polygon points="38,20 33,18 30,20 33,27 38,26" fill="#1E293B" />
          <polygon points="18,38 20,32 28,32 30,38" fill="#1E293B" />
        </svg>
      );
    case 'pineapple':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow" aria-hidden="true">
          <path d="M24 6l-4 10h8l-4-10z" fill="#16A34A" />
          <path d="M17 9l4 8h6l4-8-5 4-2-4-2 4-5-4z" fill="#22C55E" />
          <rect x="15" y="16" width="18" height="24" rx="9" fill="#F59E0B" />
          <path d="M17 22l14 10M17 30l14-10M21 17l10 18M27 17l-10 18" stroke="#B45309" strokeWidth="1.5" strokeOpacity="0.6" />
        </svg>
      );
    case 'citrus':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow" aria-hidden="true">
          <rect x="16" y="12" width="16" height="28" rx="4" fill="#FB7185" />
          <rect x="18" y="9" width="12" height="3" rx="1.5" fill="#E2E8F0" />
          <rect x="16" y="20" width="16" height="10" fill="#FFF1F2" fillOpacity="0.9" />
          <circle cx="24" cy="25" r="3.5" fill="#F43F5E" />
          <rect x="19" y="14" width="3" height="22" rx="1.5" fill="#FFFFFF" fillOpacity="0.28" />
        </svg>
      );
    case 'cap':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow" aria-hidden="true">
          <path d="M11 26c0-8 6-13 13-13s13 5 13 13v3H11v-3z" fill="#22C55E" />
          <path d="M18 14c2-1 4-1 6-1s4 0 6 1v15H18V14z" fill="#F8FAFC" />
          <path d="M10 29h28c2 0 3 2 1 3-6 2-12 2-15 2s-9 0-15-2c-2-1-1-3 1-3z" fill="#15803D" />
          <circle cx="24" cy="21" r="4" fill="#1E293B" />
        </svg>
      );
    case 'stopwatch':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow" aria-hidden="true">
          <rect x="21" y="6" width="6" height="4" rx="1" fill="#CBD5E1" />
          <circle cx="24" cy="26" r="14" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
          <circle cx="24" cy="26" r="10.5" fill="#FFFBEB" />
          <line x1="24" y1="26" x2="24" y2="18" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
          <line x1="24" y1="26" x2="30" y2="26" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="26" r="1.8" fill="#0F172A" />
        </svg>
      );
  }
}

export const ShelfMatchGame: React.FC<MiniGameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const [level, setLevel] = useState(1);
  const [board, setBoard] = useState<ShelfToken[]>(() => createShelfBoard(1));
  const [tray, setTray] = useState<ShelfToken[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [comboTimer, setComboTimer] = useState(100);
  const [shufflesLeft, setShufflesLeft] = useState(2);
  const [lastPicked, setLastPicked] = useState<ShelfToken | null>(null);
  const [matchBanner, setMatchBanner] = useState<string | null>(null);

  const resetAll = useCallback(() => {
    setLevel(1);
    setBoard(createShelfBoard(1));
    setTray([]);
    setScore(0);
    setCombo(1);
    setComboTimer(100);
    setShufflesLeft(2);
    setLastPicked(null);
    setMatchBanner(null);
    onScoreChange(0);
    onLevelProgress(1, 0);
  }, [onLevelProgress, onScoreChange]);

  useEffect(() => {
    resetAll();
  }, [resetSignal, resetAll]);

  // Combo decay timer
  useEffect(() => {
    if (isPaused || combo <= 1) return;
    const id = setInterval(() => {
      setComboTimer((prev) => Math.max(0, prev - 4));
    }, 200);
    return () => clearInterval(id);
  }, [combo, isPaused]);

  useEffect(() => {
    if (comboTimer === 0 && combo > 1) {
      setCombo(1);
      setComboTimer(100);
    }
  }, [combo, comboTimer]);

  const handleShuffle = () => {
    if (isPaused || shufflesLeft <= 0) return;
    soundEngine.click(soundEnabled);
    setShufflesLeft((s) => s - 1);
    setBoard((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  };

  const handleUndo = () => {
    if (isPaused || !lastPicked) return;
    const existsInTray = tray.some((t) => t.uid === lastPicked.uid);
    if (!existsInTray) return;
    soundEngine.click(soundEnabled);
    setTray((prev) => prev.filter((t) => t.uid !== lastPicked.uid));
    setBoard((prev) => [lastPicked, ...prev]);
    setLastPicked(null);
  };

  const handlePick = (token: ShelfToken) => {
    if (isPaused || tray.length >= 6) return;

    const nextBoard = board.filter((t) => t.uid !== token.uid);
    const nextTray = [...tray, token];

    const counts: Record<string, number> = {};
    nextTray.forEach((item) => {
      counts[item.kind] = (counts[item.kind] ?? 0) + 1;
    });

    const matchedKind = Object.keys(counts).find((k) => counts[k] >= 3);
    let finalTray = nextTray;
    let nextScore = score;
    let nextCombo = combo;

    if (matchedKind) {
      let removed = 0;
      finalTray = nextTray.filter((item) => {
        if (item.kind === matchedKind && removed < 3) {
          removed++;
          return false;
        }
        return true;
      });
      const earned = 60 * nextCombo;
      nextScore = score + earned;
      nextCombo = Math.min(5, nextCombo + 1);
      setComboTimer(100);
      setLastPicked(null);
      setMatchBanner(`TRIPLE MATCH +${earned}`);
      setTimeout(() => setMatchBanner(null), 750);
      soundEngine.match(soundEnabled);
    } else {
      setLastPicked(token);
      soundEngine.click(soundEnabled);
    }

    setBoard(nextBoard);
    setTray(finalTray);
    setScore(nextScore);
    setCombo(nextCombo);
    onScoreChange(nextScore);

    if (nextBoard.length === 0) {
      const nextLv = level + 1;
      setLevel(nextLv);
      setBoard(createShelfBoard(nextLv));
      setTray([]);
      setShufflesLeft(2);
      setLastPicked(null);
      onLevelProgress(nextLv, 0);
      soundEngine.score(soundEnabled);
      return;
    }

    const totalInitial = Math.min(8, 5 + level) * 3;
    const clearedPct = Math.round(((totalInitial - nextBoard.length) / totalInitial) * 100);
    onLevelProgress(level, clearedPct);

    if (finalTray.length >= 6) {
      soundEngine.gameOver(soundEnabled);
      onGameOver(nextScore);
    }
  };

  // Group into visual shelves of 3 items per cubby
  const cubbies: ShelfToken[][] = [];
  for (let i = 0; i < board.length; i += 3) {
    cubbies.push(board.slice(i, i + 3));
  }

  return (
    <div className="flex flex-col items-center gap-3.5 w-full max-w-md mx-auto select-none">
      {/* Combo Bar */}
      <div className="w-full flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 flex-1">
          <span className="font-display font-bold text-xs text-white whitespace-nowrap">
            Combo x{combo}
          </span>
          <div className="flex-1 h-2 rounded-full bg-[#171A22] border border-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#FACC15] to-[#FF781F] transition-all duration-150"
              style={{ width: `${combo > 1 ? comboTimer : 25}%` }}
            />
          </div>
        </div>

        {matchBanner && (
          <span className="font-display font-bold text-xs text-[#FACC15] animate-bounce">
            {matchBanner}
          </span>
        )}
      </div>

      {/* 3D Wooden Market Shelf Cabinet */}
      <div className="w-full rounded-3xl p-3 bg-gradient-to-b from-[#CFA16E] via-[#B4814E] to-[#8C5E34] shadow-[0_18px_45px_rgba(0,0,0,0.65)] border-2 border-[#E3BE8F]/60">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {cubbies.map((group, cubbyIdx) => (
            <div
              key={cubbyIdx}
              className="rounded-xl bg-gradient-to-b from-[#5E3E23] to-[#7B5332] p-2 shadow-[inset_0_4px_10px_rgba(0,0,0,0.55)] border-b-4 border-[#D6AA78]/70 grid grid-cols-3 gap-1 min-h-[68px] items-end"
            >
              {group.map((token) => (
                <button
                  key={token.uid}
                  type="button"
                  disabled={isPaused}
                  aria-label={`Select ${token.label}`}
                  onClick={() => handlePick(token)}
                  className="h-12 flex items-center justify-center rounded-lg hover:bg-white/10 active:scale-90 transition-transform cursor-pointer"
                >
                  <ItemSvg kind={token.kind} />
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Stadium Turf Tray + Power Controls */}
      <div className="w-full rounded-2xl p-3 bg-gradient-to-b from-[#1A4D2E] to-[#10331D] border border-emerald-400/25 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-emerald-100/90">
            Match Tray ({tray.length}/6)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isPaused || !lastPicked || !tray.some((t) => t.uid === lastPicked.uid)}
              onClick={handleUndo}
              className="px-2.5 py-1 rounded-lg bg-black/30 hover:bg-black/45 border border-white/15 text-[11px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-35"
            >
              <Undo2 className="w-3 h-3" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              disabled={isPaused || shufflesLeft <= 0}
              onClick={handleShuffle}
              className="px-2.5 py-1 rounded-lg bg-black/30 hover:bg-black/45 border border-white/15 text-[11px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-35"
            >
              <Shuffle className="w-3 h-3 text-[#FACC15]" aria-hidden="true" />
              <span>Shuffle ({shufflesLeft})</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-2">
          {Array.from({ length: 6 }).map((_, idx) => {
            const item = tray[idx];
            return (
              <div
                key={idx}
                className="h-13 rounded-xl bg-[#0C2415]/80 border border-emerald-200/20 shadow-inner flex items-center justify-center"
              >
                {item && <ItemSvg kind={item.kind} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
