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
 * Full Deep Dive study deck. v2 content is paged: Intro (why it matters, prerequisites, objectives) →
 * 3–5 steps (explanation, worked example, optional code, unscored checkpoint) → Wrap-up (misconceptions,
 * trade-offs, cheat sheet, explain-it-back). v1 content (no `version`) renders as plain steps + a drawer.
 * Per-step Bulbul narration with Auto-Next, live Comfort Language translation, and tutor triggers throughout.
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
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const steps = deepDive.steps || [];

  // Pages: [Intro?] + steps + [Wrap-up?]. v1 data has neither, so its indexes are unchanged.
  const isV2 = deepDive.version === 2;
  const stepOffset = isV2 && deepDive.primer ? 1 : 0;
  const pageCount = stepOffset + steps.length + (isV2 ? 1 : 0);

  useEffect(() => {
    setStepIdx(savedStep(storageKey));
    setSummaryOpen(false);
    setAutoPlayKey(null);
    setPicks({});
    setFlipped({});
  }, [topicTitle, storageKey]);

  // Persist only from user actions (not an effect) so a key change can never save one topic's step under another.
  const changeStep = useCallback(
    (next: number) => {
      setStepIdx(next);
      // finished is sticky: once the last step has been reached it stays reached, even if you go back.
      const finished =
        next >= pageCount - 1 || Boolean(readStored<{ finished?: boolean }>(storageKey)?.finished);
      writeStored(storageKey, { stepIdx: next, finished });
      if (finished) onFinished?.();
    },
    [storageKey, pageCount, onFinished]
  );

  const safeIdx = Math.min(stepIdx, Math.max(0, pageCount - 1));
  const isLastPage = pageCount > 0 && safeIdx === pageCount - 1;
  const onPrimer = stepOffset === 1 && safeIdx === 0;
  const onWrap = isV2 && isLastPage;
  const current = onPrimer || onWrap ? undefined : steps[safeIdx - stepOffset];
  const progressPct = pageCount > 0 ? Math.round(((safeIdx + 1) / pageCount) * 100) : 100;

  // v1 only: the Pitfalls & Cheat-Sheet drawer opens on the last step.
  useEffect(() => {
    if (!isV2 && isLastPage) setSummaryOpen(true);
  }, [isV2, isLastPage]);

  // Clean spoken narration script for the active Deep Dive step
  const stepAudioScript = useMemo(() => {
    if (!current) return '';
    return [
      `Step ${current.stepNumber}: ${current.title}.`,
      current.explanation,
      current.workedExample?.length
        ? `Worked example: ${current.workedExample.map((w) => `${w.label}. ${w.detail}`).join(' ')}`
        : '',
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
    const myths = (deepDive.misconceptions ?? []).map((m) => `${m.myth} Actually: ${m.truth}`).join(' ');
    return [
      `${topicTitle} summary.`,
      myths ? `Common misconceptions. ${myths}` : pitfalls ? `Common pitfalls to avoid: ${pitfalls}.` : '',
      cheat ? `Quick cheat-sheet: ${cheat}.` : '',
    ]
      .filter(Boolean)
      .join(' ');
  }, [deepDive.cheatSheet, deepDive.commonPitfalls, deepDive.misconceptions, topicTitle]);

  const handleStepAudioEnded = useCallback(() => {
    if (!autoNextVoice || safeIdx >= pageCount - 1) return;
    const nextIdx = safeIdx + 1;
    setAutoPlayKey(`${topicTitle}::step-${nextIdx}::${Date.now()}`);
    changeStep(nextIdx);
  }, [autoNextVoice, safeIdx, pageCount, topicTitle, changeStep]);

  // Desktop shortcut: ←/→ move between steps (never while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.key === 'ArrowRight' && safeIdx < pageCount - 1) {
        setAutoPlayKey(null);
        changeStep(safeIdx + 1);
      } else if (e.key === 'ArrowLeft' && safeIdx > 0) {
        setAutoPlayKey(null);
        changeStep(safeIdx - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeIdx, pageCount, changeStep]);

  if (pageCount === 0 || (!current && !onPrimer && !onWrap)) return null;

  const goTo = (idx: number) => {
    setAutoPlayKey(null);
    changeStep(Math.max(0, Math.min(pageCount - 1, idx)));
  };

  const pillLabel = (idx: number) =>
    stepOffset === 1 && idx === 0 ? '★' : isV2 && idx === pageCount - 1 ? '✓' : `0${idx - stepOffset + 1}`;
  const pillTitle = (idx: number) =>
    stepOffset === 1 && idx === 0
      ? ui.ddPageLabel('primer')
      : isV2 && idx === pageCount - 1
        ? ui.ddPageLabel('wrap')
        : steps[idx - stepOffset]?.title;

  const nextLabel = onPrimer
    ? ui.ddStartSteps
    : isV2 && safeIdx === pageCount - 2
      ? ui.ddWrapUp
      : ui.nextStep;

  const pick = (stepIndex: number, option: number) => setPicks((p) => (stepIndex in p ? p : { ...p, [stepIndex]: option }));

  return (
    <div className="space-y-5">
      {/* Progress Header */}
      <ArcadeCard compact tone="white">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <ArcadeBadge tone="mint">{ui.stepOf(safeIdx + 1, pageCount)}</ArcadeBadge>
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

        <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#111] bg-[#FFFDF5]">
          <div className="h-full bg-[#FF6B4A] transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>

        {/* Page pills scroll sideways on phones instead of wrapping into a tall block */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {Array.from({ length: pageCount }, (_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goTo(idx)}
              title={pillTitle(idx)}
              aria-label={pillTitle(idx)}
              aria-current={idx === safeIdx ? 'step' : undefined}
              className={`min-h-[44px] min-w-[54px] flex-1 shrink-0 rounded-xl border-2 border-[#111] px-2.5 font-mono text-xs font-extrabold cursor-pointer transition ${
                idx === safeIdx
                  ? 'bg-[#FFE866] shadow-[2px_2px_0_#111]'
                  : idx < safeIdx
                    ? 'bg-[#A7F3D0]'
                    : 'bg-white hover:bg-[#FFFDF5]'
              }`}
            >
              {pillLabel(idx)}
            </button>
          ))}
        </div>
      </ArcadeCard>

      {/* Intro page */}
      {onPrimer && deepDive.primer && (
        <ArcadeCard tone="yellow" className="space-y-4">
          <ArcadeBadge tone="ink">{ui.ddBeforeStart}</ArcadeBadge>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">{topicTitle}</h2>

          <div className="rounded-xl border-2 border-[#111] bg-white p-4">
            <div className="font-mono text-[11px] font-extrabold uppercase text-[#B91C1C] mb-1">{ui.ddWhyMatters}</div>
            <p className="text-sm sm:text-base leading-relaxed">{deepDive.primer.whyItMatters}</p>
          </div>

          {deepDive.primer.prerequisites.length > 0 && (
            <div className="rounded-xl border-2 border-[#111] bg-white p-4">
              <div className="font-mono text-[11px] font-extrabold uppercase text-[#6D28D9] mb-2">{ui.ddPrereqs}</div>
              <div className="space-y-1.5">
                {deepDive.primer.prerequisites.map((p, i) => (
                  <details key={i} className="rounded-lg border-2 border-[#111] bg-[#FFFDF5] px-3 py-2">
                    <summary className="cursor-pointer font-display text-sm font-extrabold">{p.term}</summary>
                    <p className="mt-1.5 text-sm text-[#333]">{p.meaning}</p>
                  </details>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border-2 border-[#111] bg-white p-4">
            <div className="font-mono text-[11px] font-extrabold uppercase text-[#047857] mb-2">{ui.ddObjectives}</div>
            <ul className="space-y-1.5 text-sm sm:text-base">
              {deepDive.primer.objectives.map((o, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono font-extrabold text-[#047857]">✓</span>
                  <span>{o.replace(/^By the end you can\s*/i, '')}</span>
                </li>
              ))}
            </ul>
          </div>
        </ArcadeCard>
      )}

      {/* Step page */}
      {current && (
        <ArcadeCard tone="white" className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <span className="font-mono text-xs font-bold uppercase text-[#555]">
                {ui.partOf(topicTitle, current.stepNumber, steps.length)}
              </span>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold leading-tight">{current.title}</h2>
            </div>

            <button
              type="button"
              onClick={() => onOpenTutor(`${current.title} — ${topicTitle}?`)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#111] bg-[#DDD6FE] px-3 py-2 font-mono text-xs font-bold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866]"
            >
              <HelpCircle className="h-4 w-4" />
              {ui.waitWhy}
            </button>
          </div>

          <AudioSparkPlayer
            compact
            preload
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

          {/* Worked example: a numbered mini-timeline (v2) or the single example box (v1) */}
          <div className="rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-4 shadow-[3px_3px_0_#111]">
            <div className="font-mono text-[11px] font-extrabold uppercase text-[#6D28D9] mb-2">
              ★ {current.workedExample?.length ? ui.ddWorkedExample : ui.concreteExample}
            </div>
            {current.workedExample?.length ? (
              <ol className="space-y-2.5">
                {current.workedExample.map((w, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#111] bg-[#FFE866] font-mono text-[11px] font-extrabold">
                      {i + 1}
                    </span>
                    <span className="min-w-0 text-sm sm:text-[15px] leading-relaxed">
                      <strong className="font-display">{w.label}.</strong> {w.detail}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#111]">{current.example}</p>
            )}
            {current.workedExample?.length && current.example ? (
              <p className="mt-3 border-t-2 border-dashed border-[#111]/30 pt-2.5 text-xs sm:text-sm text-[#444]">
                {current.example}
              </p>
            ) : null}
          </div>

          {current.code && (
            <div>
              <div className="mb-1 font-mono text-[10px] font-extrabold uppercase text-[#555]">{current.code.language}</div>
              <pre className="max-w-full overflow-x-auto rounded-xl border-2 border-[#111] bg-[#111] p-3 font-mono text-xs leading-relaxed text-[#FFFDF5]">
                <code>{current.code.snippet}</code>
              </pre>
            </div>
          )}

          {/* Checkpoint: unscored; never blocks Next */}
          {current.checkpoint && (
            <div className="rounded-xl border-2 border-[#111] bg-[#DDD6FE]/60 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-extrabold uppercase text-[#5B21B6]">
                  ⚡ {ui.ddCheckpoint}
                </span>
                {!(safeIdx in picks) && (
                  <span className="font-mono text-[10px] font-bold text-[#555]">{ui.ddCheckpointHint}</span>
                )}
              </div>
              <p className="font-display text-base font-extrabold leading-snug">{current.checkpoint.question}</p>
              <div className="space-y-2" role="group" aria-label={ui.ddCheckpoint}>
                {current.checkpoint.options.map((opt, oi) => {
                  const answered = safeIdx in picks;
                  const isRight = oi === current.checkpoint!.correctIndex;
                  const isPicked = picks[safeIdx] === oi;
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={answered}
                      onClick={() => pick(safeIdx, oi)}
                      className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border-2 border-[#111] px-3 py-2.5 text-left text-sm font-medium transition ${
                        answered
                          ? isRight
                            ? 'bg-[#A7F3D0]'
                            : isPicked
                              ? 'bg-[#FFE1D9]'
                              : 'bg-white opacity-60'
                          : 'bg-white cursor-pointer hover:bg-[#FFE866]/50'
                      }`}
                    >
                      <span className="font-mono font-extrabold">{String.fromCharCode(65 + oi)}</span>
                      <span className="min-w-0 flex-1">{opt}</span>
                      {answered && isRight && <span aria-hidden="true">✓</span>}
                    </button>
                  );
                })}
              </div>
              {safeIdx in picks && (
                <div className="rounded-xl border-2 border-[#111] bg-white p-3 text-sm space-y-2" role="status">
                  <p>
                    <strong>{picks[safeIdx] === current.checkpoint.correctIndex ? ui.ddRight : ui.ddNotQuite}</strong>{' '}
                    {current.checkpoint.explanation}
                  </p>
                  {picks[safeIdx] !== current.checkpoint.correctIndex && (
                    <button
                      type="button"
                      onClick={() => onOpenTutor(ui.ddCheckpointPrefill(topicTitle, current.checkpoint!.question))}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#111] bg-[#DDD6FE] px-3 font-mono text-xs font-bold cursor-pointer hover:bg-[#FFE866]"
                    >
                      <HelpCircle className="h-4 w-4" />
                      {ui.ddAskWhy}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border-2 border-[#111] bg-[#FFE866] p-3.5 flex items-start gap-2.5">
            <Sparkles className="h-5 w-5 shrink-0 text-[#111] mt-0.5" />
            <div>
              <div className="font-mono text-[10px] font-extrabold uppercase">{ui.keyTakeaway}</div>
              <p className="font-display text-sm sm:text-base font-bold">{current.keyTakeaway}</p>
            </div>
          </div>
        </ArcadeCard>
      )}

      {/* Wrap-up page */}
      {onWrap && (
        <ArcadeCard tone="white" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ArcadeBadge tone="ink">{ui.ddWrapUp}</ArcadeBadge>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold">{topicTitle}</h2>
          </div>

          <AudioSparkPlayer
            compact
            preload
            title={ui.listenToSummary}
            script={summaryAudioScript}
            languageCode={language}
            translating={translating}
          />

          {deepDive.misconceptions && deepDive.misconceptions.length > 0 ? (
            <div className="space-y-2">
              <div className="font-display text-base font-extrabold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#B91C1C]" />
                {ui.ddMisconceptions}
              </div>
              {deepDive.misconceptions.map((m, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setFlipped((f) => ({ ...f, [i]: !f[i] }))}
                  aria-expanded={Boolean(flipped[i])}
                  className={`block min-h-[44px] w-full rounded-xl border-2 border-[#111] p-3.5 text-left cursor-pointer transition ${
                    flipped[i] ? 'bg-[#A7F3D0]' : 'bg-[#FFE1D9] hover:bg-[#FFE1D9]/70'
                  }`}
                >
                  <span className="font-mono text-[10px] font-extrabold uppercase">
                    {flipped[i] ? `✓ ${ui.ddTruth}` : `✗ ${ui.ddMyth}`}
                  </span>
                  <span className="mt-0.5 block text-sm sm:text-base">{flipped[i] ? m.truth : m.myth}</span>
                </button>
              ))}
            </div>
          ) : (
            deepDive.commonPitfalls.length > 0 && (
              <div className="rounded-xl border-2 border-[#111] bg-[#FFE1D9]/65 p-3.5">
                <div className="flex items-center gap-2 font-display text-sm font-extrabold mb-2">
                  <AlertTriangle className="h-4 w-4 text-[#B91C1C]" />
                  {ui.commonPitfalls}
                </div>
                <ul className="space-y-1.5 text-sm">
                  {deepDive.commonPitfalls.map((p, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono font-extrabold">×</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          )}

          {deepDive.tradeoffs && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border-2 border-[#111] bg-[#A7F3D0]/65 p-3.5">
                <div className="font-display text-sm font-extrabold mb-2">✓ {ui.ddUseWhen}</div>
                <ul className="space-y-1.5 text-sm">
                  {deepDive.tradeoffs.useWhen.map((t, i) => (
                    <li key={i}>• {t}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border-2 border-[#111] bg-[#FFE1D9]/65 p-3.5">
                <div className="font-display text-sm font-extrabold mb-2">✗ {ui.ddAvoidWhen}</div>
                <ul className="space-y-1.5 text-sm">
                  {deepDive.tradeoffs.avoidWhen.map((t, i) => (
                    <li key={i}>• {t}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-3.5">
            <div className="flex items-center gap-2 font-display text-sm font-extrabold mb-2">
              <BookmarkCheck className="h-4 w-4 text-[#047857]" />
              {ui.quickCheatSheet}
            </div>
            <ul className="space-y-1.5 text-sm">
              {deepDive.cheatSheet.map((c, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono font-extrabold">✓</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          {deepDive.explainItBack && (
            <div className="rounded-xl border-2 border-[#111] bg-[#FFE866] p-4 space-y-3">
              <div className="font-mono text-[11px] font-extrabold uppercase">🎤 {ui.ddExplainBack}</div>
              <p className="font-display text-base font-bold">{deepDive.explainItBack}</p>
              <div className="flex flex-wrap gap-2">
                <ArcadeButton variant="coral" onClick={onOpenQuiz}>
                  <CheckSquare className="h-4 w-4" />
                  {ui.takeMasteryQuiz}
                </ArcadeButton>
                <ArcadeButton variant="white" onClick={() => onOpenTutor(deepDive.explainItBack)}>
                  <HelpCircle className="h-4 w-4" />
                  {ui.ddExplainWithTutor}
                </ArcadeButton>
              </div>
            </div>
          )}
        </ArcadeCard>
      )}

      {/* Prev / Next: sticky to the bottom edge on phones so it's always under the thumb */}
      <div className="sticky bottom-0 z-10 -mx-3 flex items-center justify-between gap-2.5 border-t-2 border-[#111] bg-[#FFFDF5]/95 px-3 py-2.5 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <ArcadeButton variant="white" disabled={safeIdx === 0} onClick={() => goTo(safeIdx - 1)}>
          <ArrowLeft className="h-4 w-4" />
          {ui.prev}
        </ArcadeButton>

        {safeIdx < pageCount - 1 ? (
          <ArcadeButton variant="ink" onClick={() => goTo(safeIdx + 1)} className="flex-1 sm:flex-none sm:px-6">
            {nextLabel}
            <ArrowRight className="h-4 w-4" />
          </ArcadeButton>
        ) : (
          <ArcadeButton variant="coral" onClick={onOpenQuiz} className="flex-1 sm:flex-none sm:px-6">
            <CheckSquare className="h-4 w-4" />
            {ui.takeMasteryQuiz}
          </ArcadeButton>
        )}
      </div>

      {/* v1 only: collapsible Pitfalls & Cheat-Sheet drawer with voice summary */}
      {!isV2 && (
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
            <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${summaryOpen ? 'rotate-180' : ''}`} />
          </button>

          {summaryOpen && (
            <div className="border-t-2 border-[#111] bg-[#FFFDF5] p-4 space-y-4">
              <AudioSparkPlayer
                compact
                preload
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
      )}
    </div>
  );
}
