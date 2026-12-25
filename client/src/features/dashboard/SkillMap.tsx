import { ArrowRight, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { GAMIFICATION_RULES } from '../../config/constants';
import { getUi } from '../../config/i18n';
import type { SkillMapNode, SupportedLang } from '../../types';

interface SkillMapProps {
  nodes: SkillMapNode[];
  canonicalTitles: string[];
  fieldOfStudy: string;
  language: SupportedLang;
  onSelectTopic: (topicTitle: string) => void;
}

/**
 * Interactive Skill Constellation showing mastered, active, and upcoming connected topics.
 * Adapts cleanly from stacked mobile cards to a horizontal flow on desktop.
 */
export function SkillMap({
  nodes,
  canonicalTitles,
  fieldOfStudy,
  language,
  onSelectTopic,
}: SkillMapProps) {
  const ui = getUi(language);

  return (
    <ArcadeCard tone="white">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <ArcadeBadge tone="mint">{ui.skillConstellation}</ArcadeBadge>
          <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold">
            {ui.yourLearningPath}
          </h2>
        </div>
        <span className="font-mono text-xs font-bold text-[#555]">{fieldOfStudy}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {nodes.map((node, idx) => {
          const isMastered = node.status === 'mastered';
          const isActive = node.status === 'active';

          const cardTone = isMastered
            ? 'bg-[#A7F3D0]'
            : isActive
              ? 'bg-[#FFE866]'
              : 'bg-[#FFFDF5] border-dashed';

          return (
            <button
              key={`${node.slug}-${idx}`}
              onClick={() => onSelectTopic(canonicalTitles[idx] || node.title)}
              className={`group relative flex flex-col justify-between rounded-xl border-[2.5px] border-[#111] p-3.5 text-left cursor-pointer transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#111] shadow-[3px_3px_0_#111] ${cardTone}`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[11px] font-bold uppercase">
                  0{idx + 1}
                </span>
                {isMastered ? (
                  <span className="inline-flex items-center gap-1 rounded-md border-2 border-[#111] bg-white px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#047857]">
                    <CheckCircle2 className="h-3 w-3" /> {ui.masteredBadge}
                  </span>
                ) : isActive ? (
                  <span className="inline-flex items-center gap-1 rounded-md border-2 border-[#111] bg-[#FF6B4A] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#111]">
                    <Sparkles className="h-3 w-3" /> {ui.todayBadge}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border-2 border-[#111] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#555]">
                    <Lock className="h-3 w-3" /> {ui.nextUpBadge}
                  </span>
                )}
              </div>

              <div className="font-display text-base font-extrabold leading-snug">
                {node.title}
              </div>

              <div className="mt-3 flex items-center justify-between font-mono text-[11px] font-bold text-[#333]">
                <span>
                  {isMastered
                    ? `+${node.xpEarned ?? GAMIFICATION_RULES.XP_PER_CORRECT_MCQ * 3 + GAMIFICATION_RULES.XP_MASTERY_BONUS} XP`
                    : isActive
                      ? ui.tapToSpark
                      : ui.unlockEarly}
                </span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          );
        })}
      </div>
    </ArcadeCard>
  );
}
