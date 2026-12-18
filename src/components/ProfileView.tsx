import React, { useState } from 'react';
import {
  Award,
  Bell,
  Check,
  ChevronRight,
  Copy,
  Crown,
  Edit3,
  HelpCircle,
  Info,
  Shield,
  X,
} from 'lucide-react';
import { MEMBERSHIP_PLANS } from '../data/catalog';
import { AchievementBadge, PlayerProfile, UserSettings } from '../types/prime';

interface ProfileViewProps {
  profile: PlayerProfile;
  achievements: AchievementBadge[];
  settings: UserSettings;
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onSelectPlanPreview: (planId: 'weekly' | 'monthly' | 'annual') => void;
  onResetDemo: () => void;
}

type SettingsPanel = 'notifications' | 'privacy' | 'help' | 'about' | null;

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  achievements,
  settings,
  onUpdateProfile,
  onUpdateSettings,
  onSelectPlanPreview,
  onResetDemo,
}) => {
  const [copiedId, setCopiedId] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(profile.username);
  const [planNotice, setPlanNotice] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<SettingsPanel>(null);
  const [supportSent, setSupportSent] = useState(false);
  const [supportMessage, setSupportMessage] = useState('');

  const xpPercent = Math.min(100, Math.round((profile.xp / profile.xpToNext) * 100));

  const handleCopyId = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(profile.userId).catch(() => {});
    }
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim();
    if (cleaned) {
      onUpdateProfile({ username: cleaned.startsWith('@') ? cleaned : `@${cleaned}` });
    }
    setIsEditingName(false);
  };

  const handleConfirmPlanPreview = () => {
    const selected = MEMBERSHIP_PLANS.find((p) => p.id === profile.selectedPlanPreview) ?? MEMBERSHIP_PLANS[1];
    setPlanNotice(
      `Selected ${selected.label} (${selected.samplePrice}) preview. Real payment checkout is disabled in this prototype.`
    );
    setTimeout(() => setPlanNotice(null), 4000);
  };

  return (
    <div className="space-y-7">
      {/* Player Identity Header + XP Progress */}
      <section className="bg-[#171A22] border border-white/[0.08] rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative shrink-0">
              <img
                src={profile.avatarUrl}
                alt={profile.username}
                referrerPolicy="no-referrer"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-[#FF781F]"
              />
            </div>

            <div className="min-w-0">
              {isEditingName ? (
                <form onSubmit={handleSaveName} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={24}
                    aria-label="Edit username"
                    className="h-9 px-3 rounded-lg bg-[#0B0D12] border border-[#FF781F] text-sm text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3 rounded-lg bg-[#FF781F] text-[#0B0D12] font-semibold text-xs cursor-pointer"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="font-display font-bold text-xl sm:text-2xl text-white truncate">
                    {profile.username}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile.username);
                      setIsEditingName(true);
                    }}
                    aria-label="Edit username"
                    className="w-7 h-7 rounded-lg bg-[#0B0D12]/60 hover:bg-[#0B0D12] text-[#A0A5B1] hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A0A5B1]">
                <span className="font-mono tabular-nums">User ID: {profile.userId}</span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  aria-label="Copy user ID"
                  className="inline-flex items-center gap-1 text-white/80 hover:text-[#FF781F] cursor-pointer"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId ? 'Copied' : 'Copy'}</span>
                </button>
                <span aria-hidden="true">·</span>
                <span>{profile.verifiedLabel}</span>
              </div>
            </div>
          </div>

          {/* Level & XP Bar */}
          <div className="md:w-80 bg-[#0B0D12]/70 border border-white/[0.06] rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-base text-white">
                Level {profile.level}
              </span>
              <span className="font-mono tabular-nums text-xs text-[#FF781F]">
                {profile.xp.toLocaleString()} / {profile.xpToNext.toLocaleString()} XP
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#171A22] overflow-hidden">
              <div
                className="h-full bg-[#FF781F] rounded-full transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
            <p className="text-xs text-[#A0A5B1]">
              {(profile.xpToNext - profile.xp).toLocaleString()} XP needed for Level {profile.level + 1}
            </p>
          </div>
        </div>

        {/* Game Statistics */}
        <div className="mt-6 pt-5 border-t border-white/[0.07] grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatItem label="Games Played" value={profile.gamesPlayed.toLocaleString()} />
          <StatItem label="Arena Points" value={profile.totalPoints.toLocaleString()} />
          <StatItem label="Challenges Won" value={profile.challengesCompleted.toLocaleString()} />
          <StatItem label="Day Streak" value={`${profile.winStreak} days`} />
        </div>
      </section>

      {/* Prime Membership Presentation + Achievement Badges */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Prime Membership */}
        <div className="lg:col-span-6 bg-[#171A22] border border-white/[0.08] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg text-white inline-flex items-center gap-2">
                <Crown className="w-5 h-5 text-[#FF781F]" aria-hidden="true" />
                <span>Prime Membership</span>
              </h2>
              <span className="text-xs text-[#A0A5B1]">Configurable sample tiers</span>
            </div>
            <p className="mt-1 text-sm text-[#A0A5B1]">
              Preview ad-free pass options and cosmetic membership perks. Payments are not active in this stage.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {MEMBERSHIP_PLANS.map((plan) => {
                const isSelected = profile.selectedPlanPreview === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => onSelectPlanPreview(plan.id)}
                    className={`relative rounded-xl p-3.5 text-left border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FF781F]/12 border-[#FF781F]'
                        : 'bg-[#0B0D12]/60 border-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    {plan.savingsLabel && (
                      <span className="block text-[10px] font-semibold text-[#FF781F] mb-1 truncate">
                        {plan.savingsLabel}
                      </span>
                    )}
                    <span className="block font-display font-bold text-sm text-white">
                      {plan.label}
                    </span>
                    <span className="block font-mono tabular-nums text-base font-bold text-white mt-1.5">
                      {plan.samplePrice}
                    </span>
                    <span className="block text-[11px] text-[#A0A5B1] mt-0.5 truncate">
                      {plan.durationLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {profile.selectedPlanPreview && (
              <ul className="mt-4 space-y-1.5 text-xs text-[#D1D5DB]">
                {(
                  MEMBERSHIP_PLANS.find((p) => p.id === profile.selectedPlanPreview)?.perks ?? []
                ).map((perk) => (
                  <li key={perk} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#FF781F] shrink-0" aria-hidden="true" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleConfirmPlanPreview}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] font-semibold text-sm cursor-pointer transition-colors"
            >
              Preview Selected Plan
            </button>
            {planNotice && (
              <p role="status" className="text-xs text-emerald-400 text-center">
                {planNotice}
              </p>
            )}
          </div>
        </div>

        {/* Achievement Badges */}
        <div className="lg:col-span-6 bg-[#171A22] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg text-white inline-flex items-center gap-2">
              <Award className="w-5 h-5 text-[#FF781F]" aria-hidden="true" />
              <span>Achievement Badges</span>
            </h2>
            <span className="font-mono tabular-nums text-xs text-[#A0A5B1]">
              {achievements.filter((a) => a.unlocked).length}/{achievements.length} unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {achievements.map((ach) => {
              const pct = Math.min(100, Math.round((ach.progress / ach.target) * 100));
              return (
                <div
                  key={ach.id}
                  className={`rounded-xl p-3.5 border ${
                    ach.unlocked
                      ? 'bg-[#0B0D12]/70 border-[#FF781F]/35'
                      : 'bg-[#0B0D12]/40 border-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display font-semibold text-sm text-white truncate">
                      {ach.title}
                    </p>
                    <span
                      className={`text-[11px] font-mono tabular-nums shrink-0 ${
                        ach.unlocked ? 'text-emerald-400' : 'text-[#A0A5B1]'
                      }`}
                    >
                      {ach.unlocked ? 'Unlocked' : `${ach.progress}/${ach.target}`}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#A0A5B1] line-clamp-2">{ach.description}</p>
                  <div className="mt-2.5 h-1.5 rounded-full bg-[#171A22] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        ach.unlocked ? 'bg-emerald-500' : 'bg-[#FF781F]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Settings & Support Rows */}
      <section className="bg-[#171A22] border border-white/[0.08] rounded-2xl divide-y divide-white/[0.06]">
        <SettingsRow
          icon={Bell}
          title="Notification Settings"
          subtitle="Daily challenge alerts and tournament schedule reminders"
          onClick={() => setActivePanel('notifications')}
        />
        <SettingsRow
          icon={Shield}
          title="Privacy Settings"
          subtitle="Leaderboard visibility, friend activity, and local data preferences"
          onClick={() => setActivePanel('privacy')}
        />
        <SettingsRow
          icon={HelpCircle}
          title="Help & Support"
          subtitle="Gameplay FAQs, troubleshooting, and player feedback"
          onClick={() => setActivePanel('help')}
        />
        <SettingsRow
          icon={Info}
          title="About Prime Games"
          subtitle="Platform overview, version notes, and architecture roadmap"
          onClick={() => setActivePanel('about')}
        />
      </section>

      {/* Interactive Modal Drawer for Settings / Support / About */}
      {activePanel && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg bg-[#171A22] border border-white/10 rounded-t-3xl sm:rounded-2xl p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">
                {activePanel === 'notifications' && 'Notification Settings'}
                {activePanel === 'privacy' && 'Privacy Settings'}
                {activePanel === 'help' && 'Help & Support'}
                {activePanel === 'about' && 'About Prime Games'}
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full bg-[#0B0D12] text-[#A0A5B1] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activePanel === 'notifications' && (
              <div className="space-y-3">
                <ToggleRow
                  label="In-Game Sound Effects"
                  description="Play synthesized audio feedback during gameplay"
                  checked={settings.soundEnabled}
                  onChange={(v) => onUpdateSettings({ soundEnabled: v })}
                />
                <ToggleRow
                  label="Daily Challenge Alerts"
                  description="Show reminders when new daily free brackets open"
                  checked={settings.dailyChallengeAlerts}
                  onChange={(v) => onUpdateSettings({ dailyChallengeAlerts: v })}
                />
                <ToggleRow
                  label="Arena Tournament Updates"
                  description="Track weekly championship stage progression"
                  checked={settings.arenaUpdates}
                  onChange={(v) => onUpdateSettings({ arenaUpdates: v })}
                />
              </div>
            )}

            {activePanel === 'privacy' && (
              <div className="space-y-4">
                <ToggleRow
                  label="Public Season Leaderboard"
                  description="Display your username and points in Prime Arena standings"
                  checked={settings.publicLeaderboard}
                  onChange={(v) => onUpdateSettings({ publicLeaderboard: v })}
                />
                <ToggleRow
                  label="Friend Activity Visibility"
                  description="Allow friends to view your unlocked cosmetic badges"
                  checked={settings.friendActivityVisible}
                  onChange={(v) => onUpdateSettings({ friendActivityVisible: v })}
                />
                <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">Reset Local Prototype Data</p>
                    <p className="text-xs text-[#A0A5B1]">Restore sample scores, history, and XP</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      setActivePanel(null);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-red-500/15 text-red-300 hover:bg-red-500/25 text-xs font-semibold cursor-pointer"
                  >
                    Reset Data
                  </button>
                </div>
              </div>
            )}

            {activePanel === 'help' && (
              <div className="space-y-4">
                <div className="bg-[#0B0D12]/60 border border-white/[0.06] rounded-xl p-3.5 space-y-2 text-xs text-[#A0A5B1]">
                  <p className="font-semibold text-white">How do games launch?</p>
                  <p>
                    Every title runs directly inside Prime Games with unified Pause, Sound, Restart, and Exit controls—no separate installs needed.
                  </p>
                </div>

                {supportSent ? (
                  <p className="text-sm text-emerald-400">
                    Thank you! Your feedback has been logged locally for this prototype.
                  </p>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!supportMessage.trim()) return;
                      setSupportSent(true);
                      setSupportMessage('');
                    }}
                    className="space-y-3"
                  >
                    <label className="block text-xs font-medium text-[#A0A5B1]">
                      Send feedback or report a game issue
                    </label>
                    <textarea
                      rows={3}
                      value={supportMessage}
                      onChange={(e) => setSupportMessage(e.target.value)}
                      placeholder="Describe your question or suggestion..."
                      className="w-full rounded-xl bg-[#0B0D12] border border-white/10 p-3 text-sm text-white placeholder-[#A0A5B1] focus:outline-none focus:border-[#FF781F]"
                    />
                    <button
                      type="submit"
                      className="w-full min-h-[42px] rounded-xl bg-[#FF781F] text-[#0B0D12] font-semibold text-xs cursor-pointer"
                    >
                      Submit Feedback
                    </button>
                  </form>
                )}
              </div>
            )}

            {activePanel === 'about' && (
              <div className="space-y-3 text-sm text-[#A0A5B1] leading-relaxed">
                <p className="font-display font-bold text-white text-base">
                  PRIME GAMES — Play. Compete. Discover. Achieve.
                </p>
                <p>
                  Prime Games is a multi-game casual entertainment hub designed for instant in-app play, free skill challenges, personal best tracking, and non-cash cosmetic progression.
                </p>
                <p>
                  This interactive prototype prepares modular game-engine launch hooks, local state persistence, and clean slots for future backend sync, accounts, and optional ad placements outside active gameplay.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#0B0D12]/60 border border-white/[0.05] rounded-xl px-4 py-3">
      <p className="text-xs text-[#A0A5B1]">{label}</p>
      <p className="mt-1 font-mono tabular-nums font-bold text-lg text-white">{value}</p>
    </div>
  );
}

function SettingsRow({
  icon: Icon,
  title,
  subtitle,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#0B0D12] border border-white/[0.06] flex items-center justify-center text-[#FF781F] shrink-0">
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white truncate">{title}</p>
          <p className="text-xs text-[#A0A5B1] truncate">{subtitle}</p>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-[#A0A5B1] shrink-0" aria-hidden="true" />
    </button>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#0B0D12]/60 border border-white/[0.05]">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">{label}</p>
        <p className="text-xs text-[#A0A5B1]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
          checked ? 'bg-[#FF781F]' : 'bg-[#2A2F3D]'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
