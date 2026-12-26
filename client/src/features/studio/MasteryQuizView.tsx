import {
  ArrowDown,
  Award,
  CheckCircle2,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import {
  GAMIFICATION_RULES,
  MCQ_COUNT_OPTIONS,
  getMinMcqToPass,
  type McqCountOption,
} from '../../config/constants';
import { getUi } from '../../config/i18n';
import type { SupportedLang, TopicQuiz, VoiceGradeResult } from '../../types';
import { isTypingTarget } from '../../utils/keyboard';
import { quizAnswersKey, readStored, writeStored } from '../../utils/studyProgress';
import { VoiceFeynmanCard } from './VoiceFeynmanCard';

interface MasteryQuizViewProps {
  topicTitle: string;
  quiz: TopicQuiz;
  selectedCount: McqCountOption;
  language: SupportedLang;
  translating?: boolean;
  retrying?: boolean;
  submitting: boolean;
  /** Saved-progress base key for this learner + topic + style; omit to disable persistence. */
  storageKey?: string | null;
  /** Opens the tutor drawer prefilled with a missed question. */
  onAskTutor?: (prefill: string) => void;
  /** Sends the learner back to the Deep Dive to revisit the material. */
  onReviewDeepDive?: () => void;
  onChangeQuestionCount: (count: McqCountOption) => void;
  onRetryFreshQuestions: () => void;
  onComplete: (payload: {
    mcqScore: number;
    mcqTotal: number;
    voiceResult: VoiceGradeResult | null;
  }) => void;
}

/**
 * Dynamic Mastery Quiz supporting:
 * - Learner-selectable MCQ count (3, 5, 7, 10) with proportional pass threshold
 * - Fresh AI-generated non-repeating questions on failed-attempt retry
 * - Optional / rescue Voice Feynman Teach-Back
 */
export function MasteryQuizView({
  topicTitle,
  quiz,
  selectedCount,
  language,
  translating = false,
  retrying = false,
  submitting,
  storageKey = null,
  onAskTutor,
  onReviewDeepDive,
  onChangeQuestionCount,
  onRetryFreshQuestions,
  onComplete,
}: MasteryQuizViewProps) {
  const ui = getUi(language);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [voiceResult, setVoiceResult] = useState<VoiceGradeResult | null>(null);

  // Answers are saved per exact question set (ids carry a per-generation salt), so a refresh
  // resumes mid-quiz but a fresh retry set always starts clean.
  const answersKey = quizAnswersKey(
    storageKey,
    quiz.questions.map((q) => q.id)
  );

  // Restore saved picks (validated against this quiz) whenever a question set arrives
  useEffect(() => {
    const saved = readStored<{ answers?: Record<string, unknown> }>(answersKey)?.answers ?? {};
    const restored: Record<string, number> = {};
    for (const q of quiz.questions) {
      const v = saved[q.id];
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < q.options.length) {
        restored[q.id] = v;
      }
    }
    setAnswers(restored);
    setVoiceResult(null);
  }, [quiz, answersKey]);

  const pickAnswer = (questionId: string, optionIdx: number) => {
    const next = { ...answers, [questionId]: optionIdx };
    setAnswers(next);
    writeStored(answersKey, { answers: next });
  };

  // Desktop shortcut: A-D answers the first unanswered question (never while typing / busy).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || submitting || retrying) {
        return;
      }
      const optionIdx = e.key.length === 1 ? 'abcd'.indexOf(e.key.toLowerCase()) : -1;
      if (optionIdx < 0) return;
      const target = quiz.questions.find((q) => answers[q.id] === undefined);
      if (target && optionIdx < target.options.length) pickAnswer(target.id, optionIdx);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quiz, answers, answersKey, submitting, retrying]);

  const nextUnansweredAfter = (fromIdx: number) =>
    quiz.questions.find((q, i) => i > fromIdx && answers[q.id] === undefined);

  const scrollToNext = (fromIdx: number) => {
    const next = nextUnansweredAfter(fromIdx);
    document
      .getElementById(next ? `quiz-q-${next.id}` : 'quiz-submit')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const totalQuestions = quiz.questions.length;
  const minToPass = getMinMcqToPass(totalQuestions);
  const answeredCount = Object.keys(answers).length;
  const allAnswered = totalQuestions > 0 && answeredCount === totalQuestions;

  const mcqScore = quiz.questions.reduce(
    (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
    0
  );

  const willPass =
    mcqScore >= minToPass ||
    (voiceResult !== null && voiceResult.score >= GAMIFICATION_RULES.MIN_VOICE_SCORE_TO_PASS);

  return (
    <div className="space-y-5">
      <ArcadeCard compact tone="yellow" className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ArcadeBadge tone="ink">{ui.masteryChallenge}</ArcadeBadge>
              {translating && (
                <ArcadeBadge tone="lavender">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {ui.translating}
                </ArcadeBadge>
              )}
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold">
              {ui.proveYouKnow} {topicTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#222]">
              {ui.quizScoreHint(minToPass, totalQuestions, GAMIFICATION_RULES.MIN_VOICE_SCORE_TO_PASS)}
            </p>
          </div>
          <div className="font-mono text-sm font-extrabold rounded-xl border-2 border-[#111] bg-white px-3 py-1.5 shadow-[2px_2px_0_#111]">
            {answeredCount}/{totalQuestions} {ui.answered}
          </div>
        </div>

        {/* Dynamic Question Count Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#111]/25 pt-2.5">
          <span className="font-mono text-[11px] font-extrabold uppercase text-[#222]">
            {ui.quizLength}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {MCQ_COUNT_OPTIONS.map((count) => {
              const active = selectedCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  disabled={retrying || submitting || answeredCount > 0}
                  title={answeredCount > 0 ? ui.quizLengthLocked : undefined}
                  onClick={() => {
                    if (!active) onChangeQuestionCount(count);
                  }}
                  className={`rounded-lg border-2 border-[#111] px-2.5 py-1 font-mono text-xs font-extrabold transition cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'bg-[#111] text-[#FFE866] shadow-[2px_2px_0_#111]'
                      : 'bg-white text-[#111] hover:bg-[#A7F3D0]'
                  }`}
                >
                  {ui.mcqsLabel(count)}
                </button>
              );
            })}
          </div>
        </div>
      </ArcadeCard>

      {/* Dynamic Scenario MCQs */}
      <div className="space-y-4">
        {quiz.questions.map((q, qIdx) => {
          const picked = answers[q.id];
          const hasPicked = picked !== undefined;
          const isCorrect = picked === q.correctIndex;

          return (
            <ArcadeCard key={q.id} id={`quiz-q-${q.id}`} tone="white" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <ArcadeBadge tone="white">
                  {ui.scenarioLabel} {String(qIdx + 1).padStart(2, '0')}
                </ArcadeBadge>
                {hasPicked && (
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-xs font-extrabold ${
                      isCorrect ? 'text-[#047857]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> {ui.correctXp}
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" /> {ui.notQuite}
                      </>
                    )}
                  </span>
                )}
              </div>

              <p className="font-display text-base sm:text-lg font-bold leading-snug">
                {q.scenario}
              </p>

              <div className="grid grid-cols-1 gap-2">
                {q.options.map((opt, optIdx) => {
                  let style = 'bg-[#FFFDF5] hover:bg-[#FFE866]/50';
                  if (hasPicked) {
                    if (optIdx === q.correctIndex) {
                      style = 'bg-[#A7F3D0] font-bold';
                    } else if (optIdx === picked) {
                      style = 'bg-[#FFE1D9]';
                    } else {
                      style = 'bg-white opacity-70';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={hasPicked}
                      onClick={() => pickAnswer(q.id, optIdx)}
                      className={`flex items-start gap-2.5 rounded-xl border-2 border-[#111] p-3 text-left text-sm sm:text-[15px] cursor-pointer transition disabled:cursor-default ${style}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-[#111] bg-white font-mono text-xs font-extrabold">
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {hasPicked && (
                <div className="rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-3 text-xs sm:text-sm text-[#222]">
                  <strong className="font-mono uppercase text-[11px]">{ui.whyLabel} </strong>
                  {q.explanation}
                  <button
                    type="button"
                    onClick={() => scrollToNext(qIdx)}
                    className="mt-2.5 flex items-center gap-1 rounded-lg border-2 border-[#111] bg-white px-2.5 py-1.5 font-mono text-[11px] font-extrabold cursor-pointer hover:bg-[#FFE866]"
                  >
                    {nextUnansweredAfter(qIdx) ? ui.nextQuestion : ui.goToSubmit}
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
              )}
            </ArcadeCard>
          );
        })}
      </div>

      {/* Voice Teach-Back Feynman Bonus / Rescue */}
      <VoiceFeynmanCard
        topicTitle={topicTitle}
        feynmanPrompt={quiz.feynmanPrompt}
        expectedConcepts={quiz.expectedConcepts}
        language={language}
        result={voiceResult}
        onGraded={setVoiceResult}
      />

      {/* Targeted review: what was missed, with a direct path to the tutor / the material */}
      {allAnswered && !willPass && (
        <ArcadeCard compact tone="coral" className="space-y-3">
          <div className="font-display text-base sm:text-lg font-extrabold">
            {ui.reviewMissed(totalQuestions - mcqScore)}
          </div>
          <ul className="space-y-2">
            {quiz.questions.map((q, idx) =>
              answers[q.id] === q.correctIndex ? null : (
                <li
                  key={q.id}
                  className="flex items-start justify-between gap-2 rounded-xl border-2 border-[#111] bg-white p-2.5 text-xs sm:text-sm"
                >
                  <span className="min-w-0">
                    <strong className="font-mono">Q{String(idx + 1).padStart(2, '0')}</strong>{' '}
                    {q.scenario.length > 110 ? `${q.scenario.slice(0, 110)}…` : q.scenario}
                  </span>
                  {onAskTutor && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskTutor(
                          `${q.scenario.slice(0, 280)} — why is "${q.options[q.correctIndex]}" correct?`
                        )
                      }
                      className="shrink-0 rounded-lg border-2 border-[#111] bg-[#DDD6FE] px-2.5 py-1.5 font-mono text-[11px] font-extrabold cursor-pointer hover:bg-[#FFE866]"
                    >
                      {ui.askTutor}
                    </button>
                  )}
                </li>
              )
            )}
          </ul>
          {onReviewDeepDive && (
            <ArcadeButton type="button" variant="mint" onClick={onReviewDeepDive}>
              {ui.reviewDeepDive}
            </ArcadeButton>
          )}
        </ArcadeCard>
      )}

      {/* Submit & Fresh-Retry Bar */}
      <ArcadeCard
        id="quiz-submit"
        tone="white"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div>
          <div className="font-display text-lg font-extrabold">
            {allAnswered
              ? willPass
                ? `${ui.earnedStampPrompt} (${mcqScore}/${totalQuestions})`
                : ui.needScoreOrVoice(mcqScore, totalQuestions, minToPass)
              : ui.answerAllPrompt(totalQuestions)}
          </div>
          {allAnswered && !willPass && (
            <p className="text-xs text-[#555] mt-0.5">
              {ui.retryExplainer}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {allAnswered && !willPass && (
            <ArcadeButton
              type="button"
              variant="yellow"
              disabled={retrying || submitting}
              onClick={onRetryFreshQuestions}
            >
              {retrying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {ui.generatingNewQuestions}
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  {ui.retryNewQuestions}
                </>
              )}
            </ArcadeButton>
          )}
          <ArcadeButton
            type="button"
            variant="coral"
            disabled={!allAnswered || submitting || retrying}
            onClick={() =>
              onComplete({
                mcqScore,
                mcqTotal: totalQuestions,
                voiceResult,
              })
            }
          >
            <Award className="h-4 w-4" />
            {submitting
              ? ui.stamping
              : willPass
                ? ui.claimStamp
                : ui.submitQuiz}
          </ArcadeButton>
        </div>
      </ArcadeCard>
    </div>
  );
}
