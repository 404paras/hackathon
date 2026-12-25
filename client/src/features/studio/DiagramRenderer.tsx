import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Pause,
  Play,
  RotateCw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { getUi } from '../../config/i18n';
import type { ConceptDiagram, DiagramNode, SupportedLang } from '../../types';

const ACCENT_DOT: Record<DiagramNode['role'], string> = {
  start: 'bg-[#FFE866]',
  process: 'bg-white',
  highlight: 'bg-[#DDD6FE]',
  outcome: 'bg-[#A7F3D0]',
};

interface DiagramRendererProps {
  topicTitle?: string;
  diagram: ConceptDiagram;
  language: SupportedLang;
  onAskTutor?: (prefill: string) => void;
}

/**
 * Live Mental-Model Simulator replacing the old flat button row.
 * Features:
 * - Concrete running example (`exampleInput`) + per-stage data trace (`sampleState`)
 * - Step-by-step Play / Pause / Prev / Next walkthrough with Framer Motion transitions
 * - Interactive "What breaks if you remove this step?" failure-mode toggle (`whatIfBroken`)
 * - Clean flow / cycle / compare layouts with zero raw schema jargon or awkward wrapping
 * - Inline "Wait, why?" Tutor trigger for any active stage
 */
export function DiagramRenderer({
  topicTitle,
  diagram,
  language,
  onAskTutor,
}: DiagramRendererProps) {
  const ui = getUi(language);
  const nodes = diagram.nodes ?? [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showBroken, setShowBroken] = useState(false);

  // Reset simulator state cleanly when switching topics or diagrams
  useEffect(() => {
    setActiveIdx(0);
    setPlaying(false);
    setShowBroken(false);
  }, [diagram.caption, nodes.length]);

  // Auto-advance walkthrough while playing
  useEffect(() => {
    if (!playing || nodes.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % nodes.length);
      setShowBroken(false);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [playing, nodes.length]);

  const safeIdx = Math.min(activeIdx, Math.max(0, nodes.length - 1));
  const activeNode = nodes[safeIdx];

  if (!activeNode) return null;

  const getEdgeLabel = (fromId: string, toId: string) =>
    diagram.edges.find((e) => e.from === fromId && e.to === toId)?.label;

  const selectStep = (idx: number) => {
    setPlaying(false);
    setShowBroken(false);
    setActiveIdx(idx);
  };

  return (
    <div className="rounded-2xl border-[2.5px] border-[#111] bg-white p-4 sm:p-5 shadow-[4px_4px_0_#111] space-y-4">
      {/* Header + Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <ArcadeBadge tone="ink">
            <Sparkles className="h-3 w-3 text-[#FFE866]" />
            {ui.interactiveDiagram}
          </ArcadeBadge>
          <span className="font-mono text-[11px] font-bold text-[#555]">
            Step {safeIdx + 1}/{nodes.length}
          </span>
        </div>

        {/* Prev / Play / Next Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => selectStep((safeIdx - 1 + nodes.length) % nodes.length)}
            aria-label="Previous step"
            className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#111] bg-[#FFFDF5] cursor-pointer hover:bg-[#FFE866]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowBroken(false);
              setPlaying((p) => !p);
            }}
            className={`inline-flex h-8 items-center gap-1 rounded-lg border-2 border-[#111] px-2.5 font-mono text-[11px] font-extrabold cursor-pointer transition ${
              playing ? 'bg-[#FF6B4A] text-[#111]' : 'bg-[#FFE866] hover:bg-[#FFE866]/80'
            }`}
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {playing ? 'Pause' : 'Simulate'}
          </button>

          <button
            type="button"
            onClick={() => selectStep((safeIdx + 1) % nodes.length)}
            aria-label="Next step"
            className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#111] bg-[#FFFDF5] cursor-pointer hover:bg-[#FFE866]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Concrete Running Example Strip */}
      {diagram.exampleInput && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#111] bg-[#FFFDF5] px-3 py-2 font-mono text-xs">
          <span className="rounded-md border border-[#111] bg-[#FFE866] px-1.5 py-0.5 text-[10px] font-extrabold uppercase">
            Live Example
          </span>
          <span className="font-bold text-[#111]">{diagram.exampleInput}</span>
        </div>
      )}

      {/* Visual Stage Rail (Compare vs Flow/Cycle — never awkward orphan rows!) */}
      {diagram.layout === 'compare' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {nodes.map((node, idx) => {
            const isActive = idx === safeIdx;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => selectStep(idx)}
                className={`rounded-xl border-2 border-[#111] p-3 text-left cursor-pointer transition ${
                  isActive
                    ? 'bg-[#FFE866] shadow-[3px_3px_0_#111] -translate-y-0.5'
                    : 'bg-[#FFFDF5] hover:bg-[#FFE866]/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[10px] font-extrabold uppercase text-[#555]">
                    Option 0{idx + 1}
                  </span>
                  <span
                    className={`h-2.5 w-2.5 rounded-full border border-[#111] ${
                      isActive ? 'bg-[#FF6B4A]' : ACCENT_DOT[node.role]
                    }`}
                  />
                </div>
                <div className="font-display text-sm font-extrabold">{node.label}</div>
                {node.sampleState && (
                  <div className="mt-1 truncate font-mono text-[10px] text-[#444]">
                    {node.sampleState}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Clean Horizontal Stepper on md+, Vertical Timeline on Mobile */}
          <div className="grid grid-cols-1 md:grid-flow-col md:auto-cols-fr gap-2">
            {nodes.map((node, idx) => {
              const isActive = idx === safeIdx;
              const isVisited = idx < safeIdx;
              const nextNode = nodes[idx + 1];
              const edgeLabel = nextNode ? getEdgeLabel(node.id, nextNode.id) : undefined;

              return (
                <div key={node.id} className="relative flex flex-col">
                  <button
                    type="button"
                    onClick={() => selectStep(idx)}
                    className={`flex-1 rounded-xl border-2 p-3 text-left cursor-pointer transition ${
                      isActive
                        ? 'border-[#111] bg-[#FFE866] shadow-[3px_3px_0_#111] -translate-y-0.5'
                        : isVisited
                          ? 'border-[#111] bg-[#A7F3D0]/55 hover:bg-[#A7F3D0]'
                          : 'border-[#111]/70 bg-[#FFFDF5] hover:bg-[#FFE866]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1.5">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border border-[#111] font-mono text-[10px] font-extrabold ${
                          isActive
                            ? 'bg-[#111] text-[#FFE866]'
                            : isVisited
                              ? 'bg-[#047857] text-white border-[#047857]'
                              : 'bg-white text-[#111]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      {edgeLabel && (
                        <span className="font-mono text-[9px] font-bold text-[#555] truncate">
                          → {edgeLabel}
                        </span>
                      )}
                    </div>
                    <div className="font-display text-xs sm:text-sm font-extrabold leading-snug">
                      {node.label}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Explicit Cycle Loop Return Banner */}
          {diagram.layout === 'cycle' && nodes.length > 2 && (
            <div className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#6D28D9] bg-[#DDD6FE]/35 py-1.5 px-3 font-mono text-[11px] font-bold text-[#5B21B6]">
              <RotateCw className="h-3.5 w-3.5 shrink-0" />
              <span>
                Continuous cycle: {nodes[nodes.length - 1]?.label} ↩ {nodes[0]?.label}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Active Stage Spotlight Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeNode.id}-${showBroken ? 'broken' : 'normal'}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className={`rounded-xl border-2 border-[#111] p-4 shadow-[3px_3px_0_#111] space-y-3 ${
            showBroken ? 'bg-[#FFE1D9]' : 'bg-[#FFFDF5]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-[#111] bg-[#111] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#FFE866]">
                0{safeIdx + 1}
              </span>
              <h4 className="font-display text-base sm:text-lg font-extrabold">
                {showBroken ? `Without "${activeNode.label}":` : activeNode.label}
              </h4>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {activeNode.whatIfBroken && (
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setShowBroken((b) => !b);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#111] px-2.5 py-1 font-mono text-[10px] font-extrabold cursor-pointer transition ${
                    showBroken
                      ? 'bg-[#111] text-[#FFE866]'
                      : 'bg-white hover:bg-[#FFE1D9]'
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  {showBroken ? 'Show Normal Flow' : 'Break This Step'}
                </button>
              )}

              {onAskTutor && (
                <button
                  type="button"
                  onClick={() =>
                    onAskTutor(
                      `In ${topicTitle || 'this concept'}, why do we need "${activeNode.label}"?`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border-2 border-[#111] bg-[#DDD6FE] px-2.5 py-1 font-mono text-[10px] font-extrabold cursor-pointer hover:bg-[#FFE866]"
                >
                  <HelpCircle className="h-3 w-3" />
                  {ui.waitWhy}
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-[#111] leading-relaxed">
            {showBroken && activeNode.whatIfBroken ? activeNode.whatIfBroken : activeNode.detail}
          </p>

          {/* Live Data Snapshot Pill */}
          {!showBroken && activeNode.sampleState && (
            <div className="flex items-start gap-2 rounded-lg border border-[#111] bg-white px-3 py-2 font-mono text-xs">
              <span className="shrink-0 font-extrabold text-[#047857]">DATA →</span>
              <span className="font-bold text-[#111] break-words">{activeNode.sampleState}</span>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {diagram.caption && <p className="font-mono text-[11px] text-[#555]">{diagram.caption}</p>}
    </div>
  );
}
