import React, { useState } from 'react';
import { GameItem } from '../types/prime';

interface GameThumbnailProps {
  game: GameItem;
  className?: string;
  useBanner?: boolean;
}

function MotifArtwork({ game }: { game: GameItem }) {
  const { gradientFrom, gradientTo, accentColor, motif } = game.coverStyle;

  return (
    <div
      className="relative w-full h-full overflow-hidden flex items-center justify-center select-none"
      style={{
        background: `linear-gradient(135deg, ${gradientFrom} 0%, ${gradientTo} 100%)`,
      }}
    >
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full opacity-90"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id={`glow-${game.id}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="200" height="200" fill={`url(#glow-${game.id})`} />

        {motif === 'grid' && (
          <g stroke={accentColor} strokeWidth="2" fill="none" opacity="0.85">
            <rect x="44" y="44" width="32" height="32" rx="6" fill={accentColor} fillOpacity="0.22" />
            <rect x="84" y="44" width="32" height="32" rx="6" />
            <rect x="124" y="44" width="32" height="32" rx="6" fill={accentColor} fillOpacity="0.45" />
            <rect x="44" y="84" width="32" height="32" rx="6" />
            <rect x="84" y="84" width="32" height="32" rx="6" fill={accentColor} fillOpacity="0.65" />
            <rect x="124" y="84" width="32" height="32" rx="6" />
            <rect x="44" y="124" width="32" height="32" rx="6" fill={accentColor} fillOpacity="0.35" />
            <rect x="84" y="124" width="32" height="32" rx="6" />
            <rect x="124" y="124" width="32" height="32" rx="6" fill={accentColor} fillOpacity="0.2" />
          </g>
        )}

        {motif === 'orbs' && (
          <g>
            <circle cx="72" cy="70" r="22" fill={accentColor} fillOpacity="0.7" />
            <circle cx="118" cy="66" r="18" fill="#FFFFFF" fillOpacity="0.2" stroke={accentColor} strokeWidth="2" />
            <circle cx="96" cy="108" r="24" fill={accentColor} fillOpacity="0.45" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" />
            <circle cx="138" cy="114" r="16" fill={accentColor} fillOpacity="0.85" />
            <circle cx="62" cy="122" r="14" fill="#FFFFFF" fillOpacity="0.16" />
            <line x1="100" y1="175" x2="100" y2="128" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="5 5" />
          </g>
        )}

        {motif === 'speed' && (
          <g>
            <path d="M25 145 L88 55 L112 55 L175 145" fill="none" stroke={accentColor} strokeWidth="3" strokeOpacity="0.5" />
            <line x1="100" y1="62" x2="100" y2="150" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="10 8" strokeOpacity="0.5" />
            <polygon points="100,78 134,132 100,120 66,132" fill={accentColor} fillOpacity="0.9" />
            <line x1="34" y1="90" x2="62" y2="90" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
            <line x1="138" y1="105" x2="168" y2="105" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
          </g>
        )}

        {motif === 'letters' && (
          <g>
            <rect x="40" y="54" width="48" height="48" rx="10" fill={accentColor} fillOpacity="0.25" stroke={accentColor} strokeWidth="2" />
            <rect x="96" y="42" width="48" height="48" rx="10" fill={accentColor} fillOpacity="0.7" />
            <rect x="64" y="108" width="48" height="48" rx="10" fill="#FFFFFF" fillOpacity="0.12" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="2" />
            <rect x="118" y="100" width="44" height="44" rx="10" fill={accentColor} fillOpacity="0.38" stroke={accentColor} strokeWidth="2" />
            <text x="64" y="86" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily="Outfit, sans-serif">P</text>
            <text x="120" y="74" textAnchor="middle" fill="#0B0D12" fontSize="22" fontWeight="700" fontFamily="Outfit, sans-serif">R</text>
            <text x="88" y="140" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily="Outfit, sans-serif">M</text>
          </g>
        )}

        {motif === 'stadium' && (
          <g stroke={accentColor} fill="none" strokeWidth="2">
            <rect x="36" y="50" width="128" height="100" rx="14" strokeOpacity="0.55" />
            <line x1="100" y1="50" x2="100" y2="150" strokeOpacity="0.45" />
            <circle cx="100" cy="100" r="22" fill={accentColor} fillOpacity="0.25" />
            <circle cx="100" cy="100" r="5" fill="#FFFFFF" />
            <path d="M36 78 L54 78 L54 122 L36 122" strokeOpacity="0.75" />
            <path d="M164 78 L146 78 L146 122 L164 122" strokeOpacity="0.75" />
          </g>
        )}

        {motif === 'compass' && (
          <g>
            <circle cx="100" cy="100" r="54" fill="none" stroke={accentColor} strokeWidth="2" strokeOpacity="0.45" />
            <circle cx="100" cy="100" r="38" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.2" strokeDasharray="4 4" />
            <polygon points="100,48 115,100 100,92 85,100" fill={accentColor} />
            <polygon points="100,152 115,100 100,108 85,100" fill="#FFFFFF" fillOpacity="0.35" />
            <circle cx="100" cy="100" r="6" fill="#0B0D12" stroke="#FFFFFF" strokeWidth="2" />
          </g>
        )}

        {motif === 'hex' && (
          <g stroke={accentColor} strokeWidth="2" fill={accentColor} fillOpacity="0.18">
            <polygon points="100,42 126,57 126,87 100,102 74,87 74,57" />
            <polygon points="74,87 100,102 100,132 74,147 48,132 48,102" fillOpacity="0.45" />
            <polygon points="126,87 152,102 152,132 126,147 100,132 100,102" fillOpacity="0.3" />
          </g>
        )}

        {motif === 'circuit' && (
          <g stroke={accentColor} strokeWidth="2.5" fill="none" strokeLinecap="round">
            <path d="M45 70 H85 L100 85 H155" />
            <path d="M45 128 H95 L112 112 H155" strokeOpacity="0.6" />
            <circle cx="45" cy="70" r="5" fill={accentColor} />
            <circle cx="155" cy="85" r="5" fill="#FFFFFF" />
            <circle cx="45" cy="128" r="5" fill="#FFFFFF" fillOpacity="0.6" />
            <circle cx="155" cy="112" r="5" fill={accentColor} />
            <rect x="86" y="74" width="28" height="48" rx="6" fill={accentColor} fillOpacity="0.25" />
          </g>
        )}
      </svg>
    </div>
  );
}

export const GameThumbnail: React.FC<GameThumbnailProps> = ({ game, className = '', useBanner = false }) => {
  const [imgError, setImgError] = useState(false);
  const src = useBanner ? game.bannerUrl || game.thumbnailUrl : game.thumbnailUrl;

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={`${game.title} — ${game.category} game`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return <MotifArtwork game={game} />;
};
