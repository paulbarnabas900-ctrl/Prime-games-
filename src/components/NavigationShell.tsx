import React from 'react';
import { BookmarkCheck, Gamepad2, LayoutGrid, Trophy, User } from 'lucide-react';
import { NavTab, PlayerProfile } from '../types/prime';

interface NavigationShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  profile: PlayerProfile;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Gamepad2 },
  { id: 'arena', label: 'Arena', icon: Trophy },
  { id: 'categories', label: 'Categories', icon: LayoutGrid },
  { id: 'my-games', label: 'My Games', icon: BookmarkCheck },
  { id: 'profile', label: 'Profile', icon: User },
];

export const NavigationShell: React.FC<NavigationShellProps> = ({
  activeTab,
  onSelectTab,
  profile,
  children,
}) => {
  return (
    <div className="min-h-screen bg-[#0B0D12] text-white flex flex-col">
      {/* Desktop Top Navigation Bar — 3-zone contract */}
      <header className="hidden md:block sticky top-0 z-40 bg-[#0B0D12]/90 backdrop-blur-md border-b border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="font-display font-extrabold text-xl tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF781F] rounded-md px-1"
          >
            PRIME GAMES
          </button>

          <nav aria-label="Primary Navigation" className="flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF781F] rounded-md ${
                    isActive ? 'text-[#FF781F]' : 'text-[#A0A5B1] hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[13px] h-0.5 bg-[#FF781F] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              aria-label="Open player profile"
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-[#171A22] border border-white/[0.08] hover:border-[#FF781F]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF781F]"
            >
              <img
                src={profile.avatarUrl}
                alt={profile.username}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover"
              />
              <span className="text-xs font-medium text-white">Lv. {profile.level}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Header */}
      <header className="md:hidden sticky top-0 z-30 bg-[#0B0D12]/90 backdrop-blur-md border-b border-white/[0.06] px-4 h-13 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-display font-extrabold text-lg tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          PRIME GAMES
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          aria-label="Open player profile"
          className="flex items-center gap-2 min-h-[40px] pl-1 pr-2.5 rounded-full bg-[#171A22] border border-white/[0.08] cursor-pointer"
        >
          <img
            src={profile.avatarUrl}
            alt={profile.username}
            referrerPolicy="no-referrer"
            className="w-7 h-7 rounded-full object-cover"
          />
          <span className="text-xs font-medium tabular-nums text-white">Lv. {profile.level}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 pt-5 pb-28 md:pb-12">
        {children}
      </main>

      {/* Mobile Floating Dark Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-3 left-3 right-3 z-40"
      >
        <div className="mx-auto max-w-md bg-[#141720]/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl shadow-black/60 px-1.5 py-1.5 grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF781F] ${
                  isActive
                    ? 'bg-[#FF781F]/14 text-[#FF781F]'
                    : 'text-[#A0A5B1] hover:text-white'
                }`}
              >
                <Icon className="w-[20px] h-[20px]" aria-hidden="true" />
                <span className="text-[10px] font-medium leading-none tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
