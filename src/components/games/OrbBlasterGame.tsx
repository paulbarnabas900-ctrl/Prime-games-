import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, RefreshCw, Sparkles } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface MiniGameProps {
  isPaused: boolean;
  soundEnabled: boolean;
  resetSignal: number;
  onScoreChange: (score: number) => void;
  onLevelProgress: (level: number, progressPct: number) => void;
  onGameOver: (finalScore: number) => void;
}

interface OrbCell {
  color: string;
  isStar?: boolean;
}

interface FlyingOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  power?: 'rainbow' | 'blast';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

interface FallingOrb {
  x: number;
  y: number;
  vy: number;
  color: string;
}

const ORB_COLORS = ['#FF5A2A', '#EC4899', '#A855F7', '#38BDF8', '#22C55E'];
const COLS = 9;
const ROWS = 10;
const RADIUS = 16;
const CANVAS_W = 340;
const CANVAS_H = 430;
const LAUNCH_Y = CANVAS_H - 48;

function createInitialBoard(): (OrbCell | null)[][] {
  const board: (OrbCell | null)[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => null)
  );
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < COLS; c++) {
      if (r === 4 && (c === 0 || c === COLS - 1)) continue;
      const color = ORB_COLORS[(r + Math.floor(c / 2)) % 4];
      const isStar = r === 2 && (c === 2 || c === 6);
      board[r][c] = { color, isStar };
    }
  }
  return board;
}

function getCellCenter(r: number, c: number) {
  const offsetX = r % 2 === 1 ? RADIUS + 1 : 0;
  const x = 24 + c * (RADIUS * 2 + 2) + offsetX;
  const y = 26 + r * (RADIUS * 1.78);
  return { x, y };
}

function getNeighbors(r: number, c: number): [number, number][] {
  const odd = r % 2 === 1;
  const deltas: [number, number][] = odd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];
  return deltas
    .map(([dr, dc]) => [r + dr, c + dc] as [number, number])
    .filter(([nr, nc]) => nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS);
}

export const OrbBlasterGame: React.FC<MiniGameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardRef = useRef<(OrbCell | null)[][]>(createInitialBoard());
  const flyingRef = useRef<FlyingOrb | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const fallingRef = useRef<FallingOrb[]>([]);
  const aimAngleRef = useRef<number>(-Math.PI / 2);
  const currentColorRef = useRef<string>(ORB_COLORS[0]);
  const nextColorRef = useRef<string>(ORB_COLORS[1]);
  const activePowerRef = useRef<'rainbow' | 'blast' | null>(null);
  const scoreRef = useRef<number>(0);
  const shotsRef = useRef<number>(0);

  const [shotsLeft, setShotsLeft] = useState(28);
  const [rainbowCharges, setRainbowCharges] = useState(1);
  const [blastCharges, setBlastCharges] = useState(1);
  const [armedPower, setArmedPower] = useState<'rainbow' | 'blast' | null>(null);

  const pickColorFromBoard = useCallback(() => {
    const present = new Set<string>();
    boardRef.current.forEach((row) =>
      row.forEach((cell) => {
        if (cell) present.add(cell.color);
      })
    );
    const pool = present.size > 0 ? Array.from(present) : ORB_COLORS;
    return pool[Math.floor(Math.random() * pool.length)];
  }, []);

  const spawnBurst = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 2.8;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 1,
      });
    }
  };

  const resetGame = useCallback(() => {
    boardRef.current = createInitialBoard();
    flyingRef.current = null;
    particlesRef.current = [];
    fallingRef.current = [];
    aimAngleRef.current = -Math.PI / 2;
    scoreRef.current = 0;
    shotsRef.current = 0;
    currentColorRef.current = ORB_COLORS[0];
    nextColorRef.current = ORB_COLORS[1];
    activePowerRef.current = null;
    setShotsLeft(28);
    setRainbowCharges(1);
    setBlastCharges(1);
    setArmedPower(null);
    onScoreChange(0);
    onLevelProgress(1, 0);
  }, [onLevelProgress, onScoreChange]);

  useEffect(() => {
    resetGame();
  }, [resetSignal, resetGame]);

  const handleSwapOrb = useCallback(() => {
    if (isPaused || flyingRef.current) return;
    const tmp = currentColorRef.current;
    currentColorRef.current = nextColorRef.current;
    nextColorRef.current = tmp;
    soundEngine.click(soundEnabled);
  }, [isPaused, soundEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleSwapOrb();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSwapOrb]);

  const snapFlyingOrb = useCallback(
    (orb: FlyingOrb) => {
      const board = boardRef.current;
      let bestR = 0;
      let bestC = 0;
      let bestDist = Infinity;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (board[r][c] !== null) continue;
          const center = getCellCenter(r, c);
          const d = Math.hypot(center.x - orb.x, center.y - orb.y);
          if (d < bestDist) {
            bestDist = d;
            bestR = r;
            bestC = c;
          }
        }
      }

      let gained = 10;
      let poppedCount = 0;

      if (orb.power === 'blast') {
        const targets: [number, number][] = [[bestR, bestC], ...getNeighbors(bestR, bestC)];
        targets.forEach(([tr, tc]) => {
          const cell = board[tr][tc];
          if (cell) {
            const cPos = getCellCenter(tr, tc);
            spawnBurst(cPos.x, cPos.y, cell.color, 10);
            gained += cell.isStar ? 120 : 40;
            board[tr][tc] = null;
            poppedCount++;
          }
        });
        const center = getCellCenter(bestR, bestC);
        spawnBurst(center.x, center.y, '#FF781F', 14);
        soundEngine.match(soundEnabled);
      } else {
        let matchColor = orb.color;
        if (orb.power === 'rainbow') {
          const neighborCell = getNeighbors(bestR, bestC)
            .map(([nr, nc]) => board[nr][nc])
            .find((cell): cell is OrbCell => cell !== null);
          if (neighborCell) matchColor = neighborCell.color;
        }

        board[bestR][bestC] = { color: matchColor };

        const visited = new Set<string>();
        const queue: [number, number][] = [[bestR, bestC]];
        const cluster: [number, number][] = [];

        while (queue.length > 0) {
          const [r, c] = queue.shift()!;
          const key = `${r}-${c}`;
          if (visited.has(key)) continue;
          visited.add(key);
          const cell = board[r][c];
          if (cell && cell.color === matchColor) {
            cluster.push([r, c]);
            getNeighbors(r, c).forEach(([nr, nc]) => {
              const nCell = board[nr][nc];
              if (!visited.has(`${nr}-${nc}`) && nCell && nCell.color === matchColor) {
                queue.push([nr, nc]);
              }
            });
          }
        }

        if (cluster.length >= 3) {
          cluster.forEach(([r, c]) => {
            const cell = board[r][c];
            if (cell) {
              const cPos = getCellCenter(r, c);
              spawnBurst(cPos.x, cPos.y, cell.color, 8);
              gained += cell.isStar ? 140 : 40;
            }
            board[r][c] = null;
          });
          poppedCount = cluster.length;
          soundEngine.match(soundEnabled);
        } else {
          soundEngine.pop(soundEnabled);
        }
      }

      // Drop floating unanchored orbs
      if (poppedCount > 0) {
        const anchored = new Set<string>();
        const anchorQueue: [number, number][] = [];
        for (let c = 0; c < COLS; c++) {
          if (board[0][c] !== null) {
            anchored.add(`0-${c}`);
            anchorQueue.push([0, c]);
          }
        }
        while (anchorQueue.length > 0) {
          const [ar, ac] = anchorQueue.shift()!;
          getNeighbors(ar, ac).forEach(([nr, nc]) => {
            if (board[nr][nc] !== null && !anchored.has(`${nr}-${nc}`)) {
              anchored.add(`${nr}-${nc}`);
              anchorQueue.push([nr, nc]);
            }
          });
        }

        let dropped = 0;
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const cell = board[r][c];
            if (cell !== null && !anchored.has(`${r}-${c}`)) {
              const pos = getCellCenter(r, c);
              fallingRef.current.push({ x: pos.x, y: pos.y, vy: 2, color: cell.color });
              gained += cell.isStar ? 140 : 55;
              board[r][c] = null;
              dropped++;
            }
          }
        }
        if (dropped >= 3) {
          setRainbowCharges((c) => Math.min(3, c + 1));
        }
      }

      scoreRef.current += gained;
      onScoreChange(scoreRef.current);

      const remainingOrbs = board.flat().filter(Boolean).length;
      if (remainingOrbs === 0) {
        boardRef.current = createInitialBoard();
        shotsRef.current = 0;
        setShotsLeft(28);
        setBlastCharges((b) => Math.min(3, b + 1));
        soundEngine.score(soundEnabled);
      } else {
        shotsRef.current += 1;
        const left = Math.max(0, 28 - shotsRef.current);
        setShotsLeft(left);
        if (left === 0 || bestR >= ROWS - 1) {
          soundEngine.gameOver(soundEnabled);
          onGameOver(scoreRef.current);
        }
      }

      const level = Math.floor(scoreRef.current / 400) + 1;
      const pct = Math.min(100, Math.round(((scoreRef.current % 400) / 400) * 100));
      onLevelProgress(level, pct);

      currentColorRef.current = nextColorRef.current;
      nextColorRef.current = pickColorFromBoard();
      activePowerRef.current = null;
      setArmedPower(null);
      flyingRef.current = null;
    },
    [onGameOver, onLevelProgress, onScoreChange, pickColorFromBoard, soundEnabled]
  );

  useEffect(() => {
    let animId = 0;
    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (!isPaused && flyingRef.current) {
        const orb = flyingRef.current;
        orb.x += orb.vx;
        orb.y += orb.vy;

        if (orb.x <= RADIUS + 6) {
          orb.x = RADIUS + 6;
          orb.vx *= -1;
        } else if (orb.x >= CANVAS_W - RADIUS - 6) {
          orb.x = CANVAS_W - RADIUS - 6;
          orb.vx *= -1;
        }

        let hit = orb.y <= RADIUS + 10;
        if (!hit) {
          for (let r = 0; r < ROWS && !hit; r++) {
            for (let c = 0; c < COLS && !hit; c++) {
              if (boardRef.current[r][c] === null) continue;
              const center = getCellCenter(r, c);
              if (Math.hypot(center.x - orb.x, center.y - orb.y) <= RADIUS * 1.84) {
                hit = true;
              }
            }
          }
        }
        if (hit) snapFlyingOrb(orb);
      }

      // Twilight Sky Gradient
      const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      sky.addColorStop(0, '#1C1440');
      sky.addColorStop(0.55, '#342469');
      sky.addColorStop(1, '#583B8E');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Crescent Moon & Stars
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      [
        [35, 290],
        [75, 250],
        [285, 275],
        [310, 240],
        [150, 260],
      ].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.save();
      ctx.fillStyle = 'rgba(255, 232, 180, 0.18)';
      ctx.beginPath();
      ctx.arc(245, 295, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#47307A';
      ctx.beginPath();
      ctx.arc(255, 290, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Mountain Ridge Silhouettes
      ctx.fillStyle = '#2A1D54';
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H);
      ctx.lineTo(0, 355);
      ctx.lineTo(75, 325);
      ctx.lineTo(155, 360);
      ctx.lineTo(240, 318);
      ctx.lineTo(CANVAS_W, 350);
      ctx.lineTo(CANVAS_W, CANVAS_H);
      ctx.closePath();
      ctx.fill();

      // Grid Orbs
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = boardRef.current[r][c];
          if (!cell) continue;
          const { x, y } = getCellCenter(r, c);
          drawGlossyOrb(ctx, x, y, RADIUS - 1, cell.color, cell.isStar);
        }
      }

      // Falling Orbs
      fallingRef.current = fallingRef.current.filter((fo) => {
        fo.y += fo.vy;
        fo.vy += 0.35;
        drawGlossyOrb(ctx, fo.x, fo.y, RADIUS - 2, fo.color);
        return fo.y < CANVAS_H + 30;
      });

      // Pop Particles
      particlesRef.current = particlesRef.current.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.045;
        if (p.life <= 0) return false;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        return true;
      });

      // Bouncing Trajectory Preview
      const originX = CANVAS_W / 2;
      let tx = originX;
      let ty = LAUNCH_Y;
      let dvx = Math.cos(aimAngleRef.current);
      const dvy = Math.sin(aimAngleRef.current);
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let step = 0; step < 18; step++) {
        tx += dvx * 13;
        ty += dvy * 13;
        if (tx <= RADIUS + 6) {
          tx = RADIUS + 6 + (RADIUS + 6 - tx);
          dvx *= -1;
        } else if (tx >= CANVAS_W - RADIUS - 6) {
          tx = CANVAS_W - RADIUS - 6 - (tx - (CANVAS_W - RADIUS - 6));
          dvx *= -1;
        }
        if (ty < 30) break;
        ctx.beginPath();
        ctx.arc(tx, ty, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Launcher Ring + Next Orb + Shot Counter
      ctx.save();
      ctx.strokeStyle = 'rgba(130, 220, 255, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(originX, LAUNCH_Y + 6, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (activePowerRef.current === 'rainbow') {
        drawRainbowOrb(ctx, originX, LAUNCH_Y, RADIUS);
      } else if (activePowerRef.current === 'blast') {
        drawGlossyOrb(ctx, originX, LAUNCH_Y, RADIUS, '#FF781F', true);
      } else {
        drawGlossyOrb(ctx, originX, LAUNCH_Y, RADIUS, currentColorRef.current);
      }

      drawGlossyOrb(ctx, originX + 34, LAUNCH_Y + 20, RADIUS * 0.72, nextColorRef.current);

      // Shot counter inside launcher ring
      ctx.fillStyle = '#4ADE80';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(shotsLeft), originX, LAUNCH_Y + 28);

      // Flying orb
      if (flyingRef.current) {
        const fo = flyingRef.current;
        if (fo.power === 'rainbow') {
          drawRainbowOrb(ctx, fo.x, fo.y, RADIUS - 1);
        } else {
          drawGlossyOrb(ctx, fo.x, fo.y, RADIUS - 1, fo.color, fo.power === 'blast');
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [isPaused, shotsLeft, snapFlyingOrb]);

  const updateAimFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) * CANVAS_W) / rect.width;
    const py = ((clientY - rect.top) * CANVAS_H) / rect.height;
    const dx = px - CANVAS_W / 2;
    const dy = Math.min(-28, py - LAUNCH_Y);
    aimAngleRef.current = Math.atan2(dy, dx);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPaused || flyingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) * CANVAS_W) / rect.width;
    const py = ((e.clientY - rect.top) * CANVAS_H) / rect.height;

    // Click near launcher ring swaps current & next orb
    if (Math.hypot(px - CANVAS_W / 2, py - (LAUNCH_Y + 12)) < 44) {
      handleSwapOrb();
      return;
    }

    updateAimFromPointer(e.clientX, e.clientY);
    const speed = 10.5;
    const power = activePowerRef.current ?? undefined;
    if (power === 'rainbow') setRainbowCharges((c) => Math.max(0, c - 1));
    if (power === 'blast') setBlastCharges((c) => Math.max(0, c - 1));

    flyingRef.current = {
      x: CANVAS_W / 2,
      y: LAUNCH_Y,
      vx: Math.cos(aimAngleRef.current) * speed,
      vy: Math.sin(aimAngleRef.current) * speed,
      color: currentColorRef.current,
      power,
    };
  };

  const togglePower = (kind: 'rainbow' | 'blast') => {
    if (isPaused || flyingRef.current) return;
    if (kind === 'rainbow' && rainbowCharges <= 0) return;
    if (kind === 'blast' && blastCharges <= 0) return;
    const next = armedPower === kind ? null : kind;
    activePowerRef.current = next;
    setArmedPower(next);
    soundEngine.click(soundEnabled);
  };

  return (
    <div className="flex flex-col items-center gap-3 select-none">
      <div className="w-full max-w-[340px] flex items-center justify-between text-xs text-[#A0A5B1]">
        <span>Aim &amp; tap to fire · Tap ring to swap</span>
        <span className="font-mono tabular-nums text-white">{shotsLeft} shots</span>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        onMouseMove={(e) => updateAimFromPointer(e.clientX, e.clientY)}
        onClick={handleCanvasClick}
        className="w-full max-w-[340px] rounded-3xl border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.65)] cursor-crosshair touch-none"
      />

      {/* Power-up Bar */}
      <div className="grid grid-cols-3 gap-2 w-full max-w-[340px]">
        <button
          type="button"
          disabled={isPaused}
          onClick={handleSwapOrb}
          className="h-11 rounded-xl bg-[#1C2134] hover:bg-[#252C44] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
          <span>Swap</span>
        </button>

        <button
          type="button"
          disabled={isPaused || rainbowCharges <= 0}
          onClick={() => togglePower('rainbow')}
          className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${
            armedPower === 'rainbow'
              ? 'bg-[#A855F7]/25 border-[#A855F7] text-white'
              : 'bg-[#1C2134] hover:bg-[#252C44] border-white/10 text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#F472B6]" aria-hidden="true" />
          <span>Wild ({rainbowCharges})</span>
        </button>

        <button
          type="button"
          disabled={isPaused || blastCharges <= 0}
          onClick={() => togglePower('blast')}
          className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${
            armedPower === 'blast'
              ? 'bg-[#FF781F]/25 border-[#FF781F] text-white'
              : 'bg-[#1C2134] hover:bg-[#252C44] border-white/10 text-white'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-[#FF781F]" aria-hidden="true" />
          <span>Blast ({blastCharges})</span>
        </button>
      </div>
    </div>
  );
};

function drawGlossyOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  isStar?: boolean
) {
  ctx.save();
  const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.35, r * 0.12, x, y, r);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.26, color);
  grad.addColorStop(0.88, color);
  grad.addColorStop(1, 'rgba(10, 12, 24, 0.85)');

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Inner top-left specular crescent
  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.34, r * 0.34, r * 0.18, -0.55, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();

  if (isStar) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawRainbowOrb(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  grad.addColorStop(0, '#F43F5E');
  grad.addColorStop(0.35, '#FACC15');
  grad.addColorStop(0.7, '#22C55E');
  grad.addColorStop(1, '#38BDF8');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
}
