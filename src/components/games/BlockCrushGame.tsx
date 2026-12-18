import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, Sparkles } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface MiniGameProps {
  isPaused: boolean;
  soundEnabled: boolean;
  resetSignal: number;
  onScoreChange: (score: number) => void;
  onLevelProgress: (level: number, progressPct: number) => void;
  onGameOver: (finalScore: number) => void;
}

interface JewelTheme {
  base: string;
  light: string;
  dark: string;
  rim: string;
  isDiamond?: boolean;
}

interface PieceShape {
  id: string;
  cells: [number, number][];
  theme: JewelTheme;
}

const JEWEL_THEMES: JewelTheme[] = [
  { base: '#FF781F', light: '#FFB370', dark: '#C24900', rim: '#FFE0C2' },
  { base: '#22C55E', light: '#86EFAC', dark: '#15803D', rim: '#DCFCE7' },
  { base: '#38BDF8', light: '#BAE6FD', dark: '#0369A1', rim: '#E0F2FE', isDiamond: true },
  { base: '#A855F7', light: '#E9D5FF', dark: '#6B21A8', rim: '#F3E8FF' },
  { base: '#F59E0B', light: '#FDE68A', dark: '#B45309', rim: '#FEF3C7' },
  { base: '#EC4899', light: '#FBCFE8', dark: '#9D174D', rim: '#FCE7F3' },
];

const SHAPES: [number, number][][] = [
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
];

const GRID_SIZE = 8;

function randomPiece(index: number): PieceShape {
  const cells = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const theme = JEWEL_THEMES[Math.floor(Math.random() * JEWEL_THEMES.length)];
  return {
    cells,
    theme,
    id: `p-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
  };
}

function createSeededGrid(): (JewelTheme | null)[][] {
  const grid: (JewelTheme | null)[][] = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  );
  const diamondTheme: JewelTheme = {
    base: '#38BDF8',
    light: '#E0F2FE',
    dark: '#0284C7',
    rim: '#F5D08A',
    isDiamond: true,
  };
  for (let c = 0; c < GRID_SIZE; c++) {
    if (c !== 3) grid[4][c] = diamondTheme;
  }
  return grid;
}

function canPlace(grid: (JewelTheme | null)[][], piece: PieceShape, row: number, col: number): boolean {
  return piece.cells.every(([dr, dc]) => {
    const r = row + dr;
    const c = col + dc;
    return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE && grid[r][c] === null;
  });
}

function anyMoveExists(grid: (JewelTheme | null)[][], tray: (PieceShape | null)[]): boolean {
  const available = tray.filter((p): p is PieceShape => p !== null);
  if (available.length === 0) return true;
  for (const piece of available) {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (canPlace(grid, piece, r, c)) return true;
      }
    }
  }
  return false;
}

export const BlockCrushGame: React.FC<MiniGameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const [grid, setGrid] = useState<(JewelTheme | null)[][]>(() => createSeededGrid());
  const [tray, setTray] = useState<(PieceShape | null)[]>(() => [
    randomPiece(0),
    randomPiece(1),
    randomPiece(2),
  ]);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [swapsLeft, setSwapsLeft] = useState(2);
  const [clearingFlash, setClearingFlash] = useState<Set<string>>(new Set());
  const [floatingNotice, setFloatingNotice] = useState<string | null>(null);

  const resetBoard = useCallback(() => {
    setGrid(createSeededGrid());
    setTray([randomPiece(0), randomPiece(1), randomPiece(2)]);
    setSelectedIdx(0);
    setHoverCell(null);
    setScore(0);
    setCombo(0);
    setSwapsLeft(2);
    setClearingFlash(new Set());
    setFloatingNotice(null);
    onScoreChange(0);
    onLevelProgress(1, 0);
  }, [onLevelProgress, onScoreChange]);

  useEffect(() => {
    resetBoard();
  }, [resetSignal, resetBoard]);

  const selectedPiece = tray[selectedIdx] ?? null;

  const handleSwapTray = () => {
    if (isPaused || swapsLeft <= 0) return;
    soundEngine.click(soundEnabled);
    setSwapsLeft((s) => s - 1);
    setTray([randomPiece(0), randomPiece(1), randomPiece(2)]);
    setSelectedIdx(0);
  };

  const handleCellClick = (row: number, col: number) => {
    if (isPaused || !selectedPiece) return;
    if (!canPlace(grid, selectedPiece, row, col)) return;

    const nextGrid = grid.map((r) => [...r]);
    selectedPiece.cells.forEach(([dr, dc]) => {
      nextGrid[row + dr][col + dc] = selectedPiece.theme;
    });

    const fullRows: number[] = [];
    const fullCols: number[] = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      if (nextGrid[r].every((cell) => cell !== null)) fullRows.push(r);
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      if (nextGrid.every((r) => r[c] !== null)) fullCols.push(c);
    }

    const linesCleared = fullRows.length + fullCols.length;
    const flashKeys = new Set<string>();
    fullRows.forEach((r) => {
      for (let c = 0; c < GRID_SIZE; c++) {
        flashKeys.add(`${r}-${c}`);
        nextGrid[r][c] = null;
      }
    });
    fullCols.forEach((c) => {
      for (let r = 0; r < GRID_SIZE; r++) {
        flashKeys.add(`${r}-${c}`);
        nextGrid[r][c] = null;
      }
    });

    const nextCombo = linesCleared > 0 ? combo + 1 : 0;
    const linePoints = linesCleared * 110 + (linesCleared > 1 ? linesCleared * 65 : 0);
    const comboBonus = nextCombo > 1 && linesCleared > 0 ? nextCombo * 40 : 0;
    const earned = selectedPiece.cells.length * 10 + linePoints + comboBonus;
    const nextScore = score + earned;

    if (linesCleared > 0) {
      soundEngine.match(soundEnabled);
      setClearingFlash(flashKeys);
      setFloatingNotice(
        linesCleared > 1
          ? `MEGA CLEAR x${linesCleared} +${earned}`
          : nextCombo > 1
            ? `STREAK x${nextCombo} +${earned}`
            : `LINE CLEAR +${earned}`
      );
      setTimeout(() => {
        setClearingFlash(new Set());
      }, 260);
      setTimeout(() => setFloatingNotice(null), 950);
    } else {
      soundEngine.pop(soundEnabled);
    }

    let nextTray = tray.map((p, idx) => (idx === selectedIdx ? null : p));
    if (nextTray.every((p) => p === null)) {
      nextTray = [randomPiece(0), randomPiece(1), randomPiece(2)];
    }

    const nextSelected = nextTray.findIndex((p) => p !== null);

    setGrid(nextGrid);
    setTray(nextTray);
    setSelectedIdx(nextSelected >= 0 ? nextSelected : 0);
    setScore(nextScore);
    setCombo(nextCombo);
    onScoreChange(nextScore);

    const level = Math.floor(nextScore / 350) + 1;
    const pct = Math.min(100, Math.round(((nextScore % 350) / 350) * 100));
    onLevelProgress(level, pct);

    if (!anyMoveExists(nextGrid, nextTray)) {
      soundEngine.gameOver(soundEnabled);
      onGameOver(nextScore);
    }
  };

  // Compute live placement preview + predicted clearing lines
  const previewSet = new Set<string>();
  const predictedClearRows = new Set<number>();
  const predictedClearCols = new Set<number>();

  if (selectedPiece && hoverCell && !isPaused) {
    if (canPlace(grid, selectedPiece, hoverCell[0], hoverCell[1])) {
      selectedPiece.cells.forEach(([dr, dc]) => {
        previewSet.add(`${hoverCell[0] + dr}-${hoverCell[1] + dc}`);
      });

      for (let r = 0; r < GRID_SIZE; r++) {
        let full = true;
        for (let c = 0; c < GRID_SIZE; c++) {
          if (grid[r][c] === null && !previewSet.has(`${r}-${c}`)) {
            full = false;
            break;
          }
        }
        if (full) predictedClearRows.add(r);
      }

      for (let c = 0; c < GRID_SIZE; c++) {
        let full = true;
        for (let r = 0; r < GRID_SIZE; r++) {
          if (grid[r][c] === null && !previewSet.has(`${r}-${c}`)) {
            full = false;
            break;
          }
        }
        if (full) predictedClearCols.add(c);
      }
    }
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 w-full max-w-md mx-auto select-none">
      {/* Top Floating Jewel Status */}
      <div className="relative w-full max-w-[356px] flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-xs text-[#A0A5B1]">
          <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
          <span>Snap jewel clusters to complete rows or columns</span>
        </div>
        {combo > 1 && (
          <span className="font-mono tabular-nums text-xs font-bold text-[#FF781F]">
            x{combo} Streak
          </span>
        )}
      </div>

      {/* Royal Sapphire Beveled Board Frame */}
      <div className="relative p-2.5 rounded-3xl bg-gradient-to-b from-[#334E88] to-[#21335E] shadow-[0_18px_50px_rgba(0,0,0,0.65)] border border-white/15 w-full max-w-[356px]">
        {floatingNotice && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-[#FF781F] text-[#0B0D12] font-display font-bold text-xs shadow-lg whitespace-nowrap">
            {floatingNotice}
          </div>
        )}

        <div
          className="grid grid-cols-8 gap-1.5 p-2 rounded-2xl bg-[#182039] shadow-inner aspect-square"
          onMouseLeave={() => setHoverCell(null)}
        >
          {grid.map((rowArr, r) =>
            rowArr.map((cellTheme, c) => {
              const key = `${r}-${c}`;
              const isPreview = previewSet.has(key);
              const willClear = predictedClearRows.has(r) || predictedClearCols.has(c);
              const isFlashing = clearingFlash.has(key);
              const activeTheme = cellTheme ?? (isPreview && selectedPiece ? selectedPiece.theme : null);

              return (
                <button
                  key={key}
                  type="button"
                  disabled={isPaused}
                  onMouseEnter={() => setHoverCell([r, c])}
                  onClick={() => handleCellClick(r, c)}
                  aria-label={`Grid cell row ${r + 1} column ${c + 1}`}
                  className={`relative w-full h-full rounded-[6px] transition-all duration-100 cursor-pointer overflow-hidden ${
                    isFlashing
                      ? 'bg-white scale-110 shadow-[0_0_16px_#fff]'
                      : activeTheme
                        ? isPreview
                          ? 'opacity-75 scale-[0.96]'
                          : 'scale-100'
                        : 'bg-[#202946] shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)] hover:bg-[#273357]'
                  } ${willClear ? 'ring-2 ring-[#FACC15]' : ''}`}
                >
                  {activeTheme && !isFlashing && <JewelTile theme={activeTheme} />}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Tray + Swap Action */}
      <div className="w-full max-w-[356px] space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            disabled={isPaused || swapsLeft <= 0}
            onClick={handleSwapTray}
            className="px-3 py-1.5 rounded-xl bg-[#1D253E] hover:bg-[#273254] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>Refresh Shapes</span>
            <span className="font-mono tabular-nums text-[#FF781F]">({swapsLeft})</span>
          </button>

          <span className="text-[11px] text-[#A0A5B1]">Tap shape, then tap board</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {tray.map((piece, idx) => {
            const isSelected = idx === selectedIdx && piece !== null;
            return (
              <button
                key={piece ? piece.id : `empty-${idx}`}
                type="button"
                disabled={!piece || isPaused}
                onClick={() => {
                  if (!piece) return;
                  soundEngine.click(soundEnabled);
                  setSelectedIdx(idx);
                }}
                className={`h-24 rounded-2xl border flex items-center justify-center transition-all cursor-pointer ${
                  !piece
                    ? 'bg-[#131829]/40 border-white/[0.04] opacity-25 cursor-default'
                    : isSelected
                      ? 'bg-[#253257] border-[#FF781F] shadow-[0_0_20px_rgba(255,120,31,0.22)] scale-[1.03]'
                      : 'bg-[#192036] border-white/[0.08] hover:border-white/20'
                }`}
              >
                {piece && <MiniPiecePreview piece={piece} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

function JewelTile({ theme }: { theme: JewelTheme }) {
  return (
    <div
      className="w-full h-full relative rounded-[5px]"
      style={{
        background: `linear-gradient(135deg, ${theme.light} 0%, ${theme.base} 48%, ${theme.dark} 100%)`,
        boxShadow: `inset 0 2px 2px rgba(255,255,255,0.45), inset 0 -2px 3px rgba(0,0,0,0.4)`,
        border: `1.5px solid ${theme.rim}`,
      }}
    >
      <div className="absolute inset-[22%] rounded-[2px] bg-white/20 rotate-45 pointer-events-none" />
    </div>
  );
}

function MiniPiecePreview({ piece }: { piece: PieceShape }) {
  const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
  const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;
  const set = new Set(piece.cells.map(([r, c]) => `${r}-${c}`));

  return (
    <div
      className="grid gap-1"
      style={{
        gridTemplateRows: `repeat(${maxR}, 16px)`,
        gridTemplateColumns: `repeat(${maxC}, 16px)`,
      }}
    >
      {Array.from({ length: maxR }).map((_, r) =>
        Array.from({ length: maxC }).map((__, c) => (
          <div key={`${r}-${c}`} className="w-4 h-4">
            {set.has(`${r}-${c}`) && <JewelTile theme={piece.theme} />}
          </div>
        ))
      )}
    </div>
  );
}
