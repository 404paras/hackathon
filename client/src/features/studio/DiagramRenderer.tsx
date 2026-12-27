import { motion } from 'framer-motion';
import { Fragment, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { getUi } from '../../config/i18n';
import type { ConceptDiagram, SupportedLang } from '../../types';

interface DiagramRendererProps {
  topicTitle?: string;
  diagram: ConceptDiagram;
  language: SupportedLang;
  onAskTutor?: (prefill: string) => void;
}

type Mode = 'trace' | 'break' | 'done';

const MAX_ROUNDS = 3;
const RING_MIN = 3;
const RING_MAX = 6;

/** Short token that "rides" along the map: a quoted bit of the example, else its first words. */
function riderOf(example?: string): string {
  if (!example) return '';
  const quoted = example.match(/[`"“']([^`"”']{2,24})[`"”']/);
  if (quoted) return quoted[1];
  const text = example.trim();
  return text.length > 20 ? `${text.slice(0, 18).trimEnd()}…` : text;
}

const shuffled = <T,>(items: T[]): T[] => [...items].sort(() => Math.random() - 0.5);

/**
 * Concept Map — "Trace & Break".
 * Trace: follow one concrete example through each step, predicting what happens before revealing it.
 * Break: for a few steps, the AI's `whatIfBroken` failure is shown and the learner taps the missing step.
 * Layouts: cycle → ring (sm+), flow → row (md+), compare → columns; everything stacks on phones.
 * Uses only fields the brief already has (`exampleInput`, `sampleState`, `whatIfBroken`).
 */
export function DiagramRenderer({ topicTitle, diagram, language, onAskTutor }: DiagramRendererProps) {
  const ui = getUi(language);
  const riderId = `rider-${useId()}`;
  const nodes = diagram.nodes ?? [];
  const rider = riderOf(diagram.exampleInput);

  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<Mode>('trace');
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const timer = useRef<number | undefined>(undefined);

  // Steps that have a failure story; the Break phase needs at least two to be a real question.
  const breakKey = nodes.map((n) => (n.whatIfBroken ? 1 : 0)).join('');
  const rounds = useMemo(() => {
    const ids = [...breakKey].flatMap((c, i) => (c === '1' ? [i] : []));
    return ids.length < 2 ? [] : shuffled(ids).slice(0, MAX_ROUNDS);
  }, [breakKey, run]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // New diagram (topic switch / translation of structure) → start over.
  useEffect(() => {
    window.clearTimeout(timer.current);
    setMode('trace');
    setIdx(0);
    setRevealed(false);
    setRound(0);
    setPicked(null);
    setResults([]);
  }, [diagram.caption, nodes.length]);

  const safeIdx = Math.min(idx, Math.max(0, nodes.length - 1));
  const node = nodes[safeIdx];
  if (!node) return null;

  const ring = diagram.layout === 'cycle' && nodes.length >= RING_MIN && nodes.length <= RING_MAX;
  const edgeLabel = (i: number) =>
    diagram.edges.find((e) => e.from === nodes[i]?.id && e.to === nodes[i + 1]?.id)?.label;
  const target = mode === 'break' ? rounds[round] : -1;
  const hasState = Boolean(node.sampleState);

  const restart = () => {
    window.clearTimeout(timer.current);
    setRun((r) => r + 1);
    setMode('trace');
    setIdx(0);
    setRevealed(false);
    setRound(0);
    setPicked(null);
    setResults([]);
  };

  const goNext = () => {
    if (safeIdx < nodes.length - 1) {
      setIdx(safeIdx + 1);
      setRevealed(false);
    } else {
      setMode(rounds.length > 0 ? 'break' : 'done');
    }
  };

  const goBack = () => {
    if (safeIdx === 0) return;
    setIdx(safeIdx - 1);
    setRevealed(true);
  };

  const pick = (i: number) => {
    if (mode === 'trace') {
      setIdx(i);
      setRevealed(false);
      return;
    }
    if (mode !== 'break' || picked !== null) return;
    const ok = i === target;
    setPicked(i);
    setResults((r) => [...r, ok]);
    timer.current = window.setTimeout(
      () => {
        setPicked(null);
        if (round + 1 >= rounds.length) setMode('done');
        else setRound(round + 1);
      },
      ok ? 650 : 1300
    );
  };

  const seen = (i: number) => mode !== 'trace' || i < safeIdx || (i === safeIdx && revealed);
  const score = results.filter(Boolean).length;
  const missed = rounds[results.indexOf(false)];
  const askStep = nodes[missed ?? nodes.length - 1]?.label ?? node.label;

  const phaseLabel =
    mode === 'trace'
      ? ui.cmTrace(safeIdx + 1, nodes.length)
      : mode === 'break'
        ? ui.cmBreakRound(round + 1, rounds.length)
        : '✓';

  // In Break mode the failure story goes above the map so it stays in view while tapping.
  const breakOrder = mode === 'break';
  const stageClass = ring
    ? 'relative flex flex-col gap-4 pl-2 sm:block sm:h-[400px] sm:pl-0'
    : diagram.layout === 'compare'
      ? 'grid gap-4 pl-2 sm:grid-cols-2 sm:pl-0'
      : 'flex flex-col gap-3 pl-2 md:flex-row md:items-stretch md:pl-0';

  return (
    <div className="flex flex-col gap-4 rounded-2xl border-[2.5px] border-[#111] bg-white p-4 shadow-[4px_4px_0_#111] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ArcadeBadge tone="ink">◈ {ui.cmTitle}</ArcadeBadge>
        <span className="font-mono text-[11px] font-extrabold uppercase text-[#555]">{phaseLabel}</span>
      </div>

      {diagram.exampleInput && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#111] bg-[#FFFDF5] px-3 py-2 font-mono text-xs">
          <span className="rounded-md border-2 border-[#111] bg-[#FFE866] px-1.5 py-0.5 text-[10px] font-extrabold uppercase">
            {ui.cmFollowThis}
          </span>
          <span className="font-bold text-[#111]">{diagram.exampleInput}</span>
        </div>
      )}

      {/* Map */}
      <div className={`${stageClass} ${breakOrder ? 'order-3' : ''}`} role="group" aria-label={diagram.caption || ui.cmTitle}>
        {ring && (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
            >
              <ellipse cx="50" cy="50" rx="30" ry="36" fill="none" stroke="#111" strokeWidth=".5" strokeDasharray="1.6 1.4" />
            </svg>
            <p className="pointer-events-none absolute left-1/2 top-1/2 hidden max-w-[34%] -translate-x-1/2 -translate-y-1/2 text-center font-mono text-[11px] font-bold text-[#555] sm:block">
              {diagram.caption}
            </p>
          </>
        )}

        {nodes.map((n, i) => {
          const isOn = mode === 'trace' && i === safeIdx;
          const isTarget = picked !== null && i === target;
          const isWrong = picked !== null && i === picked && i !== target;
          const angle = -Math.PI / 2 + (i * 2 * Math.PI) / nodes.length;
          const ringStyle = ring
            ? ({
                '--x': `${50 + Math.cos(angle) * 30}%`,
                '--y': `${50 + Math.sin(angle) * 36}%`,
              } as CSSProperties)
            : undefined;

          return (
            <Fragment key={n.id}>
              <button
                type="button"
                onClick={() => pick(i)}
                style={ringStyle}
                className={`relative flex min-h-[44px] w-full flex-col gap-0.5 rounded-xl border-2 border-[#111] px-3 py-2 text-left transition-colors cursor-pointer md:min-w-0 ${
                  ring ? 'sm:absolute sm:left-[var(--x)] sm:top-[var(--y)] sm:w-[32%] sm:-translate-x-1/2 sm:-translate-y-1/2' : ''
                } ${diagram.layout === 'flow' ? 'md:flex-1' : ''} ${
                  isTarget
                    ? 'bg-[#A7F3D0]'
                    : isWrong
                      ? 'bg-[#FFE1D9] motion-safe:animate-[wiggle_.3s]'
                      : isOn
                        ? 'bg-[#FFE866] shadow-[3px_3px_0_#111]'
                        : seen(i) && mode === 'trace'
                          ? 'bg-[#ECFDF5]'
                          : mode === 'break'
                            ? 'border-dashed bg-white hover:bg-[#FFE1D9]'
                            : 'bg-white hover:bg-[#FFE866]/40'
                }`}
              >
                <span
                  className={`absolute -left-2.5 -top-2.5 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-[#111] font-mono text-[11px] font-extrabold ${
                    isOn ? 'bg-[#111] text-[#FFE866]' : seen(i) && mode === 'trace' ? 'bg-[#A7F3D0]' : 'bg-white'
                  }`}
                >
                  {i + 1}
                </span>
                <span className="font-display text-sm font-extrabold leading-snug">{n.label}</span>
                {seen(i) && n.sampleState && (
                  <span className="break-words font-mono text-[11px] font-bold text-[#047857]">{n.sampleState}</span>
                )}
                {isOn && rider && (
                  <motion.span
                    layoutId={riderId}
                    className="absolute -right-2 -top-3 max-w-[60%] truncate rounded-full border-2 border-[#111] bg-[#FF6B4A] px-2 font-mono text-[11px] font-extrabold shadow-[2px_2px_0_#111]"
                  >
                    {rider}
                  </motion.span>
                )}
              </button>

              {i < nodes.length - 1 && diagram.layout !== 'compare' && (
                <span
                  aria-hidden="true"
                  className={`flex items-center justify-center gap-1 font-mono text-[11px] font-extrabold text-[#555] md:flex-col md:gap-0 ${
                    ring ? 'sm:hidden' : ''
                  }`}
                >
                  <span className="md:hidden">↓</span>
                  <span className="hidden md:inline">→</span>
                  {edgeLabel(i) && (
                    <span className="text-[9px] font-bold md:max-w-[56px] md:text-center">{edgeLabel(i)}</span>
                  )}
                </span>
              )}
            </Fragment>
          );
        })}

        {diagram.layout === 'cycle' && nodes.length >= 2 && (
          <span aria-hidden="true" className={`text-center font-mono text-[11px] font-extrabold text-[#6D28D9] ${ring ? 'sm:hidden' : ''}`}>
            ↩ {nodes[0].label}
          </span>
        )}
      </div>

      {/* Panel */}
      <div
        aria-live="polite"
        className={`space-y-3 rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-3.5 shadow-[3px_3px_0_#111] sm:p-4 ${breakOrder ? 'order-2' : ''}`}
      >
        {mode === 'trace' && (
          <>
            <div className="font-mono text-[11px] font-extrabold uppercase text-[#6D28D9]">
              {ui.cmStep(safeIdx + 1, node.label)}
            </div>
            {hasState && (
              <p className="text-sm leading-relaxed text-[#333]">{node.detail}</p>
            )}
            <p className="font-display text-base font-extrabold">
              🤔 {rider ? ui.cmWhatHappensTo(rider) : ui.cmWhatHappensHere}
            </p>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              disabled={revealed}
              className={`min-h-[44px] w-full rounded-xl border-2 border-[#111] bg-white p-3 text-left font-mono text-[13px] font-extrabold ${
                revealed ? 'text-[#047857]' : 'border-dashed cursor-pointer hover:bg-[#FFE866]/40'
              }`}
            >
              {revealed ? `→ ${node.sampleState || node.detail}` : ui.cmThinkFirst}
            </button>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={goBack}
                disabled={safeIdx === 0}
                className="min-h-[44px] rounded-xl border-[2.5px] border-[#111] bg-white px-4 font-display text-sm font-extrabold shadow-[3px_3px_0_#111] cursor-pointer disabled:opacity-40 disabled:cursor-default"
              >
                ← {ui.cmBack}
              </button>
              <button
                type="button"
                onClick={goNext}
                className={`min-h-[44px] rounded-xl border-[2.5px] border-[#111] px-4 font-display text-sm font-extrabold shadow-[3px_3px_0_#111] cursor-pointer ${
                  safeIdx === nodes.length - 1 && rounds.length > 0 ? 'bg-[#FF6B4A]' : 'bg-[#111] text-white'
                }`}
              >
                {safeIdx === nodes.length - 1 && rounds.length > 0 ? `⚡ ${ui.cmBreakIt} →` : `${ui.cmNext} →`}
              </button>
            </div>
          </>
        )}

        {mode === 'break' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-lg border-2 border-[#111] bg-[#FF6B4A] px-2 py-0.5 font-mono text-[11px] font-extrabold uppercase">
                ⚡ {ui.cmBreakIt}
              </span>
              <span className="flex gap-1" aria-hidden="true">
                {rounds.map((_, r) => (
                  <i
                    key={r}
                    className={`h-3.5 w-3.5 rounded border-2 border-[#111] ${
                      results[r] === true ? 'bg-[#A7F3D0]' : results[r] === false ? 'bg-[#FF6B4A]' : 'bg-white'
                    }`}
                  />
                ))}
              </span>
            </div>
            <p className="rounded-xl border-2 border-[#111] bg-[#FFE1D9] px-3 py-2.5 text-sm font-bold">
              “{nodes[rounds[round]]?.whatIfBroken}”
            </p>
            <p className="font-display text-base font-extrabold">
              {ui.cmWhichMissing} <span className="font-sans text-sm font-medium text-[#555]">{ui.cmTapInMap}</span>
            </p>
          </>
        )}

        {mode === 'done' && (
          <>
            <div className="font-display text-xl font-extrabold">
              {rounds.length === 0 || score === rounds.length ? ui.cmLockedIn : ui.cmNiceTry}
              {rounds.length > 0 && ` · ${score}/${rounds.length}`}
            </div>
            <p className="text-sm text-[#333]">{ui.cmRecap}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={restart}
                className="min-h-[44px] rounded-xl border-[2.5px] border-[#111] bg-[#FFE866] px-4 font-display text-sm font-extrabold shadow-[3px_3px_0_#111] cursor-pointer"
              >
                ↺ {ui.cmTraceAgain}
              </button>
              {onAskTutor && (
                <button
                  type="button"
                  onClick={() => onAskTutor(ui.cmAskWhyPrefill(topicTitle || ui.cmTitle, askStep))}
                  className="min-h-[44px] rounded-xl border-[2.5px] border-[#111] bg-[#DDD6FE] px-4 font-display text-sm font-extrabold shadow-[3px_3px_0_#111] cursor-pointer"
                >
                  {ui.cmAskWhy}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {diagram.caption && !ring && <p className="order-last font-mono text-[11px] text-[#555]">{diagram.caption}</p>}
    </div>
  );
}
