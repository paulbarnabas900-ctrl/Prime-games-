export type NavTab = 'home' | 'arena' | 'categories' | 'my-games' | 'profile';

export type GameCategory =
  | 'Puzzle'
  | 'Word Games'
  | 'Arcade'
  | 'Racing'
  | 'Sports'
  | 'Matching'
  | 'Strategy'
  | 'Adventure'
  | 'Brain Games';

export type GameEngineType =
  | 'subway-surfers'
  | 'temple-run'
  | 'lightning-racing'
  | 'free-fire'
  | 'onet-match'
  | 'magic-tiles'
  | 'emoji-sort'
  | 'hill-climb'
  | 'block-crush'
  | 'orb-blaster'
  | 'shelf-match'
  | 'word-brain';

export type CoverMotif =
  | 'grid'
  | 'orbs'
  | 'speed'
  | 'letters'
  | 'stadium'
  | 'compass'
  | 'hex'
  | 'circuit';

export interface GameCoverStyle {
  gradientFrom: string;
  gradientTo: string;
  accentColor: string;
  motif: CoverMotif;
}

export interface GameItem {
  id: string;
  title: string;
  subtitle: string;
  category: GameCategory;
  tags: string[];
  rating: number;
  playersCount: string;
  avgSession: string;
  engine: GameEngineType;
  thumbnailUrl?: string;
  bannerUrl?: string;
  coverStyle: GameCoverStyle;
  isFeatured?: boolean;
  isHot?: boolean;
  isTrending?: boolean;
  isNew?: boolean;
  isRecommended?: boolean;
  description: string;
}

export type ChallengeType = 'free' | 'sponsored';
export type ChallengeFrequency = 'weekly-championship' | 'daily' | 'upcoming' | 'completed';

export interface ChallengeStage {
  label: string;
  completed: boolean;
  current?: boolean;
}

export interface ChallengeItem {
  id: string;
  title: string;
  sponsorName?: string;
  type: ChallengeType;
  frequency: ChallengeFrequency;
  gameId: string;
  description: string;
  currentProgress: number;
  targetProgress: number;
  unit: string;
  pointsReward: number;
  cosmeticReward: string;
  endsIn: string;
  participants: string;
  stages?: ChallengeStage[];
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  username: string;
  level: number;
  points: number;
  badgeTitle: string;
  isCurrentUser?: boolean;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: string;
  progress: number;
  target: number;
  unlocked: boolean;
  rewardXp: number;
  cosmeticTitle: string;
}

export interface HistoryRecord {
  id: string;
  gameId: string;
  score: number;
  xpEarned: number;
  durationSec: number;
  playedAt: string;
}

export interface MembershipPlan {
  id: 'weekly' | 'monthly' | 'annual';
  label: string;
  durationLabel: string;
  samplePrice: string;
  perks: string[];
  isPopular?: boolean;
  savingsLabel?: string;
}

export interface PlayerProfile {
  username: string;
  userId: string;
  avatarUrl: string;
  level: number;
  xp: number;
  xpToNext: number;
  totalPoints: number;
  gamesPlayed: number;
  challengesCompleted: number;
  winStreak: number;
  selectedPlanPreview: 'weekly' | 'monthly' | 'annual' | null;
  verifiedLabel: string;
}

export interface UserSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  dailyChallengeAlerts: boolean;
  arenaUpdates: boolean;
  friendActivityVisible: boolean;
  publicLeaderboard: boolean;
  gameplayTelemetryOptIn: boolean;
}
