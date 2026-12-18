import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Play,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { CATEGORIES, GAMES_CATALOG } from '../data/catalog';
import { ChallengeItem, GameCategory, GameItem } from '../types/prime';
import { GameCard } from './GameCard';
import { GameThumbnail } from './GameThumbnail';

interface HomeViewProps {
  recentlyPlayedIds: string[];
  favourites: string[];
  bestScores: Record<string, number>;
  challenges: ChallengeItem[];
  onPlayGame: (game: GameItem) => void;
  onToggleFavourite: (gameId: string) => void;
  onNavigateCategory: (category: GameCategory) => void;
  onOpenArena: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  recentlyPlayedIds,
  favourites,
  bestScores,
  challenges,
  onPlayGame,
  onToggleFavourite,
  onNavigateCategory,
  onOpenArena,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredIndex, setFeaturedIndex] = useState(0);

  const featuredGames = useMemo(
    () => GAMES_CATALOG.filter((g) => g.isFeatured),
    []
  );
  const currentFeatured = featuredGames[featuredIndex] ?? featuredGames[0];

  const continueGames = useMemo(
    () =>
      recentlyPlayedIds
        .map((id) => GAMES_CATALOG.find((g) => g.id === id))
        .filter((g): g is GameItem => Boolean(g)),
    [recentlyPlayedIds]
  );

  const dailyChallenge = useMemo(
    () => challenges.find((c) => c.frequency === 'daily') ?? challenges[0],
    [challenges]
  );
  const dailyChallengeGame = useMemo(
    () => GAMES_CATALOG.find((g) => g.id === dailyChallenge?.gameId),
    [dailyChallenge]
  );

  const hotGames = useMemo(() => GAMES_CATALOG.filter((g) => g.isHot).slice(0, 6), []);
  const trendingGames = useMemo(() => GAMES_CATALOG.filter((g) => g.isTrending).slice(0, 4), []);
  const recentAddedGames = useMemo(() => GAMES_CATALOG.filter((g) => g.isNew).slice(0, 4), []);
  const recommendedGames = useMemo(
    () => GAMES_CATALOG.filter((g) => g.isRecommended).slice(0, 4),
    []
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return GAMES_CATALOG.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q)) ||
        g.subtitle.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handlePrevFeatured = () => {
    setFeaturedIndex((prev) => (prev - 1 + featuredGames.length) % featuredGames.length);
  };

  const handleNextFeatured = () => {
    setFeaturedIndex((prev) => (prev + 1) % featuredGames.length);
  };

  return (
    <div className="space-y-9">
      {/* Brand Intro & Search Bar */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#FF781F]">
            Play. Compete. Discover. Achieve.
          </p>
          <h1 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
            Discover your next obsession
          </h1>
        </div>

        <div className="relative w-full lg:w-96">
          <Search
            className="w-4 h-4 text-[#A0A5B1] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search games, genres, or challenges..."
            aria-label="Search games"
            className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#171A22] border border-white/[0.08] text-sm text-white placeholder-[#A0A5B1] focus:outline-none focus:border-[#FF781F] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#A0A5B1] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* Active Search Results View */}
      {searchQuery.trim() ? (
        <section aria-live="polite" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-white">
              Results for &ldquo;{searchQuery.trim()}&rdquo; ({searchResults.length})
            </h2>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-medium text-[#FF781F] hover:underline cursor-pointer"
            >
              Reset search
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="bg-[#171A22] border border-white/[0.07] rounded-2xl p-10 text-center">
              <p className="font-display font-semibold text-base text-white">
                No matching games found
              </p>
              <p className="mt-1 text-sm text-[#A0A5B1]">
                Try searching by title or explore categories like Puzzle, Racing, or Word Games.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 px-5 py-2.5 rounded-xl bg-[#FF781F] text-[#0B0D12] font-semibold text-xs cursor-pointer"
              >
                Show All Games
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {searchResults.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  isFavourite={favourites.includes(game.id)}
                  bestScore={bestScores[game.id]}
                  onPlay={onPlayGame}
                  onToggleFavourite={onToggleFavourite}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Featured Carousel + Daily Challenge */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8 relative rounded-2xl overflow-hidden bg-[#171A22] border border-white/[0.08] min-h-[250px] sm:min-h-[300px] flex flex-col justify-end">
              <div className="absolute inset-0">
                <GameThumbnail game={currentFeatured} useBanner />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/60 to-transparent" />
              </div>

              <div className="relative z-10 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="max-w-xl">
                  <p className="text-xs font-medium text-[#FF781F]">
                    Featured Spotlight · {currentFeatured.category}
                  </p>
                  <h2 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-white leading-tight">
                    {currentFeatured.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#D1D5DB] line-clamp-2">
                    {currentFeatured.description}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2 text-xs text-[#A0A5B1]">
                    <span>{currentFeatured.tags.join(' · ')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{currentFeatured.playersCount} players</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onPlayGame(currentFeatured)}
                  className="min-h-[44px] px-6 py-3 rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] active:scale-[0.98] text-[#0B0D12] font-semibold text-sm flex items-center justify-center gap-2 shrink-0 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Play Now</span>
                </button>
              </div>

              {/* Carousel Navigation */}
              <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevFeatured}
                  aria-label="Previous featured game"
                  className="w-9 h-9 rounded-full bg-[#0B0D12]/70 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white hover:bg-[#0B0D12] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextFeatured}
                  aria-label="Next featured game"
                  className="w-9 h-9 rounded-full bg-[#0B0D12]/70 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white hover:bg-[#0B0D12] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 hidden sm:flex items-center gap-1.5">
                {featuredGames.map((g, idx) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setFeaturedIndex(idx)}
                    aria-label={`Select featured slide ${idx + 1}: ${g.title}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === featuredIndex ? 'w-6 bg-[#FF781F]' : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Daily Challenge Card */}
            {dailyChallenge && (
              <div className="lg:col-span-4 bg-[#171A22] border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#FF781F] inline-flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                      Daily Challenge
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#A0A5B1]">
                      {dailyChallenge.endsIn} left
                    </span>
                  </div>
                  <h2 className="mt-2 font-display font-bold text-xl text-white">
                    {dailyChallenge.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#A0A5B1] leading-relaxed">
                    {dailyChallenge.description}
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#A0A5B1]">Progress</span>
                      <span className="font-mono tabular-nums text-white">
                        {dailyChallenge.currentProgress}/{dailyChallenge.targetProgress} {dailyChallenge.unit}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0B0D12] overflow-hidden">
                      <div
                        className="h-full bg-[#FF781F] rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(
                            100,
                            (dailyChallenge.currentProgress / dailyChallenge.targetProgress) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#A0A5B1]">
                    <span>Reward: {dailyChallenge.cosmeticReward}</span>
                    <span className="font-mono tabular-nums text-white">
                      +{dailyChallenge.pointsReward} pts
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {dailyChallengeGame && (
                      <button
                        type="button"
                        onClick={() => onPlayGame(dailyChallengeGame)}
                        className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] font-semibold text-xs cursor-pointer transition-colors"
                      >
                        Enter Challenge
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onOpenArena}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#222633] hover:bg-[#2B3040] text-white font-medium text-xs cursor-pointer transition-colors"
                    >
                      Arena
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Continue Playing */}
          {continueGames.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-lg sm:text-xl text-white">
                  Continue Playing
                </h2>
                <span className="text-xs text-[#A0A5B1]">Launch directly inside Prime Games</span>
              </div>

              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
                {continueGames.map((game) => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => onPlayGame(game)}
                    className="group shrink-0 w-44 sm:w-48 text-left bg-[#171A22] border border-white/[0.07] hover:border-[#FF781F]/60 rounded-2xl p-2.5 transition-all cursor-pointer"
                  >
                    <div className="aspect-square rounded-xl overflow-hidden bg-[#0B0D12]">
                      <GameThumbnail
                        game={game}
                        className="transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-2.5 font-display font-semibold text-sm text-white truncate">
                      {game.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#A0A5B1] flex items-center justify-between">
                      <span className="truncate">{game.category}</span>
                      <span className="font-mono tabular-nums text-[#FF781F]">
                        {(bestScores[game.id] ?? 0) > 0 ? `${bestScores[game.id]}` : 'Resume'}
                      </span>
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Hot Games */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-lg sm:text-xl text-white inline-flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#FF781F]" aria-hidden="true" />
                <span>Hot Games</span>
              </h2>
              <span className="text-xs text-[#A0A5B1]">Most active this week</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {hotGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  compact
                  isFavourite={favourites.includes(game.id)}
                  bestScore={bestScores[game.id]}
                  onPlay={onPlayGame}
                  onToggleFavourite={onToggleFavourite}
                />
              ))}
            </div>
          </section>

          {/* Game Categories Strip */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-lg sm:text-xl text-white">
                Game Categories
              </h2>
              <button
                type="button"
                onClick={() => onNavigateCategory('Puzzle')}
                className="text-xs font-medium text-[#FF781F] hover:underline cursor-pointer"
              >
                Explore all 9 genres
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => onNavigateCategory(cat.name)}
                  className="bg-[#171A22] hover:bg-[#1E222D] border border-white/[0.07] hover:border-[#FF781F]/50 rounded-xl px-3 py-3.5 text-left transition-all cursor-pointer"
                >
                  <span
                    className="block w-2.5 h-2.5 rounded-full mb-2.5"
                    style={{ backgroundColor: cat.accent }}
                    aria-hidden="true"
                  />
                  <span className="block font-display font-semibold text-xs sm:text-sm text-white truncate">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Trending & Recently Added */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h2 className="font-display font-semibold text-lg sm:text-xl text-white">
                Trending Games
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {trendingGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    compact
                    isFavourite={favourites.includes(game.id)}
                    bestScore={bestScores[game.id]}
                    onPlay={onPlayGame}
                    onToggleFavourite={onToggleFavourite}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="font-display font-semibold text-lg sm:text-xl text-white">
                Recently Added
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {recentAddedGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    compact
                    isFavourite={favourites.includes(game.id)}
                    bestScore={bestScores[game.id]}
                    onPlay={onPlayGame}
                    onToggleFavourite={onToggleFavourite}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* Recommended Games */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-lg sm:text-xl text-white inline-flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#FF781F]" aria-hidden="true" />
                <span>Recommended For You</span>
              </h2>
              <span className="text-xs text-[#A0A5B1]">Curated from your play history</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {recommendedGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  isFavourite={favourites.includes(game.id)}
                  bestScore={bestScores[game.id]}
                  onPlay={onPlayGame}
                  onToggleFavourite={onToggleFavourite}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
