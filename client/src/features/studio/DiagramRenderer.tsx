import { ArrowDown, ArrowRight, RotateCw, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { getUi } from '../../config/i18n';
import type { ConceptDiagram, DiagramNode, SupportedLang } from '../../types';

const ROLE_STYLES: Record<DiagramNode['role'], string> = {
  start: 'bg-[#FFE866]',
  process: 'bg-white',
  highlight: 'bg-[#DDD6FE]',
  outcome: 'bg-[#A7F3D0]',
};

interface DiagramRendererProps {
  diagram: ConceptDiagram;
  language: SupportedLang;
}

/**
 * Interactive Neo-Brutalist Concept Diagram renderer.
 * Displays vertical tappable nodes on mobile phones and horizontal / cycle grids on tablet & desktop.
 * Tapping any node reveals its focused explanation detail below.
 */
export function DiagramRenderer({ diagram, language }: DiagramRendererProps) {
  const ui = getUi(language);
  const [selectedId, setSelectedId] = useState<string>(diagram.nodes[0]?.id ?? '');
  const selectedNode = diagram.nodes.find((n) => n.id === selectedId) ?? diagram.nodes[0];

  const getEdgeLabel = (fromId: string, toId: string) =>
    diagram.edges.find((e) => e.from === fromId && e.to === toId)?.label;

  return (
    <div className="rounded-2xl border-[2.5px] border-[#111] bg-[#FFFDF5] p-4 sm:p-5 shadow-[4px_4px_0_#111]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <ArcadeBadge tone="ink">
          <Sparkles className="h-3 w-3" />
          {ui.interactiveDiagram}
        </ArcadeBadge>
        <span className="font-mono text-[11px] font-bold text-[#555]">{ui.tapNodeInspect}</span>
      </div>

      {/* Responsive Nodes Trail */}
      <div
        className={`flex flex-col md:flex-row md:flex-wrap md:items-stretch gap-2.5 ${
          diagram.layout === 'compare' ? 'md:grid md:grid-cols-2 lg:grid-cols-4' : ''
        }`}
      >
        {diagram.nodes.map((node, index) => {
          const nextNode = diagram.nodes[index + 1];
          const edgeLabel = nextNode ? getEdgeLabel(node.id, nextNode.id) : undefined;
          const isSelected = selectedNode?.id === node.id;

          return (
            <div
              key={node.id}
              className={`flex flex-col md:flex-row md:items-center gap-2 ${
                diagram.layout === 'compare' ? 'md:flex-col' : 'md:flex-1 md:min-w-[140px]'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedId(node.id)}
                className={`w-full flex-1 rounded-xl border-[2.5px] border-[#111] p-3 text-left cursor-pointer transition ${
                  ROLE_STYLES[node.role]
                } ${
                  isSelected
                    ? 'ring-2 ring-[#FF6B4A] ring-offset-2 shadow-[4px_4px_0_#111] -translate-y-0.5'
                    : 'shadow-[2px_2px_0_#111] hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className="font-mono text-[10px] font-extrabold uppercase text-[#444]">
                    0{index + 1} · {node.role}
                  </span>
                  {isSelected && (
                    <span className="h-2.5 w-2.5 rounded-full border border-[#111] bg-[#FF6B4A]" />
                  )}
                </div>
                <div className="font-display text-sm sm:text-[15px] font-extrabold leading-snug">
                  {node.label}
                </div>
              </button>

              {/* Connector Arrow between sequential nodes */}
              {nextNode && diagram.layout !== 'compare' && (
                <div className="flex md:flex-col items-center justify-center gap-1 py-0.5 md:px-0.5 shrink-0">
                  <ArrowDown className="h-4 w-4 md:hidden text-[#111]" />
                  <ArrowRight className="hidden md:block h-4 w-4 text-[#111]" />
                  {edgeLabel && (
                    <span className="rounded border border-[#111] bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold">
                      {edgeLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Cycle Loop Indicator */}
      {diagram.layout === 'cycle' && diagram.nodes.length > 2 && (
        <div className="mt-2.5 flex items-center justify-center gap-1.5 font-mono text-[11px] font-bold text-[#6D28D9]">
          <RotateCw className="h-3.5 w-3.5" />
          Loops back from {diagram.nodes[diagram.nodes.length - 1]?.label} → {diagram.nodes[0]?.label}
        </div>
      )}

      {/* Selected Node Inspector */}
      {selectedNode && (
        <div className="mt-4 rounded-xl border-2 border-[#111] bg-white p-3.5 shadow-[2px_2px_0_#111]">
          <div className="flex items-center gap-2 mb-1">
            <span className="rounded-md border border-[#111] bg-[#FFE866] px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase">
              {ui.inspecting}: {selectedNode.label}
            </span>
          </div>
          <p className="text-sm text-[#222] leading-relaxed">{selectedNode.detail}</p>
        </div>
      )}

      <p className="mt-3 font-mono text-xs text-[#555]">{diagram.caption}</p>
    </div>
  );
}
