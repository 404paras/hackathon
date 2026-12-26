import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckSquare,
  ChevronDown,
  HelpCircle,
  Loader2,
  Repeat,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { getUi } from '../../config/i18n';
import type { SupportedLang, TopicDeepDive } from '../../types';
import { isTypingTarget } from '../../utils/keyboard';
import { readStored, writeStored } from '../../utils/studyProgress';
import { AudioSparkPlayer } from './AudioSparkPlayer';

interface DeepDiveViewProps {
  topicTitle: string;
  deepDive: TopicDeepDive;
  language: SupportedLang;
  translating?: boolean;
  /** Saved-progress key for this learner + topic + style; omit to disable persistence. */
  storageKey?: string | null;
  /** Fired once the learner reaches the final step (drives the journey bar's Study checkmark). */
  onFinished?: () => void;
  onOpenQuiz: () => void;
  onOpenTutor: (prefill?: string) => void;
}

function savedStep(key: string | null | undefined): number {
  const v = readStored<{ stepIdx?: unknown }>(key ?? null)?.stepIdx;
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0;
}

/**
 * Adaptive Full Deep Dive study deck supporting dynamic step counts (3–6 steps),
 * per-step Sarvam Bulbul v4 voice narration with optional Auto-Next hands-free study,
 * Pitfalls & Cheat-Sheet audio summary, live Comfort Language translation,
 * and inline micro-tutor triggers.
 */
export function DeepDiveView({
  topicTitle,
  deepDive,
  language,
  translating = false,
  storageKey = null,
  onFinished,
  onOpenQuiz,
  onOpenTutor,
}: DeepDiveViewProps) {
  const ui = getUi(language);
  const [stepIdx, setStepIdx] = useState(() => savedStep(storageKey));
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [autoNextVoice, setAutoNextVoice] = useState(false);
  const [autoPlayKey, setAutoPlayKey] = useState<string | null>(null);
  const steps = deepDive.steps || [];

  useEffect(() => {
    setStepIdx(savedStep(storageKey));
    setSummaryOpen(false);
    setAutoPlayKey(null);
  }, [topicTitle, storageKey]);

  // Persist only from user actions (not an effect) so a key change can never save one topic's step under another.
  const changeStep = useCallback(
    (next: number) => {
      setStepIdx(next);
      // finished is sticky: once the last step has been reached it stays reached, even if you go back.
      const finished =
        next >= steps.length - 1 || Boolean(readStored<{ finished?: boolean }>(storageKey)?.finished);
      writeStored(storageKey, { stepIdx: next, finished });
      if (finished) onFinished?.();
    },
    [storageKey, steps.length, onFinished]
  );

  const safeIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const isFinalStep = steps.length > 0 && safeIdx === steps.length - 1;
  const current = steps[safeIdx] ?? steps[0];
  const progressPct = steps.length > 0 ? Math.round(((safeIdx + 1) / steps.length) * 100) : 100;

  useEffect(() => {
    if (isFinalStep) setSummaryOpen(true);
  }, [isFinalStep]);

  // Clean spoken narration script for the active Deep Dive step
  const stepAudioScript = useMemo(() => {
    if (!current) return '';
    return [
      `Step ${current.stepNumber}: ${current.title}.`,
      current.explanation,
      current.example ? `Concrete example: ${current.example}` : '',
      current.keyTakeaway ? `Key takeaway: ${current.keyTakeaway}` : '',
    ]
      .filter(Boolean)
      .join(' ');
  }, [current]);

  // Spoken narration script for Common Pitfalls & Quick Cheat-Sheet
  const summaryAudioScript = useMemo(() => {
    const pitfalls = deepDive.commonPitfalls.join('. ');
    const cheat = deepDive.cheatSheet.join('. ');
    return [
      `${topicTitle} summary.`,
      pitfalls ? `Common pitfalls to avoid: ${pitfalls}.` : '',
      cheat ? `Quick cheat-sheet: ${cheat}.` : '',
    ]
      .filter(Boolean)
      .join(' ');
  }, [deepDive.cheatSheet, deepDive.commonPitfalls, topicTitle]);

  const handleStepAudioEnded = useCallback(() => {
    if (!autoNextVoice || safeIdx >= steps.length - 1) return;
    const nextIdx = safeIdx + 1;
    setAutoPlayKey(`${topicTitle}::step-${nextIdx}::${Date.now()}`);
    changeStep(nextIdx);
  }, [autoNextVoice, safeIdx, steps.length, topicTitle, changeStep]);

  // Desktop shortcut: ←/→ move between steps (never while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.key === 'ArrowRight' && safeIdx < steps.length - 1) {
        setAutoPlayKey(null);
        changeStep(safeIdx + 1);
      } else if (e.key === 'ArrowLeft' && safeIdx > 0) {
        setAutoPlayKey(null);
        changeStep(safeIdx - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeIdx, steps.length, changeStep]);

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
          <span className="font-mono text-xs font-extrabold">
            {progressPct}% {ui.completePct}
          </span>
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
              onClick={() => {
                setAutoPlayKey(null);
                changeStep(idx);
              }}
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
              {ui.partOf(topicTitle, current.stepNumber, steps.length)}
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

        {/* Hands-Free Step Voice Narration Player */}
        <AudioSparkPlayer
          compact
          title={ui.listenToStep(current.stepNumber)}
          script={stepAudioScript}
          languageCode={language}
          translating={translating}
          onEnded={handleStepAudioEnded}
          autoPlayKey={autoPlayKey}
          headerExtra={
            <button
              type="button"
              onClick={() => setAutoNextVoice((v) => !v)}
              title={ui.autoNextHint}
              className={`inline-flex items-center gap-1 rounded-full border-2 border-[#111] px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase cursor-pointer transition ${
                autoNextVoice ? 'bg-[#FFE866]' : 'bg-white hover:bg-[#FFFDF5]'
              }`}
            >
              <Repeat className="h-3 w-3" />
              {ui.autoNext(autoNextVoice)}
            </button>
          }
        />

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
            onClick={() => {
              setAutoPlayKey(null);
              changeStep(Math.max(0, safeIdx - 1));
            }}
          >
            <ArrowLeft className="h-4 w-4" />
            {ui.prev}
          </ArcadeButton>

          {safeIdx < steps.length - 1 ? (
            <ArcadeButton
              variant="ink"
              onClick={() => {
                setAutoPlayKey(null);
                changeStep(Math.min(steps.length - 1, safeIdx + 1));
              }}
              className="flex-1 sm:flex-none sm:px-6"
            >
              {ui.nextStep}
              <ArrowRight className="h-4 w-4" />
            </ArcadeButton>
          ) : (
            <ArcadeButton
              variant="coral"
              onClick={onOpenQuiz}
              className="flex-1 sm:flex-none sm:px-6"
            >
              <CheckSquare className="h-4 w-4" />
              {ui.takeMasteryQuiz}
            </ArcadeButton>
          )}
        </div>
      </ArcadeCard>

      {/* Collapsible Pitfalls & Cheat-Sheet Drawer with Voice Summary */}
      <div className="rounded-2xl border-[2.5px] border-[#111] bg-white shadow-[4px_4px_0_#111] overflow-hidden">
        <button
          type="button"
          onClick={() => setSummaryOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 px-4 py-3.5 text-left cursor-pointer hover:bg-[#FFFDF5] transition"
        >
          <div className="flex flex-wrap items-center gap-2">
            <BookmarkCheck className="h-4 w-4 text-[#047857]" />
            <span className="font-display text-sm sm:text-base font-extrabold">
              {ui.commonPitfalls} & {ui.quickCheatSheet}
            </span>
            <span className="font-mono text-[10px] font-bold uppercase text-[#555]">
              {ui.keyPoints(deepDive.commonPitfalls.length + deepDive.cheatSheet.length)}
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${summaryOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {summaryOpen && (
          <div className="border-t-2 border-[#111] bg-[#FFFDF5] p-4 space-y-4">
            <AudioSparkPlayer
              compact
              title={ui.listenToSummary}
              script={summaryAudioScript}
              languageCode={language}
              translating={translating}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border-2 border-[#111] bg-[#FFE1D9]/65 p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold mb-2">
                  <AlertTriangle className="h-4 w-4 text-[#B91C1C]" />
                  {ui.commonPitfalls}
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#111]">
                  {deepDive.commonPitfalls.map((pitfall, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono font-extrabold">×</span>
                      <span>{pitfall}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border-2 border-[#111] bg-[#A7F3D0]/65 p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold mb-2">
                  <BookmarkCheck className="h-4 w-4 text-[#047857]" />
                  {ui.quickCheatSheet}
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#111]">
                  {deepDive.cheatSheet.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono font-extrabold">✓</span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
