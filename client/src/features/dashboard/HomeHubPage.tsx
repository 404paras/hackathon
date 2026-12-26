import {
  ArrowRight,
  Compass,
  Eye,
  Mic,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Star,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { LoadingBlock } from '../../components/ui/LoadingBlock';
import { QUICK_TOPIC_SUGGESTIONS } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { useApp } from '../../context/AppContext';
import type { StudioTab } from '../../hooks/useAppRouter';
import { useDashboardTranslation } from '../../hooks/useTopicTranslation';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { authApi } from '../../services/api/authApi';
import { sarvamApi } from '../../services/api/sarvamApi';
import { topicApi } from '../../services/api/topicApi';
import { lastTopicKey, readStored, type LastTopic } from '../../utils/studyProgress';
import { CollectionShelf } from './CollectionShelf';
import { DailySparkCard } from './DailySparkCard';
import { CurrentLearningPathCard } from './LearningPathView';

const STUDIO_TABS: readonly StudioTab[] = ['brief', 'deepDive', 'arcade', 'quiz'];

interface HomeHubPageProps {
  onOpenTopic: (topicTitle: string, tab?: StudioTab) => void;
  onOpenExplorePaths: () => void;
  onOpenPathDetail: (pathId: string) => void;
}

/**
 * Clean, balanced BrainArcade Home Hub (`/`):
 * 1) Greeting + Quick Search / Voice bar
 * 2) Today's Daily Spark (strictly drives the Daily Streak)
 * 3) Current Learning Path (balanced full-width card -> "Continue Learning" opens `/paths/:id`)
 * 4) Symmetrical Bottom Split: Explore Learning Paths gateway (`/paths`) + Mastery Seals & Zine Shelf
 */
export function HomeHubPage({
  onOpenTopic,
  onOpenExplorePaths,
  onOpenPathDetail,
}: HomeHubPageProps) {
  const { user, dashboard, refreshDashboard, setSessionUser, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [shuffling, setShuffling] = useState(false);
  const [transcribingVoice, setTranscribingVoice] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);

  const voice = useVoiceRecorder(async (blob) => {
    try {
      setTranscribingVoice(true);
      const { transcript } = await sarvamApi.transcribeTopic(blob);
      if (transcript.trim()) {
        setQuery(transcript.trim());
        showToast(`Heard: "${transcript.trim()}" — opening brief!`, 'success');
        onOpenTopic(transcript.trim());
      } else {
        showToast('Could not hear a topic. Try speaking again.', 'error');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Voice search failed', 'error');
    } finally {
      setTranscribingVoice(false);
    }
  });

  const activeLang = user?.preferredLang ?? 'en-IN';
  const ui = getUi(activeLang);
  const { dashboard: displayDashboard, translating: translatingHub } = useDashboardTranslation(
    dashboard,
    QUICK_TOPIC_SUGGESTIONS,
    activeLang
  );

  if (!user || !dashboard || !displayDashboard) {
    return (
      <main className="mx-auto max-w-6xl px-3 py-8 sm:px-5">
        <LoadingBlock
          title="Building Your Learning Paths..."
          subtitle="Sequencing your Recommended & tailored study tracks."
        />
      </main>
    );
  }

  const allPaths = displayDashboard.learningPaths ?? [displayDashboard.learningPath];

  // "Continue where you left off": last-opened topic, unless it's already mastered.
  const last = readStored<LastTopic>(lastTopicKey(user.id));
  const resume =
    last &&
    typeof last.title === 'string' &&
    STUDIO_TABS.includes(last.tab) &&
    !dashboard.progress.some((p) => p.topicSlug === last.slug && p.status === 'mastered')
      ? last
      : null;
  const resumeTabLabel = resume
    ? {
        brief: ui.tabBrief,
        deepDive: ui.tabDeepDive,
        arcade: ui.tabArcade,
        quiz: ui.tabQuiz,
      }[resume.tab]
    : '';
  const activePathId = displayDashboard.activeLearningPathId ?? displayDashboard.learningPath.id;
  const exploreTracks = allPaths
    .filter((t) => t.id !== activePathId)
    .sort((a, b) => Number(b.recommended) - Number(a.recommended));

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onOpenTopic(query.trim());
  };

  const handleShuffleSpark = async () => {
    try {
      setShuffling(true);
      await topicApi.generateDailySpark({
        userId: user.id,
        shuffle: true,
        excludeTitles: [dashboard.dailySpark.title],
      });
      await refreshDashboard(user.id);
      showToast('Fresh Daily Spark ready! Master it today to grow your streak.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not shuffle Daily Spark', 'error');
    } finally {
      setShuffling(false);
    }
  };

  const handleResetDemo = async () => {
    try {
      setResettingDemo(true);
      const { user: freshDemo } = await authApi.enterDemo(true);
      setSessionUser(freshDemo);
      await refreshDashboard(freshDemo.id);
      showToast('Demo account reset to Day 6 · 4/6 modules mastered!', 'success');
    } catch {
      showToast('Could not reset demo data', 'error');
    } finally {
      setResettingDemo(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-3 py-5 sm:px-5 sm:py-7 space-y-6">
      {/* 1. Greeting + Quick Search / Voice Bar */}
      <div className="space-y-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#555]">
              {ui.welcomeBack}, {user.name} · {user.level}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
                {ui.readyForStamp}
              </h1>
              {translatingHub && <ArcadeBadge tone="lavender">{ui.translating}</ArcadeBadge>}
            </div>
          </div>

          {user.isDemo && (
            <ArcadeButton
              variant="white"
              onClick={handleResetDemo}
              disabled={resettingDemo}
              className="self-start sm:self-auto text-xs px-3 py-2"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${resettingDemo ? 'animate-spin' : ''}`} />
              {ui.resetDemo}
            </ArcadeButton>
          )}
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col sm:flex-row gap-2 rounded-2xl border-[2.5px] border-[#111] bg-white p-2 shadow-[4px_4px_0_#111]"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={ui.searchPlaceholder}
              className="w-full rounded-xl border-2 border-transparent bg-[#FFFDF5] pl-10 pr-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#111]"
            />
          </div>

          <div className="flex gap-2">
            <ArcadeButton
              type="button"
              variant={voice.recording ? 'coral' : 'lavender'}
              onClick={voice.recording ? voice.stopRecording : voice.startRecording}
              disabled={transcribingVoice}
              title={ui.voiceSearchHint}
              className="shrink-0 !py-2.5"
            >
              {voice.recording ? (
                <>
                  <Square className="h-4 w-4 fill-current" />
                  {voice.seconds}s
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  <span>{transcribingVoice ? ui.listening : ui.speak}</span>
                </>
              )}
            </ArcadeButton>

            <ArcadeButton type="submit" variant="ink" className="flex-1 sm:flex-none !py-2.5">
              {ui.learnIt}
            </ArcadeButton>
          </div>
        </form>

        {voice.error && <p className="text-xs font-bold text-[#B91C1C]">{voice.error}</p>}
      </div>

      {/* 1b. Resume the last unfinished topic exactly where you left it */}
      {resume && (
        <button
          type="button"
          onClick={() => onOpenTopic(resume.title, resume.tab)}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border-[2.5px] border-[#111] bg-[#A7F3D0] px-4 py-3 text-left shadow-[4px_4px_0_#111] cursor-pointer transition hover:bg-[#FFE866]"
        >
          <span className="min-w-0">
            <span className="block font-mono text-[11px] font-extrabold uppercase text-[#047857]">
              ↺ {ui.continueWhereLeftOff}
            </span>
            <span className="block truncate font-display text-base font-extrabold">
              {resume.title} · {resumeTabLabel}
            </span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      )}

      {/* 2. Today's Daily Spark — Strictly Powers the Daily Learning Streak */}
      <DailySparkCard
        spark={displayDashboard.dailySpark}
        canonicalTitle={dashboard.dailySpark.title}
        streakCount={user.streakCount}
        language={activeLang}
        shuffling={shuffling}
        onStart={onOpenTopic}
        onShuffle={handleShuffleSpark}
      />

      {/* 3. Current Learning Path — Full-Width Balanced Card -> Opens `/paths/:id` */}
      <CurrentLearningPathCard
        path={displayDashboard.learningPath}
        onContinueLearning={onOpenPathDetail}
      />

      {/* 4. Balanced Bottom Row: Explore Learning Paths (Left 7 cols) + Collection Shelf (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <ArcadeCard tone="white" className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[#FF6B4A]" />
                  <h2 className="font-display text-xl font-extrabold">{ui.exploreLearningPaths}</h2>
                </div>
                <p className="text-xs text-[#555] mt-0.5">
                  {ui.exploreLearningPathsDesc}
                </p>
              </div>

              <ArcadeButton
                type="button"
                variant="yellow"
                onClick={onOpenExplorePaths}
                className="!py-2 !px-3.5 text-xs shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {ui.exploreAllPaths}
                <ArrowRight className="h-3.5 w-3.5" />
              </ArcadeButton>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {exploreTracks.map((track) => (
                <div
                  key={track.id}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#111] bg-[#FFFDF5] p-3.5 shadow-[2px_2px_0_#111] hover:bg-white transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border border-[#111] px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase ${
                          track.recommended ? 'bg-[#FFE866]' : 'bg-[#DDD6FE]'
                        }`}
                      >
                        {track.recommended && <Star className="h-2.5 w-2.5 fill-current" />}
                        {track.recommended ? ui.recommended : track.focusTag}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-[#555]">
                        {ui.modulesCount(track.totalCount)}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-extrabold leading-snug">
                      {track.title}
                    </h3>
                    <p className="text-xs text-[#444] line-clamp-2 leading-relaxed">
                      {track.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenPathDetail(track.id)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#111] bg-white py-2 font-display text-xs font-extrabold text-[#111] shadow-[2px_2px_0_#111] hover:bg-[#FFE866] cursor-pointer transition"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {ui.checkWhatsInside}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </ArcadeCard>
        </div>

        <div className="lg:col-span-5">
          <CollectionShelf
            progress={displayDashboard.progress}
            canonicalProgress={dashboard.progress}
            onSelectTopic={onOpenTopic}
          />
        </div>
      </div>
    </main>
  );
}
