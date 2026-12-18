import { useState } from 'react';
import { ArenaView } from './components/ArenaView';
import { CategoriesView } from './components/CategoriesView';
import { GameExperienceModal } from './components/GameExperienceModal';
import { HomeView } from './components/HomeView';
import { MyGamesView } from './components/MyGamesView';
import { NavigationShell } from './components/NavigationShell';
import { ProfileView } from './components/ProfileView';
import { usePrimeStore } from './hooks/usePrimeStore';
import { GameCategory, GameItem, NavTab } from './types/prime';

export default function App() {
  const {
    favourites,
    savedGames,
    recentlyPlayed,
    bestScores,
    history,
    challenges,
    achievements,
    profile,
    settings,
    toggleFavourite,
    toggleSaved,
    recordGameSession,
    updateProfile,
    updateSettings,
    selectPlanPreview,
    resetDemoData,
  } = usePrimeStore();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedCategory, setSelectedCategory] = useState<GameCategory>('Puzzle');
  const [activeGame, setActiveGame] = useState<GameItem | null>(null);

  const handleNavigateCategory = (category: GameCategory) => {
    setSelectedCategory(category);
    setActiveTab('categories');
  };

  return (
    <>
      <NavigationShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        profile={profile}
      >
        {activeTab === 'home' && (
          <HomeView
            recentlyPlayedIds={recentlyPlayed}
            favourites={favourites}
            bestScores={bestScores}
            challenges={challenges}
            onPlayGame={setActiveGame}
            onToggleFavourite={toggleFavourite}
            onNavigateCategory={handleNavigateCategory}
            onOpenArena={() => setActiveTab('arena')}
          />
        )}

        {activeTab === 'arena' && (
          <ArenaView
            challenges={challenges}
            achievements={achievements}
            profile={profile}
            onPlayGame={setActiveGame}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesView
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            favourites={favourites}
            bestScores={bestScores}
            onPlayGame={setActiveGame}
            onToggleFavourite={toggleFavourite}
          />
        )}

        {activeTab === 'my-games' && (
          <MyGamesView
            recentlyPlayedIds={recentlyPlayed}
            favourites={favourites}
            savedGames={savedGames}
            history={history}
            bestScores={bestScores}
            onPlayGame={setActiveGame}
            onToggleFavourite={toggleFavourite}
            onToggleSaved={toggleSaved}
            onDiscoverGames={() => setActiveTab('home')}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={profile}
            achievements={achievements}
            settings={settings}
            onUpdateProfile={updateProfile}
            onUpdateSettings={updateSettings}
            onSelectPlanPreview={selectPlanPreview}
            onResetDemo={resetDemoData}
          />
        )}
      </NavigationShell>

      {activeGame && (
        <GameExperienceModal
          game={activeGame}
          soundEnabled={settings.soundEnabled}
          bestScore={bestScores[activeGame.id] ?? 0}
          onToggleSound={(enabled) => updateSettings({ soundEnabled: enabled })}
          onRecordSession={recordGameSession}
          onExit={() => setActiveGame(null)}
        />
      )}
    </>
  );
}
