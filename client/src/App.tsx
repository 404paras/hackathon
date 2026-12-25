import { useState } from 'react';
import { LoadingBlock } from './components/ui/LoadingBlock';
import { AppProvider, useApp } from './context/AppContext';
import { HomeHubPage } from './features/dashboard/HomeHubPage';
import { Navbar } from './features/layout/Navbar';
import { OnboardingPage } from './features/onboarding/OnboardingPage';
import { TopicStudioPage } from './features/studio/TopicStudioPage';

function BrainArcadeShell() {
  const { user, hydrating } = useApp();
  const [activeTopic, setActiveTopic] = useState<string | null>(null);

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
      <Navbar onGoHome={() => setActiveTopic(null)} />

      <div className="flex-1 pt-[64px] sm:pt-[68px]">
        {!user ? (
          <OnboardingPage onComplete={() => setActiveTopic(null)} />
        ) : activeTopic ? (
          <TopicStudioPage
            topicTitle={activeTopic}
            onBackHome={() => setActiveTopic(null)}
            onOpenTopic={(title) => setActiveTopic(title)}
          />
        ) : (
          <HomeHubPage onOpenTopic={(title) => setActiveTopic(title)} />
        )}
      </div>

      <footer className="mt-10 border-t-2 border-[#111]/15 py-5 text-center font-mono text-[11px] font-bold text-[#555]">
        BrainArcade · Powered by 5 Sarvam AI Models (105B · Conversations · Bulbul v4 · Saaras v4 · Mayura)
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
