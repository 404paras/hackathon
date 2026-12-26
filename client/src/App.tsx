import { LoadingBlock } from './components/ui/LoadingBlock';
import { AppProvider, useApp } from './context/AppContext';
import { ExplorePathsPage } from './features/dashboard/ExplorePathsPage';
import { HomeHubPage } from './features/dashboard/HomeHubPage';
import { LearningPathDetailPage } from './features/dashboard/LearningPathDetailPage';
import { Navbar } from './features/layout/Navbar';
import { OnboardingPage } from './features/onboarding/OnboardingPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TopicStudioPage } from './features/studio/TopicStudioPage';
import { useAppRouter } from './hooks/useAppRouter';

function BrainArcadeShell() {
  const { user, hydrating } = useApp();
  const {
    route,
    canGoBack,
    goHome,
    goExplorePaths,
    goPathDetail,
    goTopic,
    goSettings,
    goBack,
  } = useAppRouter();

  if (hydrating) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <LoadingBlock
            title="Booting BrainArcade..."
            subtitle="Restoring your learning streak and stamp book."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <Navbar
        canGoBack={canGoBack}
        isSettingsActive={route.name === 'settings'}
        onGoBack={goBack}
        onGoHome={() => goHome()}
        onOpenSettings={goSettings}
      />

      <div className="flex-1">
        {!user ? (
          <OnboardingPage onComplete={() => goHome(true)} />
        ) : route.name === 'topic' ? (
          <TopicStudioPage
            topicTitle={route.topicTitle}
            tab={route.tab}
            onChangeTab={(tab) => goTopic(route.topicTitle, tab, true)}
            onBackHome={() => goHome()}
            onOpenTopic={goTopic}
          />
        ) : route.name === 'pathDetail' ? (
          <LearningPathDetailPage
            pathId={route.pathId}
            onStartTopic={goTopic}
            onOpenSettings={() => goSettings('track')}
          />
        ) : route.name === 'explorePaths' ? (
          <ExplorePathsPage
            onOpenPathDetail={goPathDetail}
            onOpenSettings={() => goSettings('track')}
          />
        ) : route.name === 'settings' ? (
          <SettingsPage
            initialTab={route.tab}
            onSelectTab={(tab) => goSettings(tab)}
            onSavedTrack={goExplorePaths}
          />
        ) : (
          <HomeHubPage
            onOpenTopic={goTopic}
            onOpenExplorePaths={goExplorePaths}
            onOpenPathDetail={goPathDetail}
          />
        )}
      </div>

      <footer className="mt-10 border-t-2 border-[#111]/15 py-5 text-center font-mono text-[11px] font-bold text-[#555]">
        BrainArcade · Powered by Sarvam AI Models
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrainArcadeShell />
    </AppProvider>
  );
}
