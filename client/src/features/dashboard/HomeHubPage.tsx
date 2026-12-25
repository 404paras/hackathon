import { Award, Flame, Mic, RotateCcw, Search, Square, Target, Zap } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { LoadingBlock } from '../../components/ui/LoadingBlock';
import { QUICK_TOPIC_SUGGESTIONS } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { useApp } from '../../context/AppContext';
import { useDashboardTranslation } from '../../hooks/useTopicTranslation';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { authApi } from '../../services/api/authApi';
import { sarvamApi } from '../../services/api/sarvamApi';
import { topicApi } from '../../services/api/topicApi';
import { DailySparkCard } from './DailySparkCard';
import { SkillMap } from './SkillMap';
import { StampBook } from './StampBook';

interface HomeHubPageProps {
  onOpenTopic: (topicTitle: string) => void;
}

/**
 * BrainArcade Home Hub: Daily Spark + Custom/Voice Topic Search + Stats + Skill Map + Stamp Book.
 * Responsive across phones (stacked), tablets (2-col), and desktop (12-col split).
 */
export function HomeHubPage({ onOpenTopic }: HomeHubPageProps) {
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
  const {
    dashboard: displayDashboard,
    quickTopics: displayQuickTopics,
    translating: translatingHub,
  } = useDashboardTranslation(dashboard, QUICK_TOPIC_SUGGESTIONS, activeLang);

  if (!user || !dashboard || !displayDashboard) {
    return (
      <main className="mx-auto max-w-6xl px-3 py-8 sm:px-5">
        <LoadingBlock
          title="Loading Your BrainArcade..."
          subtitle="Fetching today’s Daily Spark and Skill Constellation."
        />
      </main>
    );
  }

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onOpenTopic(query.trim());
  };

  const handleShuffle = async () => {
    try {
      setShuffling(true);
      await topicApi.generateDailySpark({
        userId: user.id,
        shuffle: true,
        excludeTitles: [dashboard.dailySpark.title],
      });
      await refreshDashboard(user.id);
      showToast('Fresh Daily Spark unlocked!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not shuffle spark', 'error');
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
      showToast('Demo account reset to Day 6 · 420 XP!', 'success');
    } catch {
      showToast('Could not reset demo data', 'error');
    } finally {
      setResettingDemo(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-3 py-5 sm:px-5 sm:py-8 space-y-6">
      {/* Greeting + Compact Stats Strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#555]">
            {ui.welcomeBack}, {user.name} · {user.level}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
              {ui.readyForStamp}
            </h2>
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

      {/* Responsive 2x2 → 4-col Stat Mini-Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <ArcadeCard compact tone="coral" className="flex items-center gap-3">
          <Flame className="h-6 w-6 shrink-0 text-[#FF6B4A] fill-[#FF6B4A]" />
          <div>
            <div className="font-display text-xl font-extrabold leading-none">
              {displayDashboard.stats.streakCount}d
            </div>
            <div className="font-mono text-[10px] font-bold uppercase text-[#444]">{ui.streak}</div>
          </div>
        </ArcadeCard>
        <ArcadeCard compact tone="mint" className="flex items-center gap-3">
          <Zap className="h-6 w-6 shrink-0 text-[#111] fill-[#FFE866]" />
          <div>
            <div className="font-display text-xl font-extrabold leading-none">
              {displayDashboard.stats.totalXp}
            </div>
            <div className="font-mono text-[10px] font-bold uppercase text-[#444]">{ui.totalXp}</div>
          </div>
        </ArcadeCard>
        <ArcadeCard compact tone="lavender" className="flex items-center gap-3">
          <Award className="h-6 w-6 shrink-0 text-[#6D28D9]" />
          <div>
            <div className="font-display text-xl font-extrabold leading-none">
              {displayDashboard.stats.masteredCount}
            </div>
            <div className="font-mono text-[10px] font-bold uppercase text-[#444]">{ui.mastered}</div>
          </div>
        </ArcadeCard>
        <ArcadeCard compact tone="white" className="flex items-center gap-3">
          <Target className="h-6 w-6 shrink-0 text-[#047857]" />
          <div>
            <div className="font-display text-xl font-extrabold leading-none">
              {displayDashboard.stats.quizAccuracy}%
            </div>
            <div className="font-mono text-[10px] font-bold uppercase text-[#444]">{ui.accuracy}</div>
          </div>
        </ArcadeCard>
      </div>

      {/* Main Responsive Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Hero Daily Spark */}
          <DailySparkCard
            spark={displayDashboard.dailySpark}
            canonicalTitle={dashboard.dailySpark.title}
            language={activeLang}
            shuffling={shuffling}
            onStart={onOpenTopic}
            onShuffle={handleShuffle}
          />

          {/* Custom Topic + 🎤 Voice Search Bar */}
          <ArcadeCard tone="white">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <ArcadeBadge tone="coral">{ui.exploreAnything}</ArcadeBadge>
              <span className="font-mono text-[11px] font-bold text-[#555]">
                {ui.voiceSearchHint}
              </span>
            </div>

            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={ui.searchPlaceholder}
                  className="arcade-input w-full pl-10 pr-3.5 py-2.5 text-sm sm:text-base"
                />
              </div>

              <div className="flex gap-2">
                <ArcadeButton
                  type="button"
                  variant={voice.recording ? 'coral' : 'lavender'}
                  onClick={voice.recording ? voice.stopRecording : voice.startRecording}
                  disabled={transcribingVoice}
                  title={ui.voiceSearchHint}
                  className="shrink-0"
                >
                  {voice.recording ? (
                    <>
                      <Square className="h-4 w-4 fill-current" />
                      {voice.seconds}s
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      <span className="sm:hidden lg:inline">
                        {transcribingVoice ? ui.listening : ui.speak}
                      </span>
                    </>
                  )}
                </ArcadeButton>

                <ArcadeButton type="submit" variant="ink" className="flex-1 sm:flex-none">
                  {ui.learnIt}
                </ArcadeButton>
              </div>
            </form>

            {voice.error && (
              <p className="mt-2 text-xs font-bold text-[#B91C1C]">{voice.error}</p>
            )}

            <div className="mt-3 flex flex-wrap gap-1.5">
              {displayQuickTopics.map((label, idx) => (
                <button
                  key={QUICK_TOPIC_SUGGESTIONS[idx]}
                  type="button"
                  onClick={() => onOpenTopic(QUICK_TOPIC_SUGGESTIONS[idx])}
                  className="rounded-lg border-2 border-[#111] bg-[#FFFDF5] px-2.5 py-1 text-xs font-bold cursor-pointer hover:bg-[#FFE866] transition"
                >
                  {label}
                </button>
              ))}
            </div>
          </ArcadeCard>

          {/* Interactive Skill Map */}
          <SkillMap
            nodes={displayDashboard.skillMap.nodes}
            canonicalTitles={dashboard.skillMap.nodes.map((n) => n.title)}
            fieldOfStudy={user.fieldOfStudy}
            language={activeLang}
            onSelectTopic={onOpenTopic}
          />
        </div>

        {/* Right Rail: Stamp Book */}
        <div className="lg:col-span-4 space-y-6">
          <StampBook
            progress={displayDashboard.progress}
            canonicalProgress={dashboard.progress}
            language={activeLang}
            onSelectTopic={onOpenTopic}
          />
        </div>
      </div>
    </main>
  );
}
