import { ArrowLeft, Check, Languages, MessageCircleQuestion, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ErrorBlock } from '../../components/ui/ErrorBlock';
import { LoadingBlock } from '../../components/ui/LoadingBlock';
import { LANGUAGES, type McqCountOption } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { useApp } from '../../context/AppContext';
import type { StudioTab } from '../../hooks/useAppRouter';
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
import {
  clearStored,
  lastTopicKey,
  quizAnswersKey,
  readStored,
  recallKey,
  studyKey,
  writeStored,
  type LastTopic,
} from '../../utils/studyProgress';
import { ArcadeFloorView } from './arcade/ArcadeFloorView';
import { DeepDiveView } from './DeepDiveView';
import { MasteryQuizView } from './MasteryQuizView';
import { MasteryStampModal } from './MasteryStampModal';
import { TutorDrawer } from './TutorDrawer';
import { VisualBriefView } from './VisualBriefView';

const errMsg = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

interface TopicStudioPageProps {
  topicTitle: string;
  /** Active studio tab — owned by the URL (`?tab=`) so refresh / share / Back keep your place. */
  tab: StudioTab;
  onChangeTab: (tab: StudioTab) => void;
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
export function TopicStudioPage({
  topicTitle,
  tab,
  onChangeTab,
  onBackHome,
  onOpenTopic,
}: TopicStudioPageProps) {
  const {
    user,
    defaultMcqCount,
    lastQueryUnderstanding,
    setLastQueryUnderstanding,
    changeLanguage,
    refreshDashboard,
    setSessionUser,
    showToast,
  } = useApp();

  const setTab = onChangeTab;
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

  const [briefError, setBriefError] = useState<string | null>(null);
  const [deepDiveError, setDeepDiveError] = useState<string | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);

  // `reqKey` = topic+style on screen: async results for any other key are dropped (slow response
  // from a previous topic must not overwrite the current one). The two refs de-duplicate requests
  // so opening a tab mid-prefetch reuses the in-flight call instead of firing a second AI call.
  const reqKey = useRef('');
  const deepDiveReq = useRef<Promise<void> | null>(null);
  const quizReq = useRef<{ count: McqCountOption; promise: Promise<void> } | null>(null);
  const quizWanted = useRef<McqCountOption>(defaultMcqCount);

  // Study stage is done once the learner reaches the last Deep Dive step (persisted by DeepDiveView).
  const [studyDone, setStudyDone] = useState(false);

  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorPrefill, setTutorPrefill] = useState<string | undefined>(undefined);

  const [completionResult, setCompletionResult] = useState<MasteryCompletionResult | null>(null);
  const [stampOpen, setStampOpen] = useState(false);

  const userId = user?.id;
  // Base key for this learner's saved progress on the topic currently on screen.
  const studyBase = userId && topic ? studyKey(userId, topic.slug, topic.style) : null;

  // Remember the last-opened unfinished topic + tab for the Home "Continue" chip.
  useEffect(() => {
    if (!userId || !topic || loadingBrief) return;
    const last: LastTopic = { title: topic.title, slug: topic.slug, tab };
    writeStored(lastTopicKey(userId), last);
  }, [userId, topic, loadingBrief, tab]);

  const loadDeepDive = useCallback((): Promise<void> => {
    if (!userId) return Promise.resolve();
    if (deepDiveReq.current) return deepDiveReq.current;
    const key = reqKey.current;
    const promise = (async () => {
      setLoadingDeepDive(true);
      setDeepDiveError(null);
      try {
        const { deepDive: fetched } = await topicApi.getDeepDive({ userId, topicTitle, style });
        if (reqKey.current === key) setDeepDive(fetched);
      } catch (err) {
        if (reqKey.current === key) setDeepDiveError(errMsg(err, 'Could not load Full Deep Dive'));
      } finally {
        if (reqKey.current === key) {
          setLoadingDeepDive(false);
          deepDiveReq.current = null;
        }
      }
    })();
    deepDiveReq.current = promise;
    return promise;
  }, [userId, topicTitle, style]);

  const fetchQuiz = useCallback(
    (opts: { count: McqCountOption; forceFresh?: boolean; exclude?: string[] }): Promise<void> => {
      if (!userId) return Promise.resolve();
      const isFreshRetry = Boolean(opts.forceFresh);
      if (!isFreshRetry && quizReq.current?.count === opts.count) return quizReq.current.promise;
      const key = reqKey.current;
      quizWanted.current = opts.count;
      const promise = (async () => {
        if (isFreshRetry) {
          setRetryingQuiz(true);
        } else {
          setLoadingQuiz(true);
          setQuizError(null);
        }
        try {
          const { quiz: fetched } = await topicApi.getQuiz({
            userId,
            topicTitle,
            style,
            questionCount: opts.count,
            excludeQuestions: (opts.exclude ?? []).map((s) => s.slice(0, 600)),
            forceFresh: isFreshRetry,
          });
          // Drop results for another topic/style, or for a quiz length the user has since changed.
          if (reqKey.current !== key || quizWanted.current !== opts.count) return;
          setQuiz(fetched);
          setSeenQuizScenarios((prev) =>
            Array.from(new Set([...prev, ...fetched.questions.map((q) => q.scenario)])).slice(-20)
          );
          if (isFreshRetry) {
            showToast(`Loaded ${fetched.questions.length} brand-new scenario questions!`, 'success');
          }
        } catch (err) {
          if (reqKey.current !== key) return;
          // A failed fresh retry keeps the existing quiz on screen, so a toast is enough there.
          if (isFreshRetry) {
            showToast(errMsg(err, 'Could not generate Mastery Quiz'), 'error');
          } else {
            setQuizError(errMsg(err, 'Could not generate Mastery Quiz'));
          }
        } finally {
          if (reqKey.current === key) {
            setLoadingQuiz(false);
            setRetryingQuiz(false);
            if (!isFreshRetry && quizReq.current?.count === opts.count) quizReq.current = null;
          }
        }
      })();
      if (!isFreshRetry) quizReq.current = { count: opts.count, promise };
      return promise;
    },
    [userId, topicTitle, style, showToast]
  );

  const loadBrief = useCallback(
    async (targetTitle: string, targetStyle: LearningStyle) => {
      if (!userId) return;
      const key = `${targetTitle}|${targetStyle}`;
      try {
        setLoadingBrief(true);
        setBriefError(null);
        const { topic: fetched, progress: fetchedProgress } = await topicApi.getBrief({
          userId,
          topicTitle: targetTitle,
          style: targetStyle,
        });
        if (reqKey.current !== key) return;
        setTopic(fetched);
        setTopicProgress(fetchedProgress ?? null);
        setDeepDive(fetched.deepDive ?? null);
        setStudyDone(
          Boolean(
            readStored<{ finished?: boolean }>(studyKey(userId, fetched.slug, fetched.style))?.finished
          )
        );
        const hasQuiz = Boolean(fetched.quiz && fetched.quiz.questions.length === defaultMcqCount);
        if (fetched.quiz && hasQuiz) {
          setQuiz(fetched.quiz);
          setSeenQuizScenarios(fetched.quiz.questions.map((q) => q.scenario));
        } else {
          setQuiz(null);
          setSeenQuizScenarios([]);
        }
        // Warm the next steps in the background so Study / Quiz open instantly. Failures stay
        // silent here and surface (with Retry) only if the learner opens that tab.
        if (!fetched.deepDive) void loadDeepDive();
        if (!hasQuiz) void fetchQuiz({ count: defaultMcqCount });
      } catch (err) {
        if (reqKey.current === key) setBriefError(errMsg(err, 'Failed to load visual brief'));
      } finally {
        if (reqKey.current === key) setLoadingBrief(false);
      }
    },
    [userId, defaultMcqCount, loadDeepDive, fetchQuiz]
  );

  useEffect(() => {
    setQuizCount(defaultMcqCount);
  }, [defaultMcqCount]);

  useEffect(() => {
    reqKey.current = `${topicTitle}|${style}`;
    deepDiveReq.current = null;
    quizReq.current = null;
    setDeepDive(null);
    setQuiz(null);
    setSeenQuizScenarios([]);
    setStudyDone(false);
    setLoadingDeepDive(false);
    setLoadingQuiz(false);
    setRetryingQuiz(false);
    setBriefError(null);
    setDeepDiveError(null);
    setQuizError(null);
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

  const openDeepDiveTab = () => {
    setTab('deepDive');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // No-op when prefetch already delivered it; reuses the in-flight request otherwise.
    if (!deepDive) void loadDeepDive();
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
    // The old question set is being replaced, so its saved answers can never apply again.
    clearStored(quizAnswersKey(studyBase, quiz?.questions.map((q) => q.id) ?? []));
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
      // A quiz on an already-mastered topic counts as a recall, so Home's memory check moves on.
      if (result.progress.status === 'mastered') writeStored(recallKey(user.id, topic.slug), Date.now());
      clearStored(quizAnswersKey(studyBase, quiz?.questions.map((q) => q.id) ?? []));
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

  const gamesCleared = topicProgress?.gamesPlayed?.length ?? 0;
  const mastered = topicProgress?.status === 'mastered';
  // Play is optional, so the Next hint walks Brief -> Study -> Prove.
  const nextStage: StudioTab | null = mastered ? null : studyDone ? 'quiz' : 'deepDive';
  const stages: {
    id: StudioTab;
    label: string;
    done: boolean;
    badge?: string;
    activeBg: string;
    onSelect: () => void;
  }[] = [
    {
      id: 'brief',
      label: ui.tabBrief,
      done: Boolean(topic) && !loadingBrief,
      activeBg: 'bg-[#FFE866]',
      onSelect: () => setTab('brief'),
    },
    {
      id: 'deepDive',
      label: ui.tabDeepDive,
      done: studyDone,
      activeBg: 'bg-[#A7F3D0]',
      onSelect: openDeepDiveTab,
    },
    {
      id: 'arcade',
      label: ui.tabArcade,
      done: gamesCleared >= 5,
      badge: gamesCleared > 0 && gamesCleared < 5 ? `${gamesCleared}/5` : undefined,
      activeBg: 'bg-[#DDD6FE]',
      onSelect: () => setTab('arcade'),
    },
    {
      id: 'quiz',
      label: ui.tabQuiz,
      done: mastered,
      activeBg: 'bg-[#FF6B4A]',
      onSelect: () => void openQuizTab(),
    },
  ];

  const activeUnderstanding =
    lastQueryUnderstanding &&
    lastQueryUnderstanding.wasTransformed &&
    lastQueryUnderstanding.canonicalTitle.trim().toLowerCase() === topicTitle.trim().toLowerCase()
      ? lastQueryUnderstanding
      : null;
  const detectedLangMeta = activeUnderstanding
    ? LANGUAGES.find((l) => l.code === activeUnderstanding.detectedLang)
    : undefined;
  const canSuggestLangSwitch =
    Boolean(detectedLangMeta) && detectedLangMeta!.code !== user.preferredLang;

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

      {/* Multilingual query understanding confirmation chip (opt-in language switch) */}
      {activeUnderstanding && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-[2.5px] border-[#111] bg-[#A7F3D0] px-3.5 py-2.5 shadow-[3px_3px_0_#111]"
        >
          <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-bold text-[#111]">
            <Languages className="h-4 w-4 shrink-0" />
            <span className="font-mono text-[11px] uppercase tracking-wider">Understood as:</span>
            <span className="rounded-lg border border-[#111] bg-white px-2 py-0.5">
              {activeUnderstanding.nativeText}
            </span>
            <span aria-hidden="true">→</span>
            <span className="underline decoration-2 underline-offset-2">
              {activeUnderstanding.canonicalTitle}
            </span>
            {detectedLangMeta && (
              <span className="font-mono text-[11px] text-[#333]">
                · {detectedLangMeta.label}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {canSuggestLangSwitch && detectedLangMeta && (
              <button
                type="button"
                onClick={() => {
                  void changeLanguage(detectedLangMeta.code);
                  setLastQueryUnderstanding(null);
                }}
                className="min-h-[36px] rounded-xl border-2 border-[#111] bg-[#FFE866] px-3 py-1 font-display text-xs font-extrabold shadow-[2px_2px_0_#111] cursor-pointer hover:bg-[#ffdf38] active:translate-y-0.5"
              >
                Learn in {detectedLangMeta.label}?
              </button>
            )}
            <button
              type="button"
              onClick={() => setLastQueryUnderstanding(null)}
              aria-label="Dismiss query understanding banner"
              className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#111] bg-white cursor-pointer hover:bg-[#FFFDF5]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Journey bar: numbered stages with completion marks + a Next hint (2x2 on phones, 4-col from sm) */}
      <nav
        aria-label={ui.journeyLabel}
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl border-[2.5px] border-[#111] bg-white p-1.5 shadow-[4px_4px_0_#111]"
      >
        {stages.map((stage, idx) => {
          const active = tab === stage.id;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={stage.onSelect}
              aria-current={active ? 'step' : undefined}
              className={`relative flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-xs sm:text-sm font-extrabold cursor-pointer transition ${
                active
                  ? `border-2 border-[#111] shadow-[2px_2px_0_#111] ${stage.activeBg}`
                  : 'hover:bg-[#FFFDF5]'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#111] font-mono text-[11px] ${
                  stage.done ? 'bg-[#A7F3D0] text-[#047857]' : 'bg-white'
                }`}
              >
                {stage.done ? <Check className="h-3 w-3" strokeWidth={3} /> : idx + 1}
              </span>
              <span>{stage.label}</span>
              {stage.badge && (
                <span className="rounded border border-[#111] bg-white px-1 font-mono text-[10px]">
                  {stage.badge}
                </span>
              )}
              {nextStage === stage.id && !active && (
                <span className="absolute -top-2 right-1.5 animate-pulse rounded-md border-[1.5px] border-[#111] bg-[#FFE866] px-1 font-mono text-[10px] font-extrabold uppercase">
                  {ui.nextHint}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Tab Content */}
      {tab === 'brief' && (
        <>
          {briefError && !loadingBrief ? (
            <ErrorBlock
              retryLabel={ui.tryAgain}
              title={ui.errBriefTitle}
              message={briefError}
              onRetry={() => void loadBrief(topicTitle, style)}
            />
          ) : loadingBrief || !displayBrief ? (
            <LoadingBlock
              title={ui.loadingBriefTitle(topicTitle)}
              subtitle={ui.loadingBriefSub}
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
          {briefError && !loadingBrief ? (
            <ErrorBlock
              retryLabel={ui.tryAgain}
              title={ui.errArcadeTitle}
              message={briefError}
              onRetry={() => void loadBrief(topicTitle, style)}
            />
          ) : loadingBrief || !topic ? (
            <LoadingBlock
              title={ui.loadingArcadeTitle}
              subtitle={ui.loadingArcadeSub}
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
          {briefError && !loadingBrief ? (
            <ErrorBlock
              retryLabel={ui.tryAgain}
              title={ui.errTopicTitle}
              message={briefError}
              onRetry={() => void loadBrief(topicTitle, style)}
            />
          ) : deepDiveError && !loadingDeepDive ? (
            <ErrorBlock
              retryLabel={ui.tryAgain}
              title={ui.errDeepDiveTitle}
              message={deepDiveError}
              onRetry={() => void loadDeepDive()}
            />
          ) : loadingDeepDive || !displayDeepDive ? (
            <LoadingBlock
              title={ui.loadingDeepDiveTitle}
              subtitle={ui.loadingDeepDiveSub}
            />
          ) : (
            <DeepDiveView
              storageKey={studyBase}
              onFinished={() => setStudyDone(true)}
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
          {briefError && !loadingBrief ? (
            <ErrorBlock
              retryLabel={ui.tryAgain}
              title={ui.errTopicTitle}
              message={briefError}
              onRetry={() => void loadBrief(topicTitle, style)}
            />
          ) : quizError && !loadingQuiz && !displayQuiz ? (
            <ErrorBlock
              retryLabel={ui.tryAgain}
              title={ui.errQuizTitle}
              message={quizError}
              onRetry={() => void fetchQuiz({ count: quizCount })}
            />
          ) : loadingQuiz || !displayQuiz ? (
            <LoadingBlock
              title={ui.loadingQuizTitle(quizCount)}
              subtitle={ui.loadingQuizSub(quizCount)}
            />
          ) : (
            <MasteryQuizView
              storageKey={studyBase}
              onAskTutor={handleOpenTutor}
              onReviewDeepDive={openDeepDiveTab}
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
