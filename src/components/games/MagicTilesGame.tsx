import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Music } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface GameProps {
  isPaused: boolean;
  soundEnabled: boolean;
  resetSignal: number;
  onScoreChange: (score: number) => void;
  onLevelProgress: (level: number, progressPct: number) => void;
  onGameOver: (finalScore: number) => void;
}

interface PianoTile {
  id: number;
  lane: number; // 0..3
  y: number; // 0..100+ percentage
  freq: number;
  hit: boolean;
}

// Ode to Joy + Für Elise melody notes in Hz
const MELODY_NOTES = [
  329.63, 329.63, 349.23, 392.0, 392.0, 349.23, 329.63, 293.66,
  261.63, 261.63, 293.66, 329.63, 329.63, 293.66, 293.66,
  329.63, 329.63, 349.23, 392.0, 392.0, 349.23, 329.63, 293.66,
  261.63, 261.63, 293.66, 329.63, 293.66, 261.63, 261.63,
];

const LANE_KEYS = ['D', 'F', 'J', 'K'];

export const MagicTilesGame: React.FC<GameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const [tiles, setTiles] = useState<PianoTile[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [judgment, setJudgment] = useState<string>('TAP TILES TO PLAY');
  const [started, setStarted] = useState(false);

  const stateRef = useRef({
    tiles: [] as PianoTile[],
    nextId: 1,
    noteIndex: 0,
    lastLane: -1,
    spawnAccum: 0,
    speed: 44, // % per second
    score: 0,
    combo: 0,
    alive: true,
    started: false,
    paused: false,
  });

  const callbacksRef = useRef({ onScoreChange, onLevelProgress, onGameOver, soundEnabled });
  callbacksRef.current = { onScoreChange, onLevelProgress, onGameOver, soundEnabled };

  useEffect(() => {
    stateRef.current.paused = isPaused;
  }, [isPaused]);

  const spawnTile = useCallback(() => {
    const st = stateRef.current;
    let lane = Math.floor(Math.random() * 4);
    if (lane === st.lastLane) lane = (lane + 1) % 4;
    st.lastLane = lane;
    const freq = MELODY_NOTES[st.noteIndex % MELODY_NOTES.length];
    st.noteIndex += 1;

    st.tiles.push({
      id: st.nextId++,
      lane,
      y: -22,
      freq,
      hit: false,
    });
  }, []);

  useEffect(() => {
    stateRef.current = {
      tiles: [],
      nextId: 1,
      noteIndex: 0,
      lastLane: -1,
      spawnAccum: 0,
      speed: 44,
      score: 0,
      combo: 0,
      alive: true,
      started: false,
      paused: isPaused,
    };
    setTiles([]);
    setScore(0);
    setCombo(0);
    setJudgment('TAP TILES TO PLAY');
    setStarted(false);
    callbacksRef.current.onScoreChange(0);
    callbacksRef.current.onLevelProgress(1, 0);
  }, [resetSignal, isPaused]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;

      if (st.started && !st.paused && st.alive) {
        st.speed = Math.min(84, st.speed + dt * 1.15);
        st.spawnAccum += st.speed * dt;
        if (st.spawnAccum >= 26) {
          st.spawnAccum = 0;
          spawnTile();
        }

        for (let i = st.tiles.length - 1; i >= 0; i--) {
          const tile = st.tiles[i];
          tile.y += st.speed * dt;
          if (!tile.hit && tile.y > 100) {
            st.alive = false;
            setJudgment('MISSED TILE!');
            soundEngine.gameOver(callbacksRef.current.soundEnabled);
            callbacksRef.current.onGameOver(st.score);
            break;
          }
          if (tile.y > 125) {
            st.tiles.splice(i, 1);
          }
        }
        setTiles([...st.tiles]);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [spawnTile]);

  const hitLane = useCallback((laneIndex: number, targetTileId?: number) => {
    const st = stateRef.current;
    if (st.paused || !st.alive) return;

    if (!st.started) {
      st.started = true;
      setStarted(true);
    }

    const candidates = st.tiles
      .filter((t) => !t.hit && t.lane === laneIndex && (targetTileId ? t.id === targetTileId : t.y > 28))
      .sort((a, b) => b.y - a.y);

    const hitTile = candidates[0];
    if (!hitTile) {
      if (st.tiles.some((t) => !t.hit)) {
        st.combo = 0;
        setCombo(0);
        setJudgment('WRONG LANE');
        soundEngine.click(callbacksRef.current.soundEnabled);
      } else {
        spawnTile();
      }
      return;
    }

    hitTile.hit = true;
    soundEngine.piano(hitTile.freq, callbacksRef.current.soundEnabled);

    const isPerfect = hitTile.y >= 54 && hitTile.y <= 88;
    st.combo += 1;
    const pts = (isPerfect ? 25 : 15) + Math.min(25, st.combo);
    st.score += pts;

    setCombo(st.combo);
    setScore(st.score);
    setJudgment(isPerfect ? 'PERFECT!' : 'GREAT!');
    setTiles([...st.tiles]);

    callbacksRef.current.onScoreChange(st.score);
    const lv = Math.floor(st.score / 500) + 1;
    callbacksRef.current.onLevelProgress(lv, Math.min(100, Math.round(((st.score % 500) / 500) * 100)));
  }, [spawnTile]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toUpperCase();
      const idx = LANE_KEYS.indexOf(k);
      if (idx !== -1) hitLane(idx);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hitLane]);

  const handleStartButton = () => {
    const st = stateRef.current;
    if (!st.started) {
      st.started = true;
      setStarted(true);
      spawnTile();
      setJudgment('PLAYING ODE TO JOY');
      soundEngine.piano(MELODY_NOTES[0], soundEnabled);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-sm mx-auto select-none">
      {/* 4-Lane Neon Violet/Blue Piano Cascade matching Screenshot 10 */}
      <div
        className="relative w-full aspect-[3/4] max-h-[470px] rounded-3xl overflow-hidden border border-violet-400/35 shadow-[0_18px_50px_rgba(0,0,0,0.65)]"
        style={{
          background:
            'linear-gradient(180deg, #4f46e5 0%, #6d28d9 45%, #3b0764 100%)',
        }}
      >
        {/* Top Score & Combo Display */}
        <div className="absolute top-3 inset-x-4 z-20 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white/90">
            <Music className="w-4 h-4 text-cyan-300" />
            <span>Magic Tiles 4</span>
          </div>
          <div className="text-right">
            <span className="font-mono tabular-nums font-extrabold text-xl text-white drop-shadow">
              {score}
            </span>
            {combo > 1 && (
              <span className="ml-2 text-xs font-extrabold text-cyan-300">
                x{combo}
              </span>
            )}
          </div>
        </div>

        {/* Judgment Banner */}
        <div className="absolute top-12 inset-x-0 z-20 text-center pointer-events-none">
          <span className="font-display font-extrabold text-sm tracking-wider text-cyan-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
            {judgment}
          </span>
        </div>

        {/* Hit Target Bar */}
        <div className="absolute bottom-[16%] inset-x-0 h-1 bg-cyan-300/60 shadow-[0_0_12px_rgba(103,232,249,0.9)] z-10 pointer-events-none" />

        {/* 4 Interactive Columns */}
        <div className="grid grid-cols-4 w-full h-full">
          {[0, 1, 2, 3].map((lane) => (
            <div
              key={lane}
              onPointerDown={() => hitLane(lane)}
              className="relative h-full border-r last:border-r-0 border-white/15 cursor-pointer active:bg-white/10"
            >
              {tiles
                .filter((t) => t.lane === lane)
                .map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      hitLane(lane, tile.id);
                    }}
                    style={{ top: `${tile.y}%` }}
                    aria-label={`Piano tile lane ${lane + 1}`}
                    className={`absolute left-1.5 right-1.5 h-[21%] rounded-xl transition-opacity cursor-pointer ${
                      tile.hit
                        ? 'opacity-20 scale-95 bg-cyan-300'
                        : 'bg-gradient-to-b from-[#0f172a] via-[#1e1b4b] to-[#020617] border-2 border-cyan-300/80 shadow-[0_0_16px_rgba(56,189,248,0.65)]'
                    }`}
                  >
                    <div className="mx-auto w-3 h-3 rounded-full bg-cyan-300/80" />
                  </button>
                ))}

              <span className="absolute bottom-3 left-1/2 -translate-x-1/2 font-mono text-xs font-bold text-white/60 pointer-events-none">
                {LANE_KEYS[lane]}
              </span>
            </div>
          ))}
        </div>

        {/* Start Overlay */}
        {!started && (
          <div className="absolute inset-0 z-30 bg-[#0B0D12]/55 flex flex-col items-center justify-center p-6 text-center gap-4">
            <h2 className="font-display font-extrabold text-3xl text-white">MAGIC TILES 4</h2>
            <p className="text-xs text-cyan-100 max-w-[230px]">
              Tap the glowing piano tiles in rhythm or use keys D · F · J · K
            </p>
            <button
              type="button"
              onClick={handleStartButton}
              className="min-h-[48px] px-8 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 text-[#0B0D12] font-display font-extrabold text-base shadow-xl cursor-pointer active:scale-95"
            >
              START SONG
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
