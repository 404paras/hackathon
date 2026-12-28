import { MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { lazy, Suspense, useEffect } from 'react';
import { LoadingBlock } from './components/ui/LoadingBlock';
import { AppProvider, useApp } from './context/AppContext';
import { ExplorePathsPage } from './features/dashboard/ExplorePathsPage';
import { HomeHubPage } from './features/dashboard/HomeHubPage';
import { LearningPathDetailPage } from './features/dashboard/LearningPathDetailPage';
import { Navbar } from './features/layout/Navbar';
import { OnboardingPage } from './features/onboarding/OnboardingPage';
import { useAppRouter } from './hooks/useAppRouter';
import { useServerWarmup } from './hooks/useServerWarmup';

// Studio and Settings are the heaviest screens and aren't needed for the first paint.
const TopicStudioPage = lazy(() =>
  import('./features/studio/TopicStudioPage').then((m) => ({ default: m.TopicStudioPage }))
);
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function BrainArcadeShell() {
  const { user, hydrating, rehydrateSession } = useApp();
  const warmup = useServerWarmup();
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

  // If initial boot happened while Render was cold-starting, re-hydrate once the server wakes up.
  useEffect(() => {
    if (warmup.recoveredFromColdStart && !user) {
      void rehydrateSession();
    }
  }, [warmup.recoveredFromColdStart, user, rehydrateSession]);

  if (hydrating) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-3">
          {warmup.waking && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 rounded-2xl border-[2.5px] border-[#111] bg-[#FFE866] px-4 py-2.5 text-center font-mono text-xs font-extrabold shadow-[3px_3px_0_#111]"
            >
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              <span>
                Waking up the server (free tier) — ~30s…
                {warmup.elapsedSec > 0 ? ` (${warmup.elapsedSec}s)` : ''}
              </span>
            </div>
          )}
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

      {warmup.waking && (
        <div
          role="status"
          className="border-b-[2.5px] border-[#111] bg-[#FFE866] px-4 py-2.5 text-center"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 font-mono text-xs font-extrabold text-[#111]">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            <span>
              Waking up the server (free tier) — ~30s…
              {warmup.elapsedSec > 0 ? ` (${warmup.elapsedSec}s)` : ''}
            </span>
          </div>
        </div>
      )}

      <div className="flex-1">
        <Suspense
          fallback={
            <main className="mx-auto max-w-4xl px-3 py-8 sm:px-5">
              <LoadingBlock title="Loading..." subtitle="Getting this screen ready." />
            </main>
          }
        >
        {!user ? (
          <OnboardingPage onComplete={(topic) => (topic ? goTopic(topic) : route.name === 'home' ? goHome(true) : undefined)} />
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
            onExplorePaths={goExplorePaths}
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
        </Suspense>
      </div>

      <footer className="mt-10 border-t-2 border-[#111]/15 py-5 text-center font-mono text-[11px] font-bold text-[#555]">
        BrainArcade · Powered by Sarvam AI Models
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrainArcadeShell />
      </AppProvider>
    </MotionConfig>
  );
}
