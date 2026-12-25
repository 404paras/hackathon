import { Sparkles } from 'lucide-react';
import { ArcadeBadge } from '../../../components/ui/ArcadeBadge';
import type { ZinePage } from '../../../types';

interface ZinePageViewProps {
  topicTitle: string;
  zine: ZinePage;
}

const PANEL_ACCENTS = [
  'bg-[#FFE866]',
  'bg-[#A7F3D0]',
  'bg-[#DDD6FE]',
  'bg-[#FFE1D9]',
] as const;

/**
 * 4-panel Neo-Brutalist comic-strip Study Zine recap page.
 * Styled with `.zine-halftone`, `.zine-panel`, and `.comic-bubble` textures.
 */
export function ZinePageView({ topicTitle, zine }: ZinePageViewProps) {
  return (
    <div className="rounded-2xl border-[3px] border-[#111] bg-[#FFFDF5] p-3.5 sm:p-5 shadow-[5px_5px_0_#111] space-y-4">
      {/* Masthead */}
      <div className="zine-halftone rounded-xl border-2 border-[#111] bg-[#FFE866] px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <ArcadeBadge tone="ink">
            <Sparkles className="h-3 w-3" />
            BrainArcade Study Zine
          </ArcadeBadge>
          <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#111]">
            ISSUE · {topicTitle}
          </span>
        </div>
        <h3 className="font-display text-xl sm:text-2xl font-extrabold leading-tight">
          {zine.zineTitle}
        </h3>
        <p className="mt-1 text-xs sm:text-sm font-medium text-[#222]">{zine.stripSummary}</p>
      </div>

      {/* 4 Comic Panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {zine.panels.slice(0, 4).map((panel, idx) => {
          const accent = PANEL_ACCENTS[idx % PANEL_ACCENTS.length];
          return (
            <article key={panel.panelNumber ?? idx} className="zine-panel flex flex-col">
              {/* Panel Top Strip */}
              <div
                className={`zine-halftone flex items-center justify-between gap-2 border-b-2 border-[#111] px-3 py-2 ${accent}`}
              >
                <span className="font-mono text-[10px] font-extrabold uppercase">
                  Panel 0{panel.panelNumber ?? idx + 1}
                </span>
                <span className="font-display text-xs sm:text-sm font-extrabold truncate">
                  {panel.panelTitle}
                </span>
              </div>

              {/* Panel Body */}
              <div className="flex flex-1 flex-col justify-between gap-3 p-3">
                {/* Visual Direction Box */}
                <div className="rounded-lg border-2 border-dashed border-[#111]/45 bg-[#FFFDF5] px-2.5 py-2 text-[11px] sm:text-xs italic text-[#444] leading-snug">
                  🎬 {panel.visualDirection}
                </div>

                {/* Comic Speech Bubble */}
                <div className="comic-bubble text-xs sm:text-sm font-bold text-[#111] leading-snug">
                  “{panel.speechBubble}”
                </div>

                {/* Takeaway Caption Strip */}
                <div className="mt-1 rounded-lg border-2 border-[#111] bg-[#111] px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#FFE866]">
                  ★ {panel.takeawayLine}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
