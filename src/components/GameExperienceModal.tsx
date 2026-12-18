import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { GameItem } from '../types/prime';
import { BlockCrushGame } from './games/BlockCrushGame';
import { EmojiSortGame } from './games/EmojiSortGame';
import { FreeFireWarehouse3D } from './games/FreeFireWarehouse3D';
import { HillClimbGame } from './games/HillClimbGame';
import { LightningRacing3D } from './games/LightningRacing3D';
import { MagicTilesGame } from './games/MagicTilesGame';
import { OnetMatchGame } from './games/OnetMatchGame';
import { OrbBlasterGame } from './games/OrbBlasterGame';
import { ShelfMatchGame } from './games/ShelfMatchGame';
import { SubwaySurfersBali3D } from './games/SubwaySurfersBali3D';
import { TempleRun2Game3D } from './games/TempleRun2Game3D';
import { WordBrainGame } from './games/WordBrainGame';

interface GameExperienceModalProps {
  game: GameItem;
  soundEnabled: boolean;
  bestScore: number;
  onToggleSound: (enabled: boolean) => void;
  onRecordSession: (gameId: string, score: number, durationSec: number) => void;
  onExit: () => void;
}

export const GameExperienceModal: React.FC<GameExperienceModalProps> = ({
  game,
  soundEnabled,
  bestScore,
  onToggleSound,
  onRecordSession,
  onExit,
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [levelPct, setLevelPct] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);

  const startedAtRef = useRef<number>(Date.now());
  const sessionRecordedRef = useRef<boolean>(false);

  const commitSessionIfNeeded = useCallback(
    (finalScore: number) => {
      if (sessionRecordedRef.current || finalScore <= 0) return;
      sessionRecordedRef.current = true;
      const durationSec = Math.max(5, Math.round((Date.now() - startedAtRef.current) / 1000));
      onRecordSession(game.id, finalScore, durationSec);
    },
    [game.id, onRecordSession]
  );

  const handleRestart = useCallback(() => {
    setIsPaused(false);
    setIsGameOver(false);
    setScore(0);
    setLevel(1);
    setLevelPct(0);
    startedAtRef.current = Date.now();
    sessionRecordedRef.current = false;
    setResetSignal((prev) => prev + 1);
  }, []);

  const handleExit = useCallback(() => {
    commitSessionIfNeeded(score);
    onExit();
  }, [commitSessionIfNeeded, onExit, score]);

  const handleGameOver = useCallback(
    (finalScore: number) => {
      setScore(finalScore);
      setIsGameOver(true);
      commitSessionIfNeeded(finalScore);
    },
    [commitSessionIfNeeded]
  );

  const handleLevelProgress = useCallback((lv: number, pct: number) => {
    setLevel(lv);
    setLevelPct(pct);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isGameOver) {
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isGameOver]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${game.title} gameplay`}
      className="fixed inset-0 z-50 bg-[#0B0D12] text-white flex flex-col"
    >
      {/* Top Gameplay HUD */}
      <header className="shrink-0 bg-[#121621]/95 backdrop-blur-md border-b border-white/[0.08] px-3 sm:px-6 py-2.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Pause + Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume game' : 'Pause game'}
              className="w-10 h-10 rounded-xl bg-[#1D2333] hover:bg-[#283044] border border-white/15 shadow-inner flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
            >
              {isPaused ? <Play className="w-4 h-4 fill-current text-[#FF781F]" /> : <Pause className="w-4 h-4" />}
            </button>

            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm sm:text-base text-white truncate">
                {game.title}
              </h1>
              <p className="text-[11px] text-[#A0A5B1] truncate">
                {game.category} · Best{' '}
                <span className="font-mono tabular-nums text-white/90">
                  {Math.max(bestScore, score).toLocaleString()}
                </span>
              </p>
            </div>
          </div>

          {/* Center: Score + Level Star Track */}
          <div className="flex items-center gap-4">
            <div className="bg-[#0B0D12]/80 border border-white/[0.08] rounded-xl px-3 py-1.5 text-right min-w-[84px]">
              <span className="block text-[9px] uppercase tracking-wider text-[#A0A5B1]">Score</span>
              <span className="font-mono tabular-nums font-bold text-sm sm:text-base text-[#FF781F]">
                {score.toLocaleString()}
              </span>
            </div>

            <div className="w-28 sm:w-40">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-display font-semibold text-white">Level {level}</span>
                <span className="font-mono tabular-nums text-[#A0A5B1]">{levelPct}%</span>
              </div>
              <div className="relative h-2 rounded-full bg-[#0B0D12] border border-white/[0.07] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FF781F] to-[#FFB347] rounded-full transition-all duration-300"
                  style={{ width: `${levelPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Sound, Restart, Exit */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSound(!soundEnabled)}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="w-10 h-10 rounded-xl bg-[#1D2333] hover:bg-[#283044] border border-white/15 flex items-center justify-center text-white cursor-pointer transition-colors"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-white" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#A0A5B1]" />
              )}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              aria-label="Restart game"
              className="w-10 h-10 rounded-xl bg-[#1D2333] hover:bg-[#283044] border border-white/15 flex items-center justify-center text-white cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleExit}
              aria-label="Exit to Prime Games"
              className="h-10 px-3 rounded-xl bg-[#1D2333] hover:bg-red-500/20 border border-white/15 hover:border-red-500/40 flex items-center gap-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Dedicated Gameplay Canvas / Board Area */}
      <div
        className="relative flex-1 overflow-y-auto flex items-center justify-center p-3 sm:p-6"
        style={{
          background: `radial-gradient(circle at 50% 25%, ${game.coverStyle.accentColor}20 0%, #0B0D12 70%)`,
        }}
      >
        <div className="w-full max-w-2xl">
          {game.engine === 'subway-surfers' && (
            <SubwaySurfersBali3D
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'temple-run' && (
            <TempleRun2Game3D
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'lightning-racing' && (
            <LightningRacing3D
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'free-fire' && (
            <FreeFireWarehouse3D
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'onet-match' && (
            <OnetMatchGame
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'magic-tiles' && (
            <MagicTilesGame
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'emoji-sort' && (
            <EmojiSortGame
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'hill-climb' && (
            <HillClimbGame
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'block-crush' && (
            <BlockCrushGame
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'orb-blaster' && (
            <OrbBlasterGame
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'shelf-match' && (
            <ShelfMatchGame
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}

          {game.engine === 'word-brain' && (
            <WordBrainGame
              mode={game.category === 'Brain Games' ? 'matrix' : 'word'}
              isPaused={isPaused || isGameOver}
              soundEnabled={soundEnabled}
              resetSignal={resetSignal}
              onScoreChange={setScore}
              onLevelProgress={handleLevelProgress}
              onGameOver={handleGameOver}
            />
          )}
        </div>

        {/* Pause Overlay */}
        {isPaused && !isGameOver && (
          <div className="absolute inset-0 z-20 bg-[#0B0D12]/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-[#171A22] border border-white/10 rounded-2xl p-6 text-center space-y-4">
              <h2 className="font-display font-bold text-xl text-white">Game Paused</h2>
              <p className="text-xs text-[#A0A5B1]">
                Current Score: <span className="font-mono tabular-nums text-white">{score.toLocaleString()}</span>
              </p>
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="w-full min-h-[44px] rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] font-semibold text-sm cursor-pointer"
                >
                  Resume Play
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="w-full min-h-[42px] rounded-xl bg-[#222633] hover:bg-[#2B3040] text-white font-medium text-sm cursor-pointer"
                >
                  Restart Round
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  className="w-full min-h-[42px] rounded-xl bg-transparent border border-white/10 hover:border-white/25 text-[#A0A5B1] hover:text-white font-medium text-sm cursor-pointer"
                >
                  Exit to Hub
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 z-20 bg-[#0B0D12]/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-[#171A22] border border-white/10 rounded-2xl p-6 text-center space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FF781F]">
                Round Complete
              </p>
              <h2 className="font-display font-bold text-2xl text-white">
                {score.toLocaleString()} pts
              </h2>
              <p className="text-xs text-[#A0A5B1]">
                {score >= bestScore && score > 0
                  ? 'New personal best saved to My Games!'
                  : `Personal Best: ${Math.max(bestScore, score).toLocaleString()} pts`}
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="min-h-[44px] rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] font-semibold text-sm cursor-pointer"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  className="min-h-[44px] rounded-xl bg-[#222633] hover:bg-[#2B3040] text-white font-medium text-sm cursor-pointer"
                >
                  Exit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reserved Ad Integration Space (Hidden/Inactive During Gameplay) */}
      <footer className="shrink-0 border-t border-white/[0.06] bg-[#0F1219] px-4 py-2.5 text-center">
        <p className="text-[11px] text-[#A0A5B1]/75">
          Reserved Ad Slot · Disabled during active gameplay
        </p>
      </footer>
    </div>
  );
};
