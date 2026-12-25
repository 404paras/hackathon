import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckSquare,
  HelpCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { getUi } from '../../config/i18n';
import type { SupportedLang, TopicDeepDive } from '../../types';

interface DeepDiveViewProps {
  topicTitle: string;
  deepDive: TopicDeepDive;
  language: SupportedLang;
  translating?: boolean;
  onOpenQuiz: () => void;
  onOpenTutor: (prefill?: string) => void;
}

/**
 * Adaptive Full Deep Dive study deck supporting dynamic step counts (3–6 steps)
 * based on natural topic complexity, with worked examples, pitfalls, cheat-sheet,
 * live Comfort Language translation, and inline micro-tutor triggers.
 */
export function DeepDiveView({
  topicTitle,
  deepDive,
  language,
  translating = false,
  onOpenQuiz,
  onOpenTutor,
}: DeepDiveViewProps) {
  const ui = getUi(language);
  const [stepIdx, setStepIdx] = useState(0);
  const steps = deepDive.steps || [];

  useEffect(() => {
    setStepIdx(0);
  }, [topicTitle]);

  const safeIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const current = steps[safeIdx] ?? steps[0];
  const progressPct = steps.length > 0 ? Math.round(((safeIdx + 1) / steps.length) * 100) : 100;

  if (!current) return null;

  return (
    <div className="space-y-5">
      {/* Step Progress Header */}
      <ArcadeCard compact tone="white">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <ArcadeBadge tone="mint">
              {ui.stepOf(safeIdx + 1, steps.length)}
            </ArcadeBadge>
            {translating && (
              <ArcadeBadge tone="lavender">
                <Loader2 className="h-3 w-3 animate-spin" />
                {ui.translating}
              </ArcadeBadge>
            )}
          </div>
          <span className="font-mono text-xs font-extrabold">{progressPct}% {ui.completePct}</span>
        </div>

        {/* Chunky Progress Bar */}
        <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#111] bg-[#FFFDF5]">
          <div
            className="h-full bg-[#FF6B4A] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Dynamic Responsive Step Pills (adapts to 3, 4, 5, or 6 steps cleanly) */}
        <div className="mt-3 flex flex-wrap gap-2">
          {steps.map((s, idx) => (
            <button
              key={`${s.stepNumber}-${idx}`}
              type="button"
              onClick={() => setStepIdx(idx)}
              title={s.title}
              className={`min-w-[54px] flex-1 rounded-xl border-2 border-[#111] px-2.5 py-2 font-mono text-xs font-extrabold cursor-pointer transition ${
                idx === safeIdx
                  ? 'bg-[#FFE866] shadow-[2px_2px_0_#111]'
                  : idx < safeIdx
                    ? 'bg-[#A7F3D0]'
                    : 'bg-white hover:bg-[#FFFDF5]'
              }`}
            >
              0{idx + 1}
            </button>
          ))}
        </div>
      </ArcadeCard>

      {/* Active Step Card */}
      <ArcadeCard tone="white" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span className="font-mono text-xs font-bold uppercase text-[#555]">
              {topicTitle} · Part 0{current.stepNumber} of 0{steps.length}
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              {current.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onOpenTutor(`${current.title} — ${topicTitle}?`)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#111] bg-[#DDD6FE] px-3 py-2 font-mono text-xs font-bold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866]"
          >
            <HelpCircle className="h-4 w-4" />
            {ui.waitWhy}
          </button>
        </div>

        <p className="text-sm sm:text-base leading-relaxed text-[#222]">{current.explanation}</p>

        {/* Worked Example Box */}
        <div className="rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-4 shadow-[3px_3px_0_#111]">
          <div className="font-mono text-[11px] font-extrabold uppercase text-[#6D28D9] mb-1">
            ★ {ui.concreteExample}
          </div>
          <p className="text-sm sm:text-[15px] leading-relaxed text-[#111]">{current.example}</p>
        </div>

        {/* Key Takeaway Banner */}
        <div className="rounded-xl border-2 border-[#111] bg-[#FFE866] p-3.5 flex items-start gap-2.5">
          <Sparkles className="h-5 w-5 shrink-0 text-[#111] mt-0.5" />
          <div>
            <div className="font-mono text-[10px] font-extrabold uppercase">{ui.keyTakeaway}</div>
            <p className="font-display text-sm sm:text-base font-bold">{current.keyTakeaway}</p>
          </div>
        </div>

        {/* Prev / Next Navigation */}
        <div className="flex items-center justify-between gap-2.5 pt-2">
          <ArcadeButton
            variant="white"
            disabled={safeIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            {ui.prev}
          </ArcadeButton>

          {safeIdx < steps.length - 1 ? (
            <ArcadeButton
              variant="ink"
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              className="flex-1 sm:flex-none sm:px-6"
            >
              {ui.nextStep}
              <ArrowRight className="h-4 w-4" />
            </ArcadeButton>
          ) : (
            <ArcadeButton variant="coral" onClick={onOpenQuiz} className="flex-1 sm:flex-none sm:px-6">
              <CheckSquare className="h-4 w-4" />
              {ui.takeMasteryQuiz}
            </ArcadeButton>
          )}
        </div>
      </ArcadeCard>

      {/* Pitfalls & Cheat-Sheet Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ArcadeCard tone="coral">
          <div className="flex items-center gap-2 font-display text-base font-extrabold mb-3">
            <AlertTriangle className="h-5 w-5 text-[#111]" />
            {ui.commonPitfalls}
          </div>
          <ul className="space-y-2 text-sm text-[#111]">
            {deepDive.commonPitfalls.map((pitfall, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono font-extrabold">×</span>
                <span>{pitfall}</span>
              </li>
            ))}
          </ul>
        </ArcadeCard>

        <ArcadeCard tone="mint">
          <div className="flex items-center gap-2 font-display text-base font-extrabold mb-3">
            <BookmarkCheck className="h-5 w-5 text-[#111]" />
            {ui.quickCheatSheet}
          </div>
          <ul className="space-y-2 text-sm text-[#111]">
            {deepDive.cheatSheet.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono font-extrabold">✓</span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </ArcadeCard>
      </div>
    </div>
  );
}
