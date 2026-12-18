import React, { useMemo, useState } from 'react';
import { Award, Calendar, CheckCircle2, Play, Trophy, Users } from 'lucide-react';
import { GAMES_CATALOG, LEADERBOARD_SEED } from '../data/catalog';
import { AchievementBadge, ChallengeItem, ChallengeType, GameItem, PlayerProfile } from '../types/prime';

interface ArenaViewProps {
  challenges: ChallengeItem[];
  achievements: AchievementBadge[];
  profile: PlayerProfile;
  onPlayGame: (game: GameItem) => void;
}

type ArenaFilter = 'all' | 'weekly-championship' | 'daily' | 'upcoming' | 'completed';

export const ArenaView: React.FC<ArenaViewProps> = ({
  challenges,
  achievements,
  profile,
  onPlayGame,
}) => {
  const [sectionTab, setSectionTab] = useState<ChallengeType>('free');
  const [statusFilter, setStatusFilter] = useState<ArenaFilter>('all');

  const filteredChallenges = useMemo(() => {
    return challenges.filter((c) => {
      if (c.type !== sectionTab) return false;
      if (statusFilter === 'all') return true;
      return c.frequency === statusFilter;
    });
  }, [challenges, sectionTab, statusFilter]);

  const weeklyChampionship = useMemo(
    () => challenges.find((c) => c.type === sectionTab && c.frequency === 'weekly-championship'),
    [challenges, sectionTab]
  );

  const leaderboard = useMemo(() => {
    const merged = LEADERBOARD_SEED.map((entry) =>
      entry.isCurrentUser
        ? { ...entry, username: profile.username, level: profile.level, points: profile.totalPoints }
        : entry
    );
    return [...merged].sort((a, b) => b.points - a.points).map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }, [profile.level, profile.totalPoints, profile.username]);

  const launchChallengeGame = (gameId: string) => {
    const game = GAMES_CATALOG.find((g) => g.id === gameId);
    if (game) onPlayGame(game);
  };

  return (
    <div className="space-y-8">
      {/* Header & Track Switcher */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#FF781F]">
            Free Skill Competitions
          </p>
          <h1 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-white">
            Prime Arena
          </h1>
          <p className="mt-1 text-sm text-[#A0A5B1]">
            100% free entry. Earn achievement points, leaderboard ranks, and cosmetic rewards.
          </p>
        </div>

        {/* Two Separate Competition Sections: Free vs Sponsored */}
        <div
          role="tablist"
          aria-label="Challenge track"
          className="inline-flex p-1 rounded-xl bg-[#171A22] border border-white/[0.08] self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'free'}
            onClick={() => setSectionTab('free')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              sectionTab === 'free'
                ? 'bg-[#FF781F] text-[#0B0D12]'
                : 'text-[#A0A5B1] hover:text-white'
            }`}
          >
            A. Free Challenges
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'sponsored'}
            onClick={() => setSectionTab('sponsored')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              sectionTab === 'sponsored'
                ? 'bg-[#FF781F] text-[#0B0D12]'
                : 'text-[#A0A5B1] hover:text-white'
            }`}
          >
            B. Sponsored Challenges
          </button>
        </div>
      </section>

      {/* Weekly Championship Spotlight */}
      {weeklyChampionship && (
        <section className="bg-[#171A22] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#FF781F] font-medium">
                <span>Weekly Championship</span>
                {weeklyChampionship.sponsorName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Hosted with {weeklyChampionship.sponsorName}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#A0A5B1]">
                  Ends in {weeklyChampionship.endsIn}
                </span>
              </div>

              <h2 className="font-display font-bold text-2xl text-white">
                {weeklyChampionship.title}
              </h2>
              <p className="text-sm text-[#A0A5B1] leading-relaxed">
                {weeklyChampionship.description}
              </p>

              {/* Competition Stages */}
              {weeklyChampionship.stages && (
                <div className="pt-3 grid grid-cols-3 gap-2.5 max-w-lg">
                  {weeklyChampionship.stages.map((stage, idx) => (
                    <div
                      key={stage.label}
                      className={`rounded-xl px-3 py-2.5 border text-xs ${
                        stage.completed
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : stage.current
                            ? 'bg-[#FF781F]/12 border-[#FF781F]/40 text-white'
                            : 'bg-[#0B0D12]/60 border-white/[0.06] text-[#A0A5B1]'
                      }`}
                    >
                      <span className="block font-mono text-[10px] opacity-80">
                        Stage {idx + 1}
                      </span>
                      <span className="font-semibold truncate block mt-0.5">{stage.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#0B0D12]/70 border border-white/[0.06] rounded-xl p-4 lg:w-72 shrink-0 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#A0A5B1]">Cosmetic Reward</span>
                <span className="font-semibold text-white">{weeklyChampionship.cosmeticReward}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#A0A5B1]">Player Points</span>
                <span className="font-mono tabular-nums font-semibold text-[#FF781F]">
                  +{weeklyChampionship.pointsReward} pts
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#A0A5B1]">Participants</span>
                <span className="font-mono tabular-nums text-white">{weeklyChampionship.participants}</span>
              </div>

              <button
                type="button"
                onClick={() => launchChallengeGame(weeklyChampionship.gameId)}
                className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Play Current Stage</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Challenge Filter Controls & Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-semibold text-xl text-white">
            {sectionTab === 'free' ? 'Free Challenges & Brackets' : 'Sponsored Community Events'}
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'weekly-championship', label: 'Championship' },
                { id: 'daily', label: 'Daily' },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'completed', label: 'Completed' },
              ] as { id: ArenaFilter; label: string }[]
            ).map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setStatusFilter(filter.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === filter.id
                    ? 'bg-white text-[#0B0D12]'
                    : 'bg-[#171A22] text-[#A0A5B1] hover:text-white border border-white/[0.06]'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {filteredChallenges.length === 0 ? (
          <div className="bg-[#171A22] border border-white/[0.07] rounded-2xl p-8 text-center">
            <p className="font-display font-semibold text-base text-white">
              No competitions in this filter
            </p>
            <p className="mt-1 text-sm text-[#A0A5B1]">
              Switch tabs or select &ldquo;All&rdquo; to view active free and sponsored brackets.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredChallenges.map((ch) => {
              const pct = Math.min(100, Math.round((ch.currentProgress / ch.targetProgress) * 100));
              const isCompleted = ch.frequency === 'completed';
              const isUpcoming = ch.frequency === 'upcoming';

              return (
                <article
                  key={ch.id}
                  className="bg-[#171A22] border border-white/[0.07] rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#FF781F] font-medium">
                        {ch.sponsorName ? `Sponsored · ${ch.sponsorName}` : 'Free Entry'}
                      </span>
                      <span className="font-mono tabular-nums text-[#A0A5B1] inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        {ch.endsIn}
                      </span>
                    </div>

                    <h3 className="mt-1.5 font-display font-bold text-lg text-white">
                      {ch.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#A0A5B1] leading-relaxed">{ch.description}</p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-[#A0A5B1] inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" aria-hidden="true" />
                          {ch.participants}
                        </span>
                        <span className="font-mono tabular-nums text-white">
                          {ch.currentProgress}/{ch.targetProgress} {ch.unit} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#0B0D12] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isCompleted ? 'bg-emerald-500' : 'bg-[#FF781F]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div className="text-xs text-[#A0A5B1]">
                        <span>Reward: </span>
                        <span className="text-white font-medium">{ch.cosmeticReward}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums text-[#FF781F]">
                          +{ch.pointsReward} pts
                        </span>
                      </div>

                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => launchChallengeGame(ch.gameId)}
                          className="min-h-[38px] px-4 py-2 rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] font-semibold text-xs whitespace-nowrap cursor-pointer transition-colors"
                        >
                          {isUpcoming ? 'Practice Now' : 'Play'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Leaderboards + Achievement Rewards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Leaderboard */}
        <div className="lg:col-span-7 bg-[#171A22] border border-white/[0.07] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-lg text-white inline-flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#FF781F]" aria-hidden="true" />
              <span>Season Leaderboard</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#A0A5B1]">
              Your Points: {profile.totalPoints.toLocaleString()}
            </span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {leaderboard.map((entry) => (
              <div
                key={entry.playerId}
                className={`py-3 px-3 rounded-xl flex items-center justify-between gap-3 ${
                  entry.isCurrentUser ? 'bg-[#FF781F]/10' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 text-sm font-mono tabular-nums font-bold ${
                      entry.rank <= 3 ? 'text-[#FF781F]' : 'text-[#A0A5B1]'
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {entry.username}
                      {entry.isCurrentUser ? ' (You)' : ''}
                    </p>
                    <p className="text-xs text-[#A0A5B1] truncate">
                      Lv. {entry.level} · {entry.badgeTitle}
                    </p>
                  </div>
                </div>
                <span className="font-mono tabular-nums text-sm font-semibold text-white shrink-0">
                  {entry.points.toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Achievement Rewards */}
        <div className="lg:col-span-5 bg-[#171A22] border border-white/[0.07] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-lg text-white inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-[#FF781F]" aria-hidden="true" />
              <span>Cosmetic Rewards</span>
            </h2>
            <span className="text-xs text-[#A0A5B1]">Non-cash items</span>
          </div>

          <div className="space-y-3">
            {achievements.slice(0, 4).map((ach) => (
              <div
                key={ach.id}
                className="p-3.5 rounded-xl bg-[#0B0D12]/60 border border-white/[0.05] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{ach.title}</p>
                  <p className="text-xs text-[#A0A5B1] truncate">
                    Unlocks &ldquo;{ach.cosmeticTitle}&rdquo; title · +{ach.rewardXp} XP
                  </p>
                </div>
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    ach.unlocked ? 'text-emerald-400 font-semibold' : 'text-[#A0A5B1]'
                  }`}
                >
                  {ach.unlocked ? 'Unlocked' : `${ach.progress}/${ach.target}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
