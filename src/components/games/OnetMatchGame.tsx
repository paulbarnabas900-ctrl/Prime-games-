import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Lightbulb, Shuffle } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface GameProps {
  isPaused: boolean;
  soundEnabled: boolean;
  resetSignal: number;
  onScoreChange: (score: number) => void;
  onLevelProgress: (level: number, progressPct: number) => void;
  onGameOver: (finalScore: number) => void;
}

type TileKind = 'blue-tri' | 'purple-oval' | 'pink-tri' | 'cyan-cube' | 'green-gem' | 'amber-orb' | 'red-moon' | 'gold-star';

interface Point {
  r: number;
  c: number;
}

const ROWS = 6; // interior playable rows (1..6 in 8x8 padded board)
const COLS = 6; // interior playable cols (1..6 in 8x8 padded board)
const PADDED_R = ROWS + 2;
const PADDED_C = COLS + 2;

const ALL_KINDS: TileKind[] = [
  'blue-tri',
  'purple-oval',
  'pink-tri',
  'cyan-cube',
  'green-gem',
  'amber-orb',
  'red-moon',
  'gold-star',
];

function renderGemSvg(kind: TileKind) {
  switch (kind) {
    case 'blue-tri':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow">
          <defs>
            <linearGradient id="bt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <path d="M24 6 L42 38 Q24 44 6 38 Z" fill="url(#bt)" stroke="#e0f2fe" strokeWidth="2" />
          <path d="M16 18 L24 11 L30 19" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
        </svg>
      );
    case 'purple-oval':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow">
          <defs>
            <linearGradient id="po" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f0abfc" />
              <stop offset="100%" stopColor="#9333ea" />
            </linearGradient>
          </defs>
          <path d="M24 5 C35 12 39 24 24 43 C9 24 13 12 24 5 Z" fill="url(#po)" stroke="#fae8ff" strokeWidth="2" />
          <ellipse cx="21" cy="18" rx="3" ry="6" fill="#ffffff" opacity="0.45" />
        </svg>
      );
    case 'pink-tri':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow">
          <defs>
            <linearGradient id="pt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f9a8d4" />
              <stop offset="100%" stopColor="#db2777" />
            </linearGradient>
          </defs>
          <rect x="10" y="10" width="28" height="28" rx="9" fill="url(#pt)" stroke="#fce7f3" strokeWidth="2" />
          <circle cx="24" cy="24" r="6" fill="#fdf2f8" opacity="0.45" />
        </svg>
      );
    case 'cyan-cube':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow">
          <defs>
            <linearGradient id="cc" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="100%" stopColor="#0891b2" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="32" height="32" rx="8" fill="url(#cc)" stroke="#cffafe" strokeWidth="2" />
          <rect x="14" y="14" width="20" height="20" rx="4" fill="#ffffff" opacity="0.25" />
        </svg>
      );
    case 'green-gem':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow">
          <defs>
            <linearGradient id="gg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="100%" stopColor="#16a34a" />
            </linearGradient>
          </defs>
          <polygon points="24,6 40,16 36,38 12,38 8,16" fill="url(#gg)" stroke="#dcfce7" strokeWidth="2" />
          <polygon points="24,13 32,19 29,31 19,31 16,19" fill="#ffffff" opacity="0.28" />
        </svg>
      );
    case 'amber-orb':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow">
          <defs>
            <linearGradient id="ao" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <polygon points="24,6 39,24 24,42 9,24" fill="url(#ao)" stroke="#fef3c7" strokeWidth="2" />
          <circle cx="24" cy="24" r="5" fill="#fffbeb" opacity="0.55" />
        </svg>
      );
    case 'red-moon':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow">
          <defs>
            <linearGradient id="rm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
          </defs>
          <path d="M32 8 C19 10 12 21 15 32 C18 40 27 42 35 38 C25 38 20 30 22 21 C23 14 27 10 32 8 Z" fill="url(#rm)" stroke="#fee2e2" strokeWidth="2" />
        </svg>
      );
    case 'gold-star':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow">
          <defs>
            <linearGradient id="gs" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <polygon
            points="24,5 29,17 42,18 32,27 35,40 24,33 13,40 16,27 6,18 19,17"
            fill="url(#gs)"
            stroke="#fef9c3"
            strokeWidth="2"
          />
        </svg>
      );
  }
}

function createBoard(level: number): (TileKind | null)[][] {
  const kindCount = Math.min(ALL_KINDS.length, 5 + Math.floor((level - 1) / 1));
  const pool: TileKind[] = [];
  const totalTiles = ROWS * COLS;
  for (let i = 0; i < totalTiles / 2; i++) {
    const kind = ALL_KINDS[i % kindCount];
    pool.push(kind, kind);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const grid: (TileKind | null)[][] = Array.from({ length: PADDED_R }, () =>
    Array.from({ length: PADDED_C }, () => null)
  );
  let idx = 0;
  for (let r = 1; r <= ROWS; r++) {
    for (let c = 1; c <= COLS; c++) {
      grid[r][c] = pool[idx++];
    }
  }
  return grid;
}

/** Finds a path of at most 3 straight segments (<= 2 corners) between two cells */
function findOnetPath(board: (TileKind | null)[][], a: Point, b: Point): Point[] | null {
  if (a.r === b.r && a.c === b.c) return null;
  if (board[a.r][a.c] !== board[b.r][b.c] || !board[a.r][a.c]) return null;

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  // State: row, col, incoming dir (-1 initially), turns used, parent path
  interface Node {
    r: number;
    c: number;
    dir: number;
    turns: number;
    path: Point[];
  }

  const visited = Array.from({ length: PADDED_R }, () =>
    Array.from({ length: PADDED_C }, () => [9, 9, 9, 9])
  );

  const queue: Node[] = [];
  for (let d = 0; d < 4; d++) {
    const nr = a.r + dirs[d][0];
    const nc = a.c + dirs[d][1];
    if (nr < 0 || nr >= PADDED_R || nc < 0 || nc >= PADDED_C) continue;
    if (nr === b.r && nc === b.c) return [a, b];
    if (board[nr][nc] === null) {
      visited[nr][nc][d] = 0;
      queue.push({ r: nr, c: nc, dir: d, turns: 0, path: [a, { r: nr, c: nc }] });
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (let d = 0; d < 4; d++) {
      const nextTurns = cur.turns + (d === cur.dir ? 0 : 1);
      if (nextTurns > 2) continue;

      const nr = cur.r + dirs[d][0];
      const nc = cur.c + dirs[d][1];
      if (nr < 0 || nr >= PADDED_R || nc < 0 || nc >= PADDED_C) continue;

      if (nr === b.r && nc === b.c) {
        return [...cur.path, b];
      }

      if (board[nr][nc] === null && nextTurns < visited[nr][nc][d]) {
        visited[nr][nc][d] = nextTurns;
        queue.push({
          r: nr,
          c: nc,
          dir: d,
          turns: nextTurns,
          path: [...cur.path, { r: nr, c: nc }],
        });
      }
    }
  }
  return null;
}

function findAnyValidPair(board: (TileKind | null)[][]): [Point, Point, Point[]] | null {
  const tiles: Point[] = [];
  for (let r = 1; r <= ROWS; r++) {
    for (let c = 1; c <= COLS; c++) {
      if (board[r][c]) tiles.push({ r, c });
    }
  }
  for (let i = 0; i < tiles.length; i++) {
    for (let j = i + 1; j < tiles.length; j++) {
      if (board[tiles[i].r][tiles[i].c] === board[tiles[j].r][tiles[j].c]) {
        const path = findOnetPath(board, tiles[i], tiles[j]);
        if (path) return [tiles[i], tiles[j], path];
      }
    }
  }
  return null;
}

export const OnetMatchGame: React.FC<GameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const [board, setBoard] = useState<(TileKind | null)[][]>(() => createBoard(1));
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<Point | null>(null);
  const [connectPath, setConnectPath] = useState<Point[] | null>(null);
  const [hintPair, setHintPair] = useState<[Point, Point] | null>(null);
  const [timeLeft, setTimeLeft] = useState(90);
  const [shufflesLeft, setShufflesLeft] = useState(3);
  const gameOverTriggeredRef = React.useRef(false);

  const remainingTiles = useMemo(() => {
    let count = 0;
    for (let r = 1; r <= ROWS; r++) {
      for (let c = 1; c <= COLS; c++) {
        if (board[r][c]) count++;
      }
    }
    return count;
  }, [board]);

  useEffect(() => {
    gameOverTriggeredRef.current = false;
    setBoard(createBoard(1));
    setLevel(1);
    setScore(0);
    setSelected(null);
    setConnectPath(null);
    setHintPair(null);
    setTimeLeft(90);
    setShufflesLeft(3);
    onScoreChange(0);
    onLevelProgress(1, 0);
  }, [resetSignal, onLevelProgress, onScoreChange]);

  useEffect(() => {
    if (isPaused || timeLeft <= 0) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPaused, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && !gameOverTriggeredRef.current) {
      gameOverTriggeredRef.current = true;
      soundEngine.gameOver(soundEnabled);
      onGameOver(score);
    }
  }, [onGameOver, score, soundEnabled, timeLeft]);

  const shuffleRemaining = useCallback((currentBoard: (TileKind | null)[][]) => {
    const bag: TileKind[] = [];
    for (let r = 1; r <= ROWS; r++) {
      for (let c = 1; c <= COLS; c++) {
        if (currentBoard[r][c]) bag.push(currentBoard[r][c]!);
      }
    }
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    const next = currentBoard.map((row) => [...row]);
    let idx = 0;
    for (let r = 1; r <= ROWS; r++) {
      for (let c = 1; c <= COLS; c++) {
        if (next[r][c]) next[r][c] = bag[idx++];
      }
    }
    return next;
  }, []);

  const handleTileTap = (r: number, c: number) => {
    if (isPaused || !board[r][c] || connectPath || timeLeft <= 0) return;
    setHintPair(null);

    if (!selected) {
      setSelected({ r, c });
      soundEngine.click(soundEnabled);
      return;
    }

    if (selected.r === r && selected.c === c) {
      setSelected(null);
      return;
    }

    const from = selected;
    const path = findOnetPath(board, from, { r, c });
    if (path) {
      soundEngine.match(soundEnabled);
      setConnectPath(path);
      const pts = path.length <= 2 ? 45 : path.length === 3 ? 65 : 85;
      const nextScore = score + pts;
      setScore(nextScore);
      onScoreChange(nextScore);

      const snapshotBoard = board.map((row) => [...row]);
      const currentLevel = level;
      const currentTime = timeLeft;

      window.setTimeout(() => {
        const next = snapshotBoard.map((row) => [...row]);
        next[from.r][from.c] = null;
        next[r][c] = null;

        let left = 0;
        for (let rr = 1; rr <= ROWS; rr++) {
          for (let cc = 1; cc <= COLS; cc++) {
            if (next[rr][cc]) left++;
          }
        }

        if (left === 0) {
          const nextLv = currentLevel + 1;
          const bonus = nextScore + currentTime * 5;
          setBoard(createBoard(nextLv));
          setLevel(nextLv);
          setScore(bonus);
          onScoreChange(bonus);
          setTimeLeft(Math.min(120, currentTime + 35));
          onLevelProgress(nextLv, 0);
        } else {
          const pct = Math.round(((ROWS * COLS - left) / (ROWS * COLS)) * 100);
          const resolvedBoard = findAnyValidPair(next) ? next : shuffleRemaining(next);
          setBoard(resolvedBoard);
          onLevelProgress(currentLevel, pct);
        }
        setSelected(null);
        setConnectPath(null);
      }, 240);
    } else {
      soundEngine.click(soundEnabled);
      setSelected({ r, c });
    }
  };

  const handleHint = () => {
    if (isPaused) return;
    const found = findAnyValidPair(board);
    if (found) {
      setHintPair([found[0], found[1]]);
      soundEngine.pop(soundEnabled);
    }
  };

  const handleManualShuffle = () => {
    if (isPaused || shufflesLeft <= 0) return;
    setBoard((prev) => shuffleRemaining(prev));
    setShufflesLeft((s) => s - 1);
    setSelected(null);
    setHintPair(null);
    soundEngine.click(soundEnabled);
  };

  const polylinePoints = useMemo(() => {
    if (!connectPath) return '';
    return connectPath
      .map((p) => {
        const x = ((p.c + 0.5) / PADDED_C) * 100;
        const y = ((p.r + 0.5) / PADDED_R) * 100;
        return `${x},${y}`;
      })
      .join(' ');
  }, [connectPath]);

  return (
    <div
      className="relative flex flex-col items-center gap-3 w-full max-w-md mx-auto rounded-3xl p-4 overflow-hidden border border-lime-400/35 shadow-[0_18px_50px_rgba(0,0,0,0.6)] select-none"
      style={{
        background:
          'radial-gradient(circle at 25% 20%, #bef264 0%, #65a30d 45%, #365314 100%)',
      }}
    >
      {/* Top Rule Instruction matching Screenshot 2 */}
      <div className="text-center space-y-1 z-10">
        <p className="text-xs sm:text-sm font-extrabold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
          Find two identical tiles to connect with THREE or less straight lines!
        </p>
        <div className="flex items-center justify-center gap-4 text-[11px] font-bold text-lime-100">
          <span>Level {level}</span>
          <span>·</span>
          <span className="font-mono tabular-nums">{timeLeft}s Left</span>
          <span>·</span>
          <span className="font-mono tabular-nums">{remainingTiles} Tiles</span>
        </div>
      </div>

      {/* Main Layout: Rules Legend Left + Padded 8x8 Onet Grid */}
      <div className="w-full flex items-center justify-center gap-3 z-10">
        {/* Compact Rule Diagram matching Screenshot 2 */}
        <div className="hidden sm:flex flex-col gap-2 text-[10px] font-extrabold text-white drop-shadow text-center shrink-0">
          <div className="bg-[#1a2e05]/55 border border-lime-200/30 rounded-xl p-2 w-16">
            <div className="h-1 bg-lime-300 rounded-full my-1.5" />
            <span>1 LINE</span>
          </div>
          <div className="bg-[#1a2e05]/55 border border-lime-200/30 rounded-xl p-2 w-16">
            <div className="h-3 w-8 mx-auto border-r-2 border-t-2 border-lime-300 mb-1" />
            <span>2 LINES</span>
          </div>
          <div className="bg-[#1a2e05]/55 border border-lime-200/30 rounded-xl p-2 w-16">
            <div className="h-3 w-8 mx-auto border-b-2 border-l-2 border-r-2 border-lime-300 mb-1" />
            <span>3 LINES</span>
          </div>
        </div>

        {/* Playable Board with Outer Empty Routing Ring */}
        <div className="relative w-full max-w-[300px] aspect-square bg-[#1a2e05]/35 rounded-2xl p-1 border border-lime-200/25">
          <div className="grid grid-cols-8 grid-rows-8 gap-0.5 w-full h-full">
            {board.map((row, r) =>
              row.map((cell, c) => {
                const isInner = r >= 1 && r <= ROWS && c >= 1 && c <= COLS;
                const isSelected = selected?.r === r && selected?.c === c;
                const isHint =
                  hintPair &&
                  ((hintPair[0].r === r && hintPair[0].c === c) ||
                    (hintPair[1].r === r && hintPair[1].c === c));

                if (!isInner) {
                  return <div key={`${r}-${c}`} className="w-full h-full" />;
                }

                if (!cell) {
                  return (
                    <div
                      key={`${r}-${c}`}
                      className="w-full h-full rounded-md bg-white/[0.06] border border-white/[0.05]"
                    />
                  );
                }

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleTileTap(r, c)}
                    className={`w-full h-full rounded-lg flex items-center justify-center transition-transform cursor-pointer ${
                      isSelected
                        ? 'bg-amber-200/45 ring-2 ring-yellow-300 scale-105'
                        : isHint
                        ? 'bg-emerald-300/40 ring-2 ring-emerald-200'
                        : 'bg-[#f8fafc]/20 hover:bg-white/30 border border-white/25'
                    }`}
                  >
                    {renderGemSvg(cell)}
                  </button>
                );
              })
            )}
          </div>

          {/* Animated Glowing Green Connection Line SVG */}
          {connectPath && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="#bef264"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Hint & Shuffle Controls */}
      <div className="grid grid-cols-2 gap-2.5 w-full max-w-xs z-10">
        <button
          type="button"
          onClick={handleHint}
          className="min-h-[42px] rounded-xl bg-[#1a2e05]/80 hover:bg-[#1a2e05] border border-lime-300/40 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Lightbulb className="w-4 h-4 text-yellow-300" />
          <span>Hint</span>
        </button>
        <button
          type="button"
          onClick={handleManualShuffle}
          disabled={shufflesLeft <= 0}
          className="min-h-[42px] rounded-xl bg-[#1a2e05]/80 hover:bg-[#1a2e05] disabled:opacity-45 border border-lime-300/40 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Shuffle className="w-4 h-4 text-lime-300" />
          <span>Shuffle ({shufflesLeft})</span>
        </button>
      </div>
    </div>
  );
};
