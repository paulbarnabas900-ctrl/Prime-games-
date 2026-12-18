import React, { useMemo, useState } from 'react';
import { Bookmark, Clock, Heart, History, Play, Trophy } from 'lucide-react';
import { GAMES_CATALOG } from '../data/catalog';
import { GameItem, HistoryRecord } from '../types/prime';
import { GameCard } from './GameCard';
import { GameThumbnail } from './GameThumbnail';

interface MyGamesViewProps {
  recentlyPlayedIds: string[];
  favourites: string[];
  savedGames: string[];
  history: HistoryRecord[];
  bestScores: Record<string, number>;
  onPlayGame: (game: GameItem) => void;
  onToggleFavourite: (gameId: string) => void;
  onToggleSaved: (gameId: string) => void;
  onDiscoverGames: () => void;
}

type LibraryTab = 'overview' | 'favourites' | 'saved' | 'history' | 'scores';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export const MyGamesView: React.FC<MyGamesViewProps> = ({
  recentlyPlayedIds,
  favourites,
  savedGames,
  history,
  bestScores,
  onPlayGame,
  onToggleFavourite,
  onToggleSaved,
  onDiscoverGames,
}) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>('overview');

  const recentGames = useMemo(
    () =>
      recentlyPlayedIds
        .map((id) => GAMES_CATALOG.find((g) => g.id === id))
        .filter((g): g is GameItem => Boolean(g)),
    [recentlyPlayedIds]
  );

  const favouriteGames = useMemo(
    () =>
      favourites
        .map((id) => GAMES_CATALOG.find((g) => g.id === id))
        .filter((g): g is GameItem => Boolean(g)),
    [favourites]
  );

  const savedGameItems = useMemo(
    () =>
      savedGames
        .map((id) => GAMES_CATALOG.find((g) => g.id === id))
        .filter((g): g is GameItem => Boolean(g)),
    [savedGames]
  );

  const personalBestList = useMemo(() => {
    return Object.entries(bestScores)
      .filter(([, score]) => score > 0)
      .map(([gameId, score]) => ({
        game: GAMES_CATALOG.find((g) => g.id === gameId),
        score,
      }))
      .filter((row): row is { game: GameItem; score: number } => Boolean(row.game))
      .sort((a, b) => b.score - a.score);
  }, [bestScores]);

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#FF781F]">
            Instant In-App Library
          </p>
          <h1 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-white">
            My Games
          </h1>
          <p className="mt-1 text-sm text-[#A0A5B1]">
            All titles launch directly inside Prime Games with saved progress and local best scores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'overview', label: 'All Library' },
              { id: 'favourites', label: `Favourites (${favouriteGames.length})` },
              { id: 'saved', label: `Saved (${savedGameItems.length})` },
              { id: 'history', label: 'History' },
              { id: 'scores', label: 'Best Scores' },
            ] as { id: LibraryTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#FF781F] text-[#0B0D12] font-semibold'
                  : 'bg-[#171A22] text-[#A0A5B1] hover:text-white border border-white/[0.06]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recently Played */}
      {(activeTab === 'overview') && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-white inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FF781F]" aria-hidden="true" />
              <span>Recently Played</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#A0A5B1]">
              {recentGames.length} recent
            </span>
          </div>

          {recentGames.length === 0 ? (
            <EmptyLibraryCard
              title="No recent sessions yet"
              description="Launch any game from Home or Categories to start building your recent play strip."
              onAction={onDiscoverGames}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {recentGames.slice(0, 6).map((game) => {
                const isSaved = savedGames.includes(game.id);
                return (
                  <div
                    key={game.id}
                    className="bg-[#171A22] border border-white/[0.07] rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#0B0D12]">
                        <GameThumbnail game={game} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-semibold text-sm text-white truncate">
                          {game.title}
                        </h3>
                        <p className="text-xs text-[#A0A5B1] truncate">
                          {game.category} · Best{' '}
                          <span className="font-mono tabular-nums text-white">
                            {(bestScores[game.id] ?? 0).toLocaleString()}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleSaved(game.id)}
                        aria-label={isSaved ? `Remove ${game.title} from saved` : `Save ${game.title}`}
                        className="w-9 h-9 rounded-xl bg-[#0B0D12]/60 border border-white/[0.07] flex items-center justify-center text-[#A0A5B1] hover:text-white cursor-pointer"
                      >
                        <Bookmark
                          className={`w-4 h-4 ${isSaved ? 'fill-[#FF781F] text-[#FF781F]' : ''}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPlayGame(game)}
                        aria-label={`Play ${game.title}`}
                        className="w-9 h-9 rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Play className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Favourites */}
      {(activeTab === 'overview' || activeTab === 'favourites') && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-white inline-flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#FF781F]" aria-hidden="true" />
              <span>Favourites</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#A0A5B1]">
              {favouriteGames.length} selected
            </span>
          </div>

          {favouriteGames.length === 0 ? (
            <EmptyLibraryCard
              title="No favourite games yet"
              description="Tap the heart icon on any game card to pin your favourites here."
              onAction={onDiscoverGames}
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {favouriteGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  isFavourite
                  bestScore={bestScores[game.id]}
                  onPlay={onPlayGame}
                  onToggleFavourite={onToggleFavourite}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Saved Games */}
      {(activeTab === 'overview' || activeTab === 'saved') && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-white inline-flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[#FF781F]" aria-hidden="true" />
              <span>Saved Games</span>
            </h2>
            <span className="text-xs text-[#A0A5B1]">Instant launch, zero external install</span>
          </div>

          {savedGameItems.length === 0 ? (
            <EmptyLibraryCard
              title="No saved games"
              description="Bookmark games from Recently Played to keep them ready for quick sessions."
              onAction={onDiscoverGames}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {savedGameItems.map((game) => (
                <div
                  key={game.id}
                  className="bg-[#171A22] border border-white/[0.07] rounded-2xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-[#0B0D12]">
                      <GameThumbnail game={game} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-sm text-white truncate">
                        {game.title}
                      </p>
                      <p className="text-xs text-[#A0A5B1] truncate">{game.category}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPlayGame(game)}
                    className="px-3.5 py-2 rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] font-semibold text-xs shrink-0 cursor-pointer"
                  >
                    Play
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Game History & Personal Best Scores */}
      {(activeTab === 'overview' || activeTab === 'history' || activeTab === 'scores') && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {(activeTab === 'overview' || activeTab === 'history') && (
            <div
              className={`${
                activeTab === 'history' ? 'lg:col-span-12' : 'lg:col-span-7'
              } bg-[#171A22] border border-white/[0.07] rounded-2xl p-5`}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-semibold text-lg text-white inline-flex items-center gap-2">
                  <History className="w-4 h-4 text-[#FF781F]" aria-hidden="true" />
                  <span>Game History</span>
                </h2>
                <span className="text-xs font-mono tabular-nums text-[#A0A5B1]">
                  {history.length} sessions
                </span>
              </div>

              {history.length === 0 ? (
                <p className="text-sm text-[#A0A5B1] py-6 text-center">
                  No completed sessions recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {history.slice(0, activeTab === 'history' ? 20 : 6).map((rec) => {
                    const game = GAMES_CATALOG.find((g) => g.id === rec.gameId);
                    if (!game) return null;
                    return (
                      <div
                        key={rec.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#0B0D12]">
                            <GameThumbnail game={game} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                              {game.title}
                            </p>
                            <p className="text-xs text-[#A0A5B1]">
                              {rec.playedAt} · {formatDuration(rec.durationSec)}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-mono tabular-nums text-sm font-semibold text-white">
                            {rec.score.toLocaleString()} pts
                          </p>
                          <p className="font-mono tabular-nums text-xs text-[#FF781F]">
                            +{rec.xpEarned} XP
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(activeTab === 'overview' || activeTab === 'scores') && (
            <div
              className={`${
                activeTab === 'scores' ? 'lg:col-span-12' : 'lg:col-span-5'
              } bg-[#171A22] border border-white/[0.07] rounded-2xl p-5`}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-semibold text-lg text-white inline-flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#FF781F]" aria-hidden="true" />
                  <span>Personal Best Scores</span>
                </h2>
              </div>

              {personalBestList.length === 0 ? (
                <p className="text-sm text-[#A0A5B1] py-6 text-center">
                  Set your first high score by playing any game.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {personalBestList.map(({ game, score }, index) => (
                    <div
                      key={game.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-5 text-xs font-mono tabular-nums text-[#A0A5B1]">
                          {index + 1}.
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {game.title}
                          </p>
                          <p className="text-xs text-[#A0A5B1]">{game.category}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono tabular-nums text-sm font-bold text-[#FF781F]">
                          {score.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => onPlayGame(game)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#222633] hover:bg-[#2B3040] text-xs font-medium text-white cursor-pointer"
                        >
                          Beat
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

function EmptyLibraryCard({
  title,
  description,
  onAction,
}: {
  title: string;
  description: string;
  onAction: () => void;
}) {
  return (
    <div className="bg-[#171A22] border border-white/[0.07] rounded-2xl p-8 text-center">
      <p className="font-display font-semibold text-base text-white">{title}</p>
      <p className="mt-1 text-sm text-[#A0A5B1] max-w-md mx-auto">{description}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-4 px-5 py-2.5 rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] font-semibold text-xs cursor-pointer"
      >
        Discover Games
      </button>
    </div>
  );
}
