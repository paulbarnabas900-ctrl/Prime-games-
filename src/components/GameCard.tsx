import React from 'react';
import { Heart, Play, Star } from 'lucide-react';
import { GameItem } from '../types/prime';
import { GameThumbnail } from './GameThumbnail';

interface GameCardProps {
  game: GameItem;
  isFavourite: boolean;
  bestScore?: number;
  onPlay: (game: GameItem) => void;
  onToggleFavourite: (gameId: string) => void;
  compact?: boolean;
}

export const GameCard: React.FC<GameCardProps> = ({
  game,
  isFavourite,
  bestScore,
  onPlay,
  onToggleFavourite,
  compact = false,
}) => {
  return (
    <article className="group bg-[#171A22] border border-white/[0.07] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/15">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onPlay(game)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPlay(game);
          }
        }}
        className={`relative w-full ${compact ? 'aspect-[4/3]' : 'aspect-square'} overflow-hidden bg-[#11141B] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF781F]`}
      >
        <GameThumbnail game={game} className="transition-transform duration-300 group-hover:scale-[1.03]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12]/80 via-transparent to-black/20 pointer-events-none" />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavourite(game.id);
          }}
          aria-label={isFavourite ? `Remove ${game.title} from favourites` : `Add ${game.title} to favourites`}
          className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-[#0B0D12]/70 backdrop-blur-sm border border-white/10 flex items-center justify-center text-white/85 hover:text-white hover:bg-[#0B0D12]/90 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF781F]"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${isFavourite ? 'fill-[#FF781F] text-[#FF781F]' : ''}`}
          />
        </button>

        {bestScore !== undefined && bestScore > 0 && (
          <div className="absolute bottom-2.5 left-3 text-[11px] font-mono tabular-nums text-white/90 drop-shadow">
            Best {bestScore.toLocaleString()}
          </div>
        )}
      </div>

      <div className="p-3.5 flex flex-col flex-1 justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display font-semibold text-[15px] leading-snug text-white truncate">
            {game.title}
          </h3>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-[#A0A5B1] truncate">
            <span>{game.category}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="w-3 h-3 fill-[#FF781F] text-[#FF781F]" aria-hidden="true" />
              {game.rating.toFixed(1)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPlay(game)}
          className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] active:scale-[0.98] text-[#0B0D12] font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          <span>Play</span>
        </button>
      </div>
    </article>
  );
};
