import { FileUp, Mic, Search, Square } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { DashboardPending } from './DashboardPending';
import { QUICK_TOPIC_SUGGESTIONS } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { useApp } from '../../context/AppContext';
import type { StudioTab } from '../../hooks/useAppRouter';
import { useDashboardTranslation } from '../../hooks/useTopicTranslation';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { authApi } from '../../services/api/authApi';
import { sarvamApi } from '../../services/api/sarvamApi';
import { topicApi } from '../../services/api/topicApi';
import { clearStored, lastTopicKey, readStored, type LastTopic } from '../../utils/studyProgress';
import { CollectionShelf } from './CollectionShelf';
import { MemoryCheckCard, pickMemoryCheck } from './MemoryCheckCard';
import { NextActionHero } from './NextActionHero';
import { NotesUploadModal } from './NotesUploadModal';
import { PathTrail } from './PathTrail';

const STUDIO_TABS: readonly StudioTab[] = ['brief', 'deepDive', 'arcade', 'quiz'];

interface HomeHubPageProps {
  onOpenTopic: (topicTitle: string, tab?: StudioTab) => void;
  onOpenExplorePaths: () => void;
  onOpenPathDetail: (pathId: string) => void;
}

/**
 * Home Hub (`/`): greeting + search → one "next best step" hero → track trail (+ memory check)
 * → compact shelf row (stamps/zines + other paths).
 */
export function HomeHubPage({
  onOpenTopic,
  onOpenExplorePaths,
  onOpenPathDetail,
}: HomeHubPageProps) {
  const {
    user,
    dashboard,
    refreshDashboard,
    setSessionUser,
    setLastQueryUnderstanding,
    showToast,
  } = useApp();
  const [query, setQuery] = useState('');
  const [resolvingQuery, setResolvingQuery] = useState(false);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [shuffling, setShuffling] = useState(false);
  const [preferSpark, setPreferSpark] = useState(false);
  const [transcribingVoice, setTranscribingVoice] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const seenSparksRef = useRef<string[]>([]);

  const voice = useVoiceRecorder(async (blob) => {
    try {
      setTranscribingVoice(true);
      const { transcript, understanding } = await sarvamApi.transcribeTopic(blob);
      const trimmed = transcript.trim();
      if (trimmed) {
        setQuery(trimmed);
        const targetTitle = understanding?.canonicalTitle?.trim() || trimmed;
        setLastQueryUnderstanding(understanding?.wasTransformed ? understanding : null);
        showToast(
          understanding?.wasTransformed
            ? `Heard "${trimmed}" → opening ${targetTitle}!`
            : `Heard: "${trimmed}" — opening brief!`,
          'success'
        );
        onOpenTopic(targetTitle);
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
    return <DashboardPending title="Building Your Learning Paths..." subtitle="Sequencing your Recommended & tailored study tracks." />;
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
  const activePathId = displayDashboard.activeLearningPathId ?? displayDashboard.learningPath.id;
  const otherPaths = allPaths
    .filter((t) => t.id !== activePathId)
    .sort((x, y) => Number(y.recommended) - Number(x.recommended));
  const memory = pickMemoryCheck(dashboard.progress, user.id);
  const memoryShown =
    memory && (displayDashboard.progress.find((p) => p.id === memory.p.id)?.topicTitle ?? memory.p.topicTitle);

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || resolvingQuery) return;
    try {
      setResolvingQuery(true);
      const understanding = await sarvamApi.understandQuery(trimmed);
      setLastQueryUnderstanding(understanding.wasTransformed ? understanding : null);
      onOpenTopic(understanding.canonicalTitle || trimmed);
    } catch {
      setLastQueryUnderstanding(null);
      onOpenTopic(trimmed);
    } finally {
      setResolvingQuery(false);
    }
  };

  const handleShuffleSpark = async () => {
    try {
      setShuffling(true);
      const currentTitle = dashboard.dailySpark.title;
      if (currentTitle && !seenSparksRef.current.includes(currentTitle)) {
        seenSparksRef.current = [...seenSparksRef.current, currentTitle].slice(-12);
      }
      const { dailySpark: nextSpark } = await topicApi.generateDailySpark({
        userId: user.id,
        shuffle: true,
        excludeTitles: seenSparksRef.current,
      });
      if (nextSpark?.title && !seenSparksRef.current.includes(nextSpark.title)) {
        seenSparksRef.current = [...seenSparksRef.current, nextSpark.title].slice(-12);
      }
      // Focus the hero on the newly generated spark instead of staying pinned on `resume`
      setPreferSpark(true);
      await refreshDashboard(user.id);
      showToast(
        nextSpark?.title
          ? `Fresh Daily Spark: ${nextSpark.title}!`
          : 'Fresh Daily Spark ready! Master it today to grow your streak.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not shuffle Daily Spark', 'error');
    } finally {
      setShuffling(false);
    }
  };

  const handleResetDemo = async () => {
    try {
      setResettingDemo(true);
      clearStored(lastTopicKey(user.id));
      seenSparksRef.current = [];
      setPreferSpark(false);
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
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={resettingDemo}
              className="self-start font-mono text-[11px] font-bold text-[#555] underline decoration-dotted underline-offset-2 cursor-pointer hover:text-[#111] disabled:opacity-50 sm:self-auto"
            >
              {resettingDemo ? '…' : ui.resetDemo}
            </button>
          )}
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col sm:flex-row gap-2 rounded-2xl border-[2.5px] border-[#111] bg-white p-2 shadow-[4px_4px_0_#111]"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555]" />
            <input
              ref={searchRef}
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

            <ArcadeButton
              type="button"
              variant="mint"
              onClick={() => setNotesModalOpen(true)}
              aria-label="Study My Notes (PDF or Photo)"
              title="Upload a PDF or photo of your notes to build a custom Learning Path"
              className="shrink-0 !py-2.5"
            >
              <FileUp className="h-4 w-4" />
              <span className="hidden sm:inline">{ui.notesBtn}</span>
            </ArcadeButton>

            <ArcadeButton
              type="submit"
              variant="ink"
              disabled={resolvingQuery}
              className="flex-1 sm:flex-none !py-2.5"
            >
              {resolvingQuery ? ui.sparking : ui.learnIt}
            </ArcadeButton>
          </div>
        </form>

        <NotesUploadModal
          open={notesModalOpen}
          defaultLang={activeLang}
          onClose={() => setNotesModalOpen(false)}
          onCreated={(res) => {
            setNotesModalOpen(false);
            setSessionUser(res.dashboard.user);
            void refreshDashboard(res.dashboard.user.id);
            showToast(
              `Created "${res.path.title}" (${res.path.modules.length} modules) from ${res.pageCount} page${res.pageCount === 1 ? '' : 's'}!`,
              'success'
            );
            onOpenPathDetail(res.path.id);
          }}
        />

        {voice.error && <p className="text-xs font-bold text-[#B91C1C]">{voice.error}</p>}
      </div>

      {/* 2. One next best step (resume > today's spark > active track module) */}
      <NextActionHero
        dashboard={dashboard}
        display={displayDashboard}
        resume={resume}
        preferSpark={preferSpark}
        language={activeLang}
        shuffling={shuffling}
        onOpenTopic={onOpenTopic}
        onShuffle={handleShuffleSpark}
        onFocusSearch={() => searchRef.current?.focus()}
      />

      {/* 3. Track trail (+ memory check when something is due) */}
      <div className={memory ? 'grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[1.6fr_1fr]' : ''}>
        <PathTrail
          path={displayDashboard.learningPath}
          canonical={dashboard.learningPath}
          language={activeLang}
          onOpenTopic={onOpenTopic}
          onOpenPathDetail={onOpenPathDetail}
        />
        {memory && memoryShown && (
          <MemoryCheckCard
            item={memory}
            shownTitle={memoryShown}
            language={activeLang}
            onRecall={(title) => onOpenTopic(title, 'quiz')}
          />
        )}
      </div>

      {/* 4. Compact shelf row */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2">
        <CollectionShelf
          progress={displayDashboard.progress}
          canonicalProgress={dashboard.progress}
          onSelectTopic={onOpenTopic}
        />

        {otherPaths.length > 0 && (
          <ArcadeCard tone="white" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-mono text-xs font-extrabold uppercase">{ui.shelfOtherPaths}</h2>
              <button
                type="button"
                onClick={onOpenExplorePaths}
                className="font-mono text-xs font-extrabold text-[#6D28D9] cursor-pointer hover:underline"
              >
                {ui.exploreAllPaths} →
              </button>
            </div>
            {otherPaths.slice(0, 3).map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => onOpenPathDetail(track.id)}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border-2 border-[#111] bg-[#FFFDF5] px-3 py-2 text-left cursor-pointer transition hover:bg-[#FFE866]"
              >
                <span className="min-w-0">
                  <span className="block truncate font-display text-sm font-extrabold">{track.title}</span>
                  <span className="font-mono text-[10px] font-bold text-[#555]">
                    {track.completedCount}/{track.totalCount} · {ui.modulesCount(track.totalCount)}
                  </span>
                </span>
                <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full border-[1.5px] border-[#111] bg-white">
                  <span
                    className="block h-full bg-[#111]"
                    style={{ width: `${track.totalCount ? (track.completedCount / track.totalCount) * 100 : 0}%` }}
                  />
                </span>
              </button>
            ))}
          </ArcadeCard>
        )}
      </div>
    </main>
  );
}
