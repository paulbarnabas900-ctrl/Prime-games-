import React, { useEffect, useRef, useState } from 'react';
import { Flame, Fuel } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface GameProps {
  isPaused: boolean;
  soundEnabled: boolean;
  resetSignal: number;
  onScoreChange: (score: number) => void;
  onLevelProgress: (level: number, progressPct: number) => void;
  onGameOver: (finalScore: number) => void;
}

interface Pickup {
  x: number;
  kind: 'coin' | 'fuel';
  taken: boolean;
}

function terrainY(x: number): number {
  const steep = Math.min(1.65, 0.75 + Math.max(0, x) / 3600);
  return (
    210 +
    Math.sin(x * 0.0045) * 44 * steep +
    Math.sin(x * 0.011 + 1.2) * 22 * steep +
    Math.cos(x * 0.0021) * 32
  );
}

export const HillClimbGame: React.FC<GameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fuel, setFuel] = useState(100);
  const [distanceM, setDistanceM] = useState(0);
  const [coins, setCoins] = useState(0);

  const controlsRef = useRef({ gas: false, brake: false });
  const stateRef = useRef({
    x: 120,
    y: terrainY(120) - 24,
    vx: 0,
    vy: 0,
    angle: 0,
    angVel: 0,
    wheelSpin: 0,
    fuel: 100,
    coins: 0,
    maxDist: 0,
    score: 0,
    alive: true,
    paused: false,
    pickups: [] as Pickup[],
    nextSpawnX: 360,
  });

  const callbacksRef = useRef({ onScoreChange, onLevelProgress, onGameOver, soundEnabled });
  callbacksRef.current = { onScoreChange, onLevelProgress, onGameOver, soundEnabled };

  useEffect(() => {
    stateRef.current.paused = isPaused;
  }, [isPaused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') controlsRef.current.gas = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') controlsRef.current.brake = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') controlsRef.current.gas = false;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') controlsRef.current.brake = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    stateRef.current = {
      x: 120,
      y: terrainY(120) - 24,
      vx: 0,
      vy: 0,
      angle: 0,
      angVel: 0,
      wheelSpin: 0,
      fuel: 100,
      coins: 0,
      maxDist: 0,
      score: 0,
      alive: true,
      paused: isPaused,
      pickups: [],
      nextSpawnX: 340,
    };
    setFuel(100);
    setDistanceM(0);
    setCoins(0);
    callbacksRef.current.onScoreChange(0);
    callbacksRef.current.onLevelProgress(1, 0);
  }, [resetSignal, isPaused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const st = stateRef.current;

      if (!st.paused && st.alive) {
        // Spawn coins & fuel cans ahead
        while (st.nextSpawnX < st.x + 1000) {
          const isFuel = Math.floor(st.nextSpawnX / 170) % 5 === 0;
          st.pickups.push({
            x: st.nextSpawnX,
            kind: isFuel ? 'fuel' : 'coin',
            taken: false,
          });
          st.nextSpawnX += isFuel ? 190 : 115;
        }

        const groundHere = terrainY(st.x);
        const slope = (terrainY(st.x + 12) - terrainY(st.x - 12)) / 24;
        const groundAngle = Math.atan(slope);
        const grounded = st.y >= groundHere - 26;

        // Fuel consumption
        st.fuel = Math.max(0, st.fuel - dt * (controlsRef.current.gas ? 6.2 : 2.6));
        if (st.fuel <= 0 && Math.abs(st.vx) < 15) {
          st.alive = false;
          soundEngine.gameOver(callbacksRef.current.soundEnabled);
          callbacksRef.current.onGameOver(st.score);
        }

        // Engine acceleration & brake
        if (grounded && st.fuel > 0) {
          if (controlsRef.current.gas) st.vx += 420 * dt;
          if (controlsRef.current.brake) st.vx -= 340 * dt;
        }
        // Air tilt control for flips & landing
        if (!grounded) {
          if (controlsRef.current.gas) st.angVel -= 2.9 * dt;
          if (controlsRef.current.brake) st.angVel += 2.9 * dt;
        }

        // Gravity, friction & slope pull
        st.vy += 620 * dt;
        st.vx *= grounded ? Math.pow(0.84, dt * 10) : 0.995;
        st.vx = Math.max(-220, Math.min(440, st.vx));
        st.x = Math.max(40, st.x + st.vx * dt);
        st.y += st.vy * dt;
        st.wheelSpin += st.vx * dt * 0.08;

        const newGround = terrainY(st.x);
        if (st.y >= newGround - 24) {
          st.y = newGround - 24;
          st.vy = Math.min(0, st.vy);
          // Match car pitch smoothly to hill angle
          st.angle += (groundAngle - st.angle) * Math.min(1, dt * 12);
          st.angVel *= 0.6;

          // Upside-down crash check
          const normAngle = Math.atan2(Math.sin(st.angle), Math.cos(st.angle));
          if (Math.abs(normAngle) > 2.25) {
            st.alive = false;
            soundEngine.gameOver(callbacksRef.current.soundEnabled);
            callbacksRef.current.onGameOver(st.score);
          }
        } else {
          st.angle += st.angVel * dt;
          st.angVel *= 0.96;
        }

        // Collect pickups
        for (const p of st.pickups) {
          if (p.taken) continue;
          const py = terrainY(p.x) - 26;
          if (Math.hypot(p.x - st.x, py - st.y) < 38) {
            p.taken = true;
            if (p.kind === 'fuel') {
              st.fuel = Math.min(100, st.fuel + 45);
              soundEngine.score(callbacksRef.current.soundEnabled);
            } else {
              st.coins += 1;
              st.score += 100;
              setCoins(st.coins);
              soundEngine.pop(callbacksRef.current.soundEnabled);
            }
          }
        }
        st.pickups = st.pickups.filter((p) => p.x > st.x - 450 && !p.taken);

        const dist = Math.max(st.maxDist, Math.floor((st.x - 120) / 14));
        if (dist > st.maxDist) {
          st.score += (dist - st.maxDist) * 3;
          st.maxDist = dist;
        }

        setFuel(Math.round(st.fuel));
        setDistanceM(st.maxDist);
        callbacksRef.current.onScoreChange(st.score);
        const lv = Math.floor(st.maxDist / 250) + 1;
        callbacksRef.current.onLevelProgress(lv, Math.min(100, Math.round(((st.maxDist % 250) / 250) * 100)));
      }

      // Render Hill Climb Racing World matching Screenshot 10
      const w = canvas.width;
      const h = canvas.height;
      const camX = st.x - w * 0.34;

      // Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#93c5fd');
      skyGrad.addColorStop(1, '#dbeafe');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Soft Clouds
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      [0, 1, 2].forEach((cIdx) => {
        const cx = ((cIdx * 230 - camX * 0.15) % (w + 180) + (w + 180)) % (w + 180) - 90;
        ctx.beginPath();
        ctx.arc(cx, 54 + cIdx * 16, 22, 0, Math.PI * 2);
        ctx.arc(cx + 22, 48 + cIdx * 16, 26, 0, Math.PI * 2);
        ctx.arc(cx + 46, 56 + cIdx * 16, 20, 0, Math.PI * 2);
        ctx.fill();
      });

      // Rolling Green Background Hill
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let sx = 0; sx <= w; sx += 16) {
        ctx.lineTo(sx, terrainY((sx + camX * 0.45) * 0.9) - 24);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Foreground Brown Earth + Grass Top Crust
      ctx.fillStyle = '#78553a';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let sx = 0; sx <= w; sx += 10) {
        ctx.lineTo(sx, terrainY(sx + camX));
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 8;
      ctx.beginPath();
      for (let sx = 0; sx <= w; sx += 10) {
        const ty = terrainY(sx + camX);
        if (sx === 0) ctx.moveTo(sx, ty);
        else ctx.lineTo(sx, ty);
      }
      ctx.stroke();

      // Pickups (100 Coins & Red Fuel Jerrycans)
      for (const p of st.pickups) {
        const px = p.x - camX;
        if (px < -40 || px > w + 40) continue;
        const py = terrainY(p.x) - 26;
        if (p.kind === 'coin') {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(px, py, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ca8a04';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#854d0e';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('100', px, py);
        } else {
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(px - 11, py - 14, 22, 26);
          ctx.strokeStyle = '#fecaca';
          ctx.lineWidth = 2;
          ctx.strokeRect(px - 11, py - 14, 22, 26);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('F', px, py);
        }
      }

      // Red Off-Road 4x4 Jeep + Helmeted Driver
      ctx.save();
      ctx.translate(st.x - camX, st.y);
      ctx.rotate(st.angle);

      // Driver in White Racing Helmet
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-6, -24, 12, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, -28, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, -31, 7, 5);

      // Roll Cage & Red 4x4 Body
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 3;
      ctx.strokeRect(-14, -22, 24, 14);

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(-28, -10, 58, 18, 6);
      ctx.fill();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Exhaust puff when gassing
      if (controlsRef.current.gas && st.fuel > 0) {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(-33, 2, 5 + Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chunky Knobby Off-Road Wheels
      [-18, 19].forEach((wx) => {
        ctx.save();
        ctx.translate(wx, 11);
        ctx.rotate(st.wheelSpin);
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9ca3af';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#374151';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
        ctx.restore();
      });

      ctx.restore();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-2xl mx-auto select-none">
      {/* Hill Climb Racing Viewport matching Screenshot 10 */}
      <div className="relative w-full aspect-[16/9] rounded-3xl overflow-hidden border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.6)] bg-[#93c5fd]">
        <canvas ref={canvasRef} width={640} height={360} className="w-full h-full block" />

        {/* Top-Left Fuel & Coins HUD */}
        <div className="absolute top-3 left-3 flex items-center gap-3 pointer-events-none">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0B0D12]/75 border border-white/20">
            <Fuel className={`w-4 h-4 ${fuel < 25 ? 'text-red-400' : 'text-emerald-400'}`} />
            <div className="w-20 h-2.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  fuel < 25 ? 'bg-red-500' : 'bg-emerald-400'
                }`}
                style={{ width: `${fuel}%` }}
              />
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-xl bg-[#0B0D12]/75 border border-yellow-400/40 font-mono tabular-nums text-xs font-extrabold text-yellow-300">
            {coins * 100} Coins
          </span>
        </div>

        {/* Top-Right Distance */}
        <div className="absolute top-3 right-3 px-3 py-1 rounded-xl bg-[#0B0D12]/75 border border-white/20 font-mono tabular-nums text-xs font-extrabold text-white pointer-events-none">
          {distanceM} m
        </div>
      </div>

      {/* Brake & Gas Pedals */}
      <div className="grid grid-cols-2 gap-3 w-full max-w-md">
        <button
          type="button"
          onPointerDown={() => {
            controlsRef.current.brake = true;
          }}
          onPointerUp={() => {
            controlsRef.current.brake = false;
          }}
          onPointerLeave={() => {
            controlsRef.current.brake = false;
          }}
          className="min-h-[48px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-sm font-extrabold text-white cursor-pointer active:scale-95"
        >
          BRAKE (←)
        </button>

        <button
          type="button"
          onPointerDown={() => {
            controlsRef.current.gas = true;
          }}
          onPointerUp={() => {
            controlsRef.current.gas = false;
          }}
          onPointerLeave={() => {
            controlsRef.current.gas = false;
          }}
          className="min-h-[48px] rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-sm font-extrabold text-[#0B0D12] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
        >
          <Flame className="w-4 h-4 fill-current" />
          <span>GAS (→)</span>
        </button>
      </div>
    </div>
  );
};
