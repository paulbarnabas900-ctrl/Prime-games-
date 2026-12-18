import React, { useMemo, useState } from 'react';
import { CATEGORIES, GAMES_CATALOG } from '../data/catalog';
import { GameCategory, GameItem } from '../types/prime';
import { GameCard } from './GameCard';

interface CategoriesViewProps {
  selectedCategory: GameCategory;
  onSelectCategory: (cat: GameCategory) => void;
  favourites: string[];
  bestScores: Record<string, number>;
  onPlayGame: (game: GameItem) => void;
  onToggleFavourite: (gameId: string) => void;
}

type SortOrder = 'popular' | 'rating' | 'az';

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  selectedCategory,
  onSelectCategory,
  favourites,
  bestScores,
  onPlayGame,
  onToggleFavourite,
}) => {
  const [sortBy, setSortBy] = useState<SortOrder>('popular');

  const activeMeta = useMemo(
    () => CATEGORIES.find((c) => c.name === selectedCategory) ?? CATEGORIES[0],
    [selectedCategory]
  );

  const gamesInCategory = useMemo(() => {
    const filtered = GAMES_CATALOG.filter((g) => g.category === selectedCategory);
    if (sortBy === 'rating') {
      return [...filtered].sort((a, b) => b.rating - a.rating);
    }
    if (sortBy === 'az') {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    }
    return filtered;
  }, [selectedCategory, sortBy]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#FF781F]">
          Browse By Genre
        </p>
        <h1 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-white">
          Categories
        </h1>
      </div>

      {/* Category Cards Grid */}
      <section aria-label="Game categories" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
        {CATEGORIES.map((cat) => {
          const isSelected = cat.name === selectedCategory;
          const count = GAMES_CATALOG.filter((g) => g.category === cat.name).length;

          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => onSelectCategory(cat.name)}
              className={`rounded-2xl p-3.5 text-left border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#FF781F]/15 border-[#FF781F] text-white'
                  : 'bg-[#171A22] border-white/[0.07] hover:border-white/20 text-[#A0A5B1] hover:text-white'
              }`}
            >
              <span
                className="block w-3 h-3 rounded-full mb-2.5"
                style={{ backgroundColor: cat.accent }}
                aria-hidden="true"
              />
              <span className="block font-display font-semibold text-sm text-white truncate">
                {cat.name}
              </span>
              <span className="block text-[11px] font-mono tabular-nums text-[#A0A5B1] mt-0.5">
                {count} {count === 1 ? 'game' : 'games'}
              </span>
            </button>
          );
        })}
      </section>

      {/* Selected Category Header & Games */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
          <div>
            <h2 className="font-display font-bold text-xl text-white">{activeMeta.name}</h2>
            <p className="text-sm text-[#A0A5B1]">{activeMeta.description}</p>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'popular', label: 'Popular' },
                { id: 'rating', label: 'Top Rated' },
                { id: 'az', label: 'A–Z' },
              ] as { id: SortOrder; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  sortBy === opt.id
                    ? 'bg-[#FF781F] text-[#0B0D12] font-semibold'
                    : 'bg-[#171A22] text-[#A0A5B1] hover:text-white border border-white/[0.06]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {gamesInCategory.map((game) => (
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
    </div>
  );
};
