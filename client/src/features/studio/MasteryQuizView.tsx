import {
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
import { VoiceFeynmanCard } from './VoiceFeynmanCard';

interface MasteryQuizViewProps {
  topicTitle: string;
  quiz: TopicQuiz;
  selectedCount: McqCountOption;
  language: SupportedLang;
  translating?: boolean;
  retrying?: boolean;
  submitting: boolean;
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
  onChangeQuestionCount,
  onRetryFreshQuestions,
  onComplete,
}: MasteryQuizViewProps) {
  const ui = getUi(language);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [voiceResult, setVoiceResult] = useState<VoiceGradeResult | null>(null);

  // Reset picks whenever a new question set arrives (retry or count change)
  useEffect(() => {
    setAnswers({});
    setVoiceResult(null);
  }, [quiz]);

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
              Score <strong>{minToPass}/{totalQuestions}</strong> MCQs (or{' '}
              <strong>7+/10</strong> Voice Teach-Back) to earn your Mastery Seal.
            </p>
          </div>
          <div className="font-mono text-sm font-extrabold rounded-xl border-2 border-[#111] bg-white px-3 py-1.5 shadow-[2px_2px_0_#111]">
            {answeredCount}/{totalQuestions} {ui.answered}
          </div>
        </div>

        {/* Dynamic Question Count Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#111]/25 pt-2.5">
          <span className="font-mono text-[11px] font-extrabold uppercase text-[#222]">
            Quiz Length:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {MCQ_COUNT_OPTIONS.map((count) => {
              const active = selectedCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  disabled={retrying || submitting}
                  onClick={() => {
                    if (!active) onChangeQuestionCount(count);
                  }}
                  className={`rounded-lg border-2 border-[#111] px-2.5 py-1 font-mono text-xs font-extrabold transition cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'bg-[#111] text-[#FFE866] shadow-[2px_2px_0_#111]'
                      : 'bg-white text-[#111] hover:bg-[#A7F3D0]'
                  }`}
                >
                  {count} MCQs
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
            <ArcadeCard key={q.id} tone="white" className="space-y-3">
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
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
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

      {/* Submit & Fresh-Retry Bar */}
      <ArcadeCard
        tone="white"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div>
          <div className="font-display text-lg font-extrabold">
            {allAnswered
              ? willPass
                ? `${ui.earnedStampPrompt} (${mcqScore}/${totalQuestions})`
                : `${mcqScore}/${totalQuestions} — Need ${minToPass}/${totalQuestions} or Voice Rescue`
              : ui.answerAllPrompt(totalQuestions)}
          </div>
          {allAnswered && !willPass && (
            <p className="text-xs text-[#555] mt-0.5">
              Retry generates a brand-new set of non-repeating questions on this topic.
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
                  Generating New Questions...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Retry with New Questions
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
