import {
  ArrowLeft,
  BookOpen,
  CheckSquare,
  Gamepad2,
  MessageCircleQuestion,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { LoadingBlock } from '../../components/ui/LoadingBlock';
import type { McqCountOption } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { useApp } from '../../context/AppContext';
import {
  useBriefTranslation,
  useDeepDiveTranslation,
  useQuizTranslation,
} from '../../hooks/useTopicTranslation';
import { progressApi } from '../../services/api/progressApi';
import { topicApi } from '../../services/api/topicApi';
import type {
  LearningStyle,
  MasteryCompletionResult,
  Topic,
  TopicDeepDive,
  TopicQuiz,
  UserProgress,
  VoiceGradeResult,
} from '../../types';
import { ArcadeFloorView } from './arcade/ArcadeFloorView';
import { DeepDiveView } from './DeepDiveView';
import { MasteryQuizView } from './MasteryQuizView';
import { MasteryStampModal } from './MasteryStampModal';
import { TutorDrawer } from './TutorDrawer';
import { VisualBriefView } from './VisualBriefView';

type StudioTab = 'brief' | 'deepDive' | 'arcade' | 'quiz';

interface TopicStudioPageProps {
  topicTitle: string;
  onBackHome: () => void;
  onOpenTopic: (title: string) => void;
}

/**
 * Interactive Topic Studio orchestrating:
 * 1) 60-Second Visual Brief (with Audio Spark & Comfort Language translation)
 * 2) Optional 4-Step Full Deep Dive
 * 3) Mastery Quiz (MCQs + Voice Feynman Teach-Back)
 * 4) Inline "Wait, why?" Tutor Drawer
 */
export function TopicStudioPage({ topicTitle, onBackHome, onOpenTopic }: TopicStudioPageProps) {
  const { user, defaultMcqCount, refreshDashboard, setSessionUser, showToast } = useApp();

  const [tab, setTab] = useState<StudioTab>('brief');
  const [style, setStyle] = useState<LearningStyle>('practical');
  const [quizCount, setQuizCount] = useState<McqCountOption>(defaultMcqCount);
  const [seenQuizScenarios, setSeenQuizScenarios] = useState<string[]>([]);

  const [topic, setTopic] = useState<Topic | null>(null);
  const [topicProgress, setTopicProgress] = useState<UserProgress | null>(null);
  const [deepDive, setDeepDive] = useState<TopicDeepDive | null>(null);
  const [quiz, setQuiz] = useState<TopicQuiz | null>(null);

  const [loadingBrief, setLoadingBrief] = useState(true);
  const [loadingDeepDive, setLoadingDeepDive] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [retryingQuiz, setRetryingQuiz] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorPrefill, setTutorPrefill] = useState<string | undefined>(undefined);

  const [completionResult, setCompletionResult] = useState<MasteryCompletionResult | null>(null);
  const [stampOpen, setStampOpen] = useState(false);

  const userId = user?.id;

  const loadBrief = useCallback(
    async (targetTitle: string, targetStyle: LearningStyle) => {
      if (!userId) return;
      try {
        setLoadingBrief(true);
        const { topic: fetched, progress: fetchedProgress } = await topicApi.getBrief({
          userId,
          topicTitle: targetTitle,
          style: targetStyle,
        });
        setTopic(fetched);
        setTopicProgress(fetchedProgress ?? null);
        setDeepDive(fetched.deepDive ?? null);
        if (fetched.quiz && fetched.quiz.questions.length === defaultMcqCount) {
          setQuiz(fetched.quiz);
          setSeenQuizScenarios(fetched.quiz.questions.map((q) => q.scenario));
        } else {
          setQuiz(null);
          setSeenQuizScenarios([]);
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load visual brief', 'error');
      } finally {
        setLoadingBrief(false);
      }
    },
    [userId, defaultMcqCount, showToast]
  );

  useEffect(() => {
    setQuizCount(defaultMcqCount);
  }, [defaultMcqCount]);

  useEffect(() => {
    setTab('brief');
    setDeepDive(null);
    setQuiz(null);
    setSeenQuizScenarios([]);
    setCompletionResult(null);
    setStampOpen(false);
    void loadBrief(topicTitle, style);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [topicTitle, style, loadBrief]);

  const activeLang = user?.preferredLang ?? 'en-IN';
  const ui = getUi(activeLang);

  const {
    title: displayTitle,
    brief: displayBrief,
    translating,
  } = useBriefTranslation(topic?.title ?? topicTitle, topic?.brief, activeLang);

  const { deepDive: displayDeepDive, translating: translatingDeepDive } = useDeepDiveTranslation(
    deepDive ?? undefined,
    activeLang
  );

  const { quiz: displayQuiz, translating: translatingQuiz } = useQuizTranslation(
    quiz ?? undefined,
    activeLang
  );

  const openDeepDiveTab = async () => {
    setTab('deepDive');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (deepDive || !user) return;

    try {
      setLoadingDeepDive(true);
      const { deepDive: fetched } = await topicApi.getDeepDive({
        userId: user.id,
        topicTitle,
        style,
      });
      setDeepDive(fetched);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load Full Deep Dive', 'error');
    } finally {
      setLoadingDeepDive(false);
    }
  };

  const fetchQuiz = async (opts: {
    count: McqCountOption;
    forceFresh?: boolean;
    exclude?: string[];
  }) => {
    if (!user) return;
    const isFreshRetry = Boolean(opts.forceFresh);
    try {
      if (isFreshRetry) {
        setRetryingQuiz(true);
      } else {
        setLoadingQuiz(true);
      }
      const { quiz: fetched } = await topicApi.getQuiz({
        userId: user.id,
        topicTitle,
        style,
        questionCount: opts.count,
        excludeQuestions: (opts.exclude ?? []).map((s) => s.slice(0, 600)),
        forceFresh: isFreshRetry,
      });
      setQuiz(fetched);
      setSeenQuizScenarios((prev) =>
        Array.from(new Set([...prev, ...fetched.questions.map((q) => q.scenario)])).slice(-20)
      );
      if (isFreshRetry) {
        showToast(`Loaded ${fetched.questions.length} brand-new scenario questions!`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not generate Mastery Quiz', 'error');
    } finally {
      setLoadingQuiz(false);
      setRetryingQuiz(false);
    }
  };

  const openQuizTab = async () => {
    setTab('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (quiz && quiz.questions.length === quizCount) return;
    await fetchQuiz({ count: quizCount });
  };

  const handleChangeQuizCount = async (nextCount: McqCountOption) => {
    setQuizCount(nextCount);
    setQuiz(null);
    await fetchQuiz({ count: nextCount });
  };

  const handleRetryFreshQuiz = async () => {
    const exclude = Array.from(
      new Set([...seenQuizScenarios, ...(quiz?.questions.map((q) => q.scenario) ?? [])])
    );
    await fetchQuiz({ count: quizCount, forceFresh: true, exclude });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTutor = (prefill?: string) => {
    setTutorPrefill(prefill);
    setTutorOpen(true);
  };

  const handleCompleteQuiz = async (payload: {
    mcqScore: number;
    mcqTotal: number;
    voiceResult: VoiceGradeResult | null;
  }) => {
    if (!user || !topic) return;
    try {
      setSubmittingQuiz(true);
      const result = await progressApi.completeQuiz({
        userId: user.id,
        topicSlug: topic.slug,
        topicTitle: topic.title,
        mcqScore: payload.mcqScore,
        mcqTotal: payload.mcqTotal,
        voiceScore: payload.voiceResult?.score ?? null,
        voiceTranscript: payload.voiceResult?.transcript ?? null,
        voiceFeedback: payload.voiceResult?.feedback ?? null,
      });
      setSessionUser(result.user);
      setTopicProgress(result.progress);
      setCompletionResult(result);
      setStampOpen(true);
      void refreshDashboard(user.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save quiz progress', 'error');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  if (!user) return null;

  return (
    <main className="mx-auto max-w-4xl px-3 py-5 sm:px-5 sm:py-8 space-y-5">
      {/* Top Studio Bar: Back + Responsive Tabs + Tutor Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <ArcadeButton variant="white" onClick={onBackHome} className="px-3 py-2 text-xs sm:text-sm">
          <ArrowLeft className="h-4 w-4" />
          {ui.homeHub}
        </ArcadeButton>

        <ArcadeButton
          variant="lavender"
          onClick={() => handleOpenTutor()}
          className="px-3 py-2 text-xs sm:text-sm"
        >
          <MessageCircleQuestion className="h-4 w-4" />
          {ui.askWaitWhy}
        </ArcadeButton>
      </div>

      {/* 4-Tab Studio Switcher (2x2 on phones <640px, 4-col on tablet/desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl border-[2.5px] border-[#111] bg-white p-1.5 shadow-[4px_4px_0_#111]">
        <button
          type="button"
          onClick={() => setTab('brief')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-xs sm:text-sm font-extrabold cursor-pointer transition ${
            tab === 'brief'
              ? 'border-2 border-[#111] bg-[#FFE866] shadow-[2px_2px_0_#111]'
              : 'hover:bg-[#FFFDF5]'
          }`}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>{ui.tabBrief}</span>
        </button>

        <button
          type="button"
          onClick={() => void openDeepDiveTab()}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-xs sm:text-sm font-extrabold cursor-pointer transition ${
            tab === 'deepDive'
              ? 'border-2 border-[#111] bg-[#A7F3D0] shadow-[2px_2px_0_#111]'
              : 'hover:bg-[#FFFDF5]'
          }`}
        >
          <BookOpen className="h-4 w-4 shrink-0" />
          <span>{ui.tabDeepDive}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('arcade');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-xs sm:text-sm font-extrabold cursor-pointer transition ${
            tab === 'arcade'
              ? 'border-2 border-[#111] bg-[#DDD6FE] shadow-[2px_2px_0_#111]'
              : 'hover:bg-[#FFFDF5]'
          }`}
        >
          <Gamepad2 className="h-4 w-4 shrink-0" />
          <span>{ui.tabArcade}</span>
          {(topicProgress?.gamesPlayed?.length ?? 0) > 0 && (
            <span className="rounded border border-[#111] bg-white px-1 font-mono text-[10px]">
              {topicProgress?.gamesPlayed?.length}/5
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => void openQuizTab()}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-xs sm:text-sm font-extrabold cursor-pointer transition ${
            tab === 'quiz'
              ? 'border-2 border-[#111] bg-[#FF6B4A] shadow-[2px_2px_0_#111]'
              : 'hover:bg-[#FFFDF5]'
          }`}
        >
          <CheckSquare className="h-4 w-4 shrink-0" />
          <span>{ui.tabQuiz}</span>
          {topicProgress?.status === 'mastered' && (
            <span className="rounded border border-[#047857] bg-[#A7F3D0] px-1 font-mono text-[10px] text-[#047857]">
              ✓
            </span>
          )}
        </button>
      </div>

      {/* Active Tab Content */}
      {tab === 'brief' && (
        <>
          {loadingBrief || !displayBrief ? (
            <LoadingBlock
              title={`Crafting 60s Brief for “${topicTitle}”...`}
              subtitle="Sarvam 105B is building an intuitive analogy, interactive diagram, and audio script."
            />
          ) : (
            <VisualBriefView
              topicTitle={displayTitle}
              brief={displayBrief}
              canonicalRelatedTopics={topic?.brief?.relatedTopics ?? []}
              style={style}
              languageCode={activeLang}
              translating={translating}
              onChangeStyle={setStyle}
              onOpenDeepDive={() => void openDeepDiveTab()}
              onOpenArcade={() => {
                setTab('arcade');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenQuiz={() => void openQuizTab()}
              onOpenTutor={handleOpenTutor}
              onSelectRelated={onOpenTopic}
            />
          )}
        </>
      )}

      {tab === 'arcade' && (
        <>
          {loadingBrief || !topic ? (
            <LoadingBlock
              title="Loading BrainArcade Floor..."
              subtitle="Warming up the 5 playable cabinets."
            />
          ) : (
            <ArcadeFloorView
              topicSlug={topic.slug}
              topicTitle={topic.title}
              displayTopicTitle={displayTitle}
              style={style}
              initialGames={topic.games}
              clearedFormats={topicProgress?.gamesPlayed ?? []}
              onProgressUpdated={setTopicProgress}
              onOpenQuiz={() => void openQuizTab()}
            />
          )}
        </>
      )}

      {tab === 'deepDive' && (
        <>
          {loadingDeepDive || !displayDeepDive ? (
            <LoadingBlock
              title={`Building Full Deep Dive...`}
              subtitle="Crafting a tailored step-by-step walkthrough with worked examples, pitfalls, and a revision cheat-sheet."
            />
          ) : (
            <DeepDiveView
              topicTitle={displayTitle}
              deepDive={displayDeepDive}
              language={activeLang}
              translating={translatingDeepDive}
              onOpenQuiz={() => void openQuizTab()}
              onOpenTutor={handleOpenTutor}
            />
          )}
        </>
      )}

      {tab === 'quiz' && (
        <>
          {loadingQuiz || !displayQuiz ? (
            <LoadingBlock
              title={`Generating ${quizCount}-Question Mastery Quiz...`}
              subtitle={`Preparing ${quizCount} practical scenarios + your Voice Feynman teach-back prompt.`}
            />
          ) : (
            <MasteryQuizView
              topicTitle={displayTitle}
              quiz={displayQuiz}
              selectedCount={quizCount}
              language={activeLang}
              translating={translatingQuiz}
              retrying={retryingQuiz}
              submitting={submittingQuiz}
              onChangeQuestionCount={(next) => void handleChangeQuizCount(next)}
              onRetryFreshQuestions={() => void handleRetryFreshQuiz()}
              onComplete={(payload) => void handleCompleteQuiz(payload)}
            />
          )}
        </>
      )}

      {/* Inline Micro-Tutor Drawer */}
      <TutorDrawer
        open={tutorOpen}
        topicTitle={topic?.title ?? topicTitle}
        displayTopicTitle={displayTitle}
        level={user.level}
        language={activeLang}
        prefillQuestion={tutorPrefill}
        onClose={() => setTutorOpen(false)}
      />

      {/* ★ MASTERED ★ Stamp Reward Modal */}
      <MasteryStampModal
        open={stampOpen}
        topicSlug={topic?.slug ?? ''}
        canonicalTopicTitle={topic?.title ?? topicTitle}
        topicTitle={displayTitle}
        style={style}
        language={activeLang}
        result={completionResult}
        relatedTopics={displayBrief?.relatedTopics ?? []}
        canonicalRelatedTopics={topic?.brief?.relatedTopics ?? []}
        initialZine={topic?.zine}
        initialZineCollected={Boolean(topicProgress?.zineCollected)}
        onZineCollected={setTopicProgress}
        onClose={() => setStampOpen(false)}
        onGoHome={() => {
          setStampOpen(false);
          onBackHome();
        }}
        onSelectTopic={onOpenTopic}
      />
    </main>
  );
}
