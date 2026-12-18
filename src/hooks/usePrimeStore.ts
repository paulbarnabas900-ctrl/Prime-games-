import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_ACHIEVEMENTS,
  INITIAL_BEST_SCORES,
  INITIAL_CHALLENGES,
  INITIAL_FAVOURITES,
  INITIAL_HISTORY,
  INITIAL_PROFILE,
  INITIAL_RECENT,
  INITIAL_SAVED,
  INITIAL_SETTINGS,
} from '../data/catalog';
import {
  AchievementBadge,
  ChallengeItem,
  HistoryRecord,
  PlayerProfile,
  UserSettings,
} from '../types/prime';

const STORAGE_KEY = 'prime_games_state_v1';

interface PersistedState {
  favourites: string[];
  savedGames: string[];
  recentlyPlayed: string[];
  bestScores: Record<string, number>;
  history: HistoryRecord[];
  challenges: ChallengeItem[];
  achievements: AchievementBadge[];
  profile: PlayerProfile;
  settings: UserSettings;
}

const DEFAULT_STATE: PersistedState = {
  favourites: INITIAL_FAVOURITES,
  savedGames: INITIAL_SAVED,
  recentlyPlayed: INITIAL_RECENT,
  bestScores: INITIAL_BEST_SCORES,
  history: INITIAL_HISTORY,
  challenges: INITIAL_CHALLENGES,
  achievements: INITIAL_ACHIEVEMENTS,
  profile: INITIAL_PROFILE,
  settings: INITIAL_SETTINGS,
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      favourites: Array.isArray(parsed.favourites) ? parsed.favourites : DEFAULT_STATE.favourites,
      savedGames: Array.isArray(parsed.savedGames) ? parsed.savedGames : DEFAULT_STATE.savedGames,
      recentlyPlayed: Array.isArray(parsed.recentlyPlayed)
        ? parsed.recentlyPlayed
        : DEFAULT_STATE.recentlyPlayed,
      bestScores: parsed.bestScores ? { ...DEFAULT_STATE.bestScores, ...parsed.bestScores } : DEFAULT_STATE.bestScores,
      history: Array.isArray(parsed.history) ? parsed.history : DEFAULT_STATE.history,
      challenges: Array.isArray(parsed.challenges) ? parsed.challenges : DEFAULT_STATE.challenges,
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements
        : DEFAULT_STATE.achievements,
      profile: parsed.profile ? { ...DEFAULT_STATE.profile, ...parsed.profile } : DEFAULT_STATE.profile,
      settings: parsed.settings ? { ...DEFAULT_STATE.settings, ...parsed.settings } : DEFAULT_STATE.settings,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function usePrimeStore() {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const toggleFavourite = useCallback((gameId: string) => {
    setState((prev) => {
      const exists = prev.favourites.includes(gameId);
      const favourites = exists
        ? prev.favourites.filter((id) => id !== gameId)
        : [gameId, ...prev.favourites];
      return { ...prev, favourites };
    });
  }, []);

  const toggleSaved = useCallback((gameId: string) => {
    setState((prev) => {
      const exists = prev.savedGames.includes(gameId);
      const savedGames = exists
        ? prev.savedGames.filter((id) => id !== gameId)
        : [gameId, ...prev.savedGames];
      return { ...prev, savedGames };
    });
  }, []);

  const recordGameSession = useCallback((gameId: string, score: number, durationSec: number) => {
    setState((prev) => {
      const recentlyPlayed = [gameId, ...prev.recentlyPlayed.filter((id) => id !== gameId)].slice(0, 12);
      const prevBest = prev.bestScores[gameId] ?? 0;
      const bestScores = {
        ...prev.bestScores,
        [gameId]: Math.max(prevBest, score),
      };

      const xpEarned = Math.max(20, Math.round(score / 8) + 25);
      const pointsEarned = Math.max(15, Math.round(score / 4));

      const newRecord: HistoryRecord = {
        id: `hist-${Date.now()}`,
        gameId,
        score,
        xpEarned,
        durationSec: Math.max(5, durationSec),
        playedAt: 'Just now',
      };

      let newXp = prev.profile.xp + xpEarned;
      let newLevel = prev.profile.level;
      let newXpToNext = prev.profile.xpToNext;

      while (newXp >= newXpToNext) {
        newXp -= newXpToNext;
        newLevel += 1;
        newXpToNext = Math.round(newXpToNext * 1.15);
      }

      let completedChallengeBonus = 0;
      const updatedChallenges = prev.challenges.map((ch) => {
        if (
          ch.gameId === gameId &&
          ch.frequency !== 'completed' &&
          ch.frequency !== 'upcoming' &&
          ch.currentProgress < ch.targetProgress &&
          score >= 50
        ) {
          const nextProg = Math.min(ch.targetProgress, ch.currentProgress + 1);
          if (nextProg === ch.targetProgress) {
            completedChallengeBonus += 1;
          }
          return {
            ...ch,
            currentProgress: nextProg,
            frequency: nextProg === ch.targetProgress ? ('completed' as const) : ch.frequency,
          };
        }
        return ch;
      });

      const updatedAchievements = prev.achievements.map((ach) => {
        if (ach.id === 'ach-speed-demon' && !ach.unlocked && score >= 500) {
          return { ...ach, progress: ach.target, unlocked: true };
        }
        if (ach.id === 'ach-orb-chain' && gameId === 'orb-blaster-night' && !ach.unlocked) {
          const next = Math.min(ach.target, ach.progress + Math.max(1, Math.floor(score / 30)));
          return { ...ach, progress: next, unlocked: next >= ach.target };
        }
        return ach;
      });

      return {
        ...prev,
        recentlyPlayed,
        bestScores,
        history: [newRecord, ...prev.history].slice(0, 25),
        challenges: updatedChallenges,
        achievements: updatedAchievements,
        profile: {
          ...prev.profile,
          level: newLevel,
          xp: newXp,
          xpToNext: newXpToNext,
          totalPoints: prev.profile.totalPoints + pointsEarned,
          gamesPlayed: prev.profile.gamesPlayed + 1,
          challengesCompleted: prev.profile.challengesCompleted + completedChallengeBonus,
        },
      };
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<PlayerProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const selectPlanPreview = useCallback((planId: 'weekly' | 'monthly' | 'annual') => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, selectedPlanPreview: planId },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  return {
    ...state,
    toggleFavourite,
    toggleSaved,
    recordGameSession,
    updateProfile,
    updateSettings,
    selectPlanPreview,
    resetDemoData,
  };
}
