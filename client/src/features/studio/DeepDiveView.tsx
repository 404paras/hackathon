import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckSquare,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import type { TopicDeepDive } from '../../types';

interface DeepDiveViewProps {
  topicTitle: string;
  deepDive: TopicDeepDive;
  onOpenQuiz: () => void;
  onOpenTutor: (prefill?: string) => void;
}

/**
 * Interactive 4-Step Full Deep Dive study deck with chunky progress bar,
 * worked examples, pitfalls, cheat-sheet, and inline micro-tutor trigger.
 */
export function DeepDiveView({
  topicTitle,
  deepDive,
  onOpenQuiz,
  onOpenTutor,
}: DeepDiveViewProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const steps = deepDive.steps || [];
  const current = steps[stepIdx] ?? steps[0];
  const progressPct = steps.length > 0 ? Math.round(((stepIdx + 1) / steps.length) * 100) : 100;

  if (!current) return null;

  return (
    <div className="space-y-5">
      {/* Step Progress Header */}
      <ArcadeCard compact tone="white">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <ArcadeBadge tone="mint">
            Step {stepIdx + 1} of {steps.length}
          </ArcadeBadge>
          <span className="font-mono text-xs font-extrabold">{progressPct}% Complete</span>
        </div>

        {/* Chunky Progress Bar */}
        <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#111] bg-[#FFFDF5]">
          <div
            className="h-full bg-[#FF6B4A] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Step Pill Selector */}
        <div className="mt-3 grid grid-cols-4 gap-2">
          {steps.map((s, idx) => (
            <button
              key={s.stepNumber}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`rounded-xl border-2 border-[#111] py-2 font-mono text-xs font-extrabold cursor-pointer transition ${
                idx === stepIdx
                  ? 'bg-[#FFE866] shadow-[2px_2px_0_#111]'
                  : idx < stepIdx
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
          <div>
            <span className="font-mono text-xs font-bold uppercase text-[#555]">
              {topicTitle} · Part 0{current.stepNumber}
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              {current.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenTutor(`In "${current.title}", wait — why does this step work this way?`)
            }
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111] bg-[#DDD6FE] px-3 py-2 font-mono text-xs font-bold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866]"
          >
            <HelpCircle className="h-4 w-4" />
            Wait, why?
          </button>
        </div>

        <p className="text-sm sm:text-base leading-relaxed text-[#222]">{current.explanation}</p>

        {/* Worked Example Box */}
        <div className="rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-4 shadow-[3px_3px_0_#111]">
          <div className="font-mono text-[11px] font-extrabold uppercase text-[#6D28D9] mb-1">
            ★ Concrete Example
          </div>
          <p className="text-sm sm:text-[15px] leading-relaxed text-[#111]">{current.example}</p>
        </div>

        {/* Key Takeaway Banner */}
        <div className="rounded-xl border-2 border-[#111] bg-[#FFE866] p-3.5 flex items-start gap-2.5">
          <Sparkles className="h-5 w-5 shrink-0 text-[#111] mt-0.5" />
          <div>
            <div className="font-mono text-[10px] font-extrabold uppercase">Key Takeaway</div>
            <p className="font-display text-sm sm:text-base font-bold">{current.keyTakeaway}</p>
          </div>
        </div>

        {/* Prev / Next Navigation */}
        <div className="flex items-center justify-between gap-2.5 pt-2">
          <ArcadeButton
            variant="white"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            Prev
          </ArcadeButton>

          {stepIdx < steps.length - 1 ? (
            <ArcadeButton
              variant="ink"
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              className="flex-1 sm:flex-none sm:px-6"
            >
              Next Step
              <ArrowRight className="h-4 w-4" />
            </ArcadeButton>
          ) : (
            <ArcadeButton variant="coral" onClick={onOpenQuiz} className="flex-1 sm:flex-none sm:px-6">
              <CheckSquare className="h-4 w-4" />
              Take Mastery Quiz →
            </ArcadeButton>
          )}
        </div>
      </ArcadeCard>

      {/* Pitfalls & Cheat-Sheet Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ArcadeCard tone="coral">
          <div className="flex items-center gap-2 font-display text-base font-extrabold mb-3">
            <AlertTriangle className="h-5 w-5 text-[#111]" />
            Common Pitfalls to Avoid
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
            Quick Revision Cheat-Sheet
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
