import {
  BookOpen,
  CheckSquare,
  Flame,
  HelpCircle,
  Lightbulb,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { LEARNING_STYLES } from '../../config/constants';
import { getUi } from '../../config/i18n';
import type { LearningStyle, SupportedLang, TopicBrief } from '../../types';
import { AudioSparkPlayer } from './AudioSparkPlayer';
import { DiagramRenderer } from './DiagramRenderer';

interface VisualBriefViewProps {
  topicTitle: string;
  brief: TopicBrief;
  canonicalRelatedTopics: string[];
  style: LearningStyle;
  languageCode: SupportedLang;
  translating: boolean;
  onChangeStyle: (next: LearningStyle) => void;
  onOpenDeepDive: () => void;
  onOpenArcade?: () => void;
  onOpenQuiz: () => void;
  onOpenTutor: (prefill?: string) => void;
  onSelectRelated: (topicTitle: string) => void;
}

/**
 * Calm, editorial 60-Second Visual Brief:
 * Clean white/cream hierarchy with purposeful accent badges so the Analogy
 * and Live Mental-Model Simulator breathe without rainbow-card fatigue.
 */
export function VisualBriefView({
  topicTitle,
  brief,
  canonicalRelatedTopics,
  style,
  languageCode,
  translating,
  onChangeStyle,
  onOpenDeepDive,
  onOpenArcade,
  onOpenQuiz,
  onOpenTutor,
  onSelectRelated,
}: VisualBriefViewProps) {
  const ui = getUi(languageCode);

  return (
    <div className="space-y-5 pb-24 sm:pb-4">
      {/* Header + Learning Style Toggle */}
      <ArcadeCard tone="white" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <ArcadeBadge tone="yellow">{ui.visualBriefBadge}</ArcadeBadge>
            {translating && (
              <ArcadeBadge tone="lavender">
                <Loader2 className="h-3 w-3 animate-spin" />
                {ui.translating}
              </ArcadeBadge>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-1">
            {LEARNING_STYLES.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => onChangeStyle(item.value)}
                className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer transition ${
                  style === item.value
                    ? 'border border-[#111] bg-[#FFE866] shadow-[1px_1px_0_#111]'
                    : 'hover:bg-[#FFE866]/40'
                }`}
              >
                {item.emoji} {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
            {topicTitle}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#444]">{brief.subtitle}</p>
        </div>

        {/* Integrated Audio Spark Player (preloads automatically once brief settles) */}
        <AudioSparkPlayer
          script={brief.audioScript}
          languageCode={languageCode}
          translating={translating}
          preload
        />
      </ArcadeCard>

      {/* Core Visual Analogy (warm cream highlight) */}
      <ArcadeCard tone="yellow">
        <div className="flex items-center justify-between gap-2 mb-2">
          <ArcadeBadge tone="ink">
            <Lightbulb className="h-3.5 w-3.5 text-[#FFE866]" />
            {ui.coreAnalogy}
          </ArcadeBadge>
          <button
            type="button"
            onClick={() => onOpenTutor(`${brief.analogyTitle} — ${topicTitle}?`)}
            className="inline-flex items-center gap-1 rounded-lg border-2 border-[#111] bg-white px-2.5 py-1 font-mono text-[11px] font-bold cursor-pointer hover:bg-[#DDD6FE]"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {ui.waitWhy}
          </button>
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold">{brief.analogyTitle}</h2>
        <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#222]">{brief.analogy}</p>
      </ArcadeCard>

      {/* Live Mental-Model Simulator (Upgraded Concept Diagram) */}
      <DiagramRenderer
        topicTitle={topicTitle}
        diagram={brief.diagram}
        language={languageCode}
        onAskTutor={onOpenTutor}
      />

      {/* Real-World Hook (clean white card with mint accent badge) */}
      <ArcadeCard tone="white">
        <div className="flex items-center gap-2 mb-2">
          <ArcadeBadge tone="mint">
            <Flame className="h-3.5 w-3.5 text-[#FF6B4A]" />
            {ui.realWorldTitle}
          </ArcadeBadge>
        </div>
        <p className="text-sm sm:text-base leading-relaxed text-[#222]">{brief.realWorldHook}</p>

        {/* Compact Related Topics Footer inside same card to reduce vertical bloat */}
        {brief.relatedTopics?.length > 0 && (
          <div className="mt-4 pt-3.5 border-t-2 border-dashed border-[#111]/20 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-[#555]">
              <Sparkles className="h-3 w-3 text-[#FF6B4A]" />
              {ui.connectedTopics}:
            </span>
            {brief.relatedTopics.map((rel, idx) => (
              <button
                key={`${canonicalRelatedTopics[idx] || rel}-${idx}`}
                type="button"
                onClick={() => onSelectRelated(canonicalRelatedTopics[idx] || rel)}
                className="rounded-lg border border-[#111] bg-[#FFFDF5] px-2.5 py-1 text-xs font-bold cursor-pointer hover:bg-[#FFE866] transition"
              >
                {rel} →
              </button>
            ))}
          </div>
        )}
      </ArcadeCard>

      {/* Decision Point: Desktop inline card + Mobile Sticky Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t-[2.5px] border-[#111] bg-[#FFFDF5]/95 p-3 backdrop-blur-sm sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <div className="mx-auto max-w-4xl sm:arcade-card sm:bg-white sm:p-5">
          <div className="hidden sm:flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-display text-lg font-extrabold">{ui.readyNextMove}</h3>
              <p className="text-xs text-[#555]">{ui.readyNextMoveDesc}</p>
            </div>
            <ArcadeBadge tone="coral">{ui.decisionPoint}</ArcadeBadge>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <ArcadeButton variant="yellow" fullWidth onClick={onOpenDeepDive}>
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>{ui.studyInFull}</span>
            </ArcadeButton>
            <ArcadeButton variant="coral" fullWidth onClick={onOpenQuiz}>
              <CheckSquare className="h-4 w-4 shrink-0" />
              <span>{ui.masteryQuiz}</span>
            </ArcadeButton>
          </div>
          {onOpenArcade && (
            <div className="mt-2 text-center">
              <button
                type="button"
                onClick={onOpenArcade}
                className="font-mono text-xs font-extrabold text-[#6D28D9] underline decoration-2 underline-offset-4 cursor-pointer hover:text-[#FF6B4A]"
              >
                🕹️ {ui.playQuickGame}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
