import { Award, Mic } from 'lucide-react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { getUi } from '../../config/i18n';
import type { SupportedLang, UserProgress } from '../../types';

interface StampBookProps {
  progress: UserProgress[];
  canonicalProgress: UserProgress[];
  language: SupportedLang;
  onSelectTopic: (topicTitle: string) => void;
}

/**
 * Tactile rubber-stamp trophy shelf displaying all mastered topics.
 */
export function StampBook({
  progress,
  canonicalProgress,
  language,
  onSelectTopic,
}: StampBookProps) {
  const ui = getUi(language);
  const canonicalMap = new Map(canonicalProgress.map((p) => [p.id, p.topicTitle]));
  const mastered = progress.filter((p) => p.status === 'mastered');

  return (
    <ArcadeCard tone="white">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <ArcadeBadge tone="lavender">{ui.stampBook}</ArcadeBadge>
          <h2 className="mt-1.5 font-display text-xl font-extrabold">{ui.masteredTopics}</h2>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111] bg-[#FFE866] font-mono text-sm font-extrabold shadow-[2px_2px_0_#111]">
          {mastered.length}
        </div>
      </div>

      {mastered.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-[#111]/40 bg-[#FFFDF5] p-6 text-center">
          <Award className="mx-auto h-8 w-8 text-[#FF6B4A] mb-2" />
          <p className="font-display font-bold text-sm">{ui.firstStampAway}</p>
          <p className="text-xs text-[#555] mt-1">{ui.firstStampHint}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
          {mastered.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelectTopic(canonicalMap.get(item.id) || item.topicTitle)}
              className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-3 text-left cursor-pointer transition hover:bg-[#A7F3D0]/40 shadow-[2px_2px_0_#111]"
            >
              <div className="min-w-0">
                <div className="font-display text-sm font-extrabold truncate">
                  {item.topicTitle}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold text-[#444]">
                  <span>
                    MCQ {item.mcqScore ?? 0}/{item.mcqTotal}
                  </span>
                  {item.voiceScore !== null && (
                    <span className="inline-flex items-center gap-0.5 text-[#6D28D9]">
                      <Mic className="h-3 w-3" /> {item.voiceScore}/10
                    </span>
                  )}
                  <span className="text-[#047857]">+{item.xpEarned} XP</span>
                  {item.zineCollected && (
                    <span
                      title="Study Zine Collected"
                      className="inline-flex items-center rounded border border-[#111] bg-[#FFE866] px-1 text-[10px]"
                    >
                      🖼
                    </span>
                  )}
                </div>
              </div>
              <span className="shrink-0 -rotate-3 rounded-lg border-2 border-[#047857] bg-[#A7F3D0] px-2 py-1 font-mono text-[10px] font-extrabold text-[#047857]">
                {ui.stamped}
              </span>
            </button>
          ))}
        </div>
      )}
    </ArcadeCard>
  );
}
