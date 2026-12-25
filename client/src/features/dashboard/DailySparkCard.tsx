import { Clock, Play, Shuffle, Sparkles } from 'lucide-react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { getUi } from '../../config/i18n';
import type { DailySpark, SupportedLang } from '../../types';

interface DailySparkCardProps {
  spark: DailySpark;
  canonicalTitle: string;
  language: SupportedLang;
  shuffling: boolean;
  onStart: (topicTitle: string) => void;
  onShuffle: () => void;
}

/**
 * Hero Daily Spark card on the Home Hub with instant start & AI shuffle.
 */
export function DailySparkCard({
  spark,
  canonicalTitle,
  language,
  shuffling,
  onStart,
  onShuffle,
}: DailySparkCardProps) {
  const ui = getUi(language);

  return (
    <ArcadeCard tone="yellow" className="relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <ArcadeBadge tone="ink">
          <Sparkles className="h-3.5 w-3.5" />
          {ui.todaysDailySpark}
        </ArcadeBadge>
        <ArcadeBadge tone="white">
          <Clock className="h-3.5 w-3.5" />
          {ui.briefShort}
        </ArcadeBadge>
      </div>

      <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold leading-tight">
        {spark.title}
      </h1>

      <p className="mt-2.5 text-sm sm:text-base text-[#222] max-w-2xl leading-relaxed">
        {spark.teaser}
      </p>

      {spark.tags?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {spark.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-lg border-2 border-[#111] bg-white/85 px-2 py-0.5 font-mono text-[11px] font-bold"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
        <ArcadeButton
          variant="coral"
          onClick={() => onStart(canonicalTitle)}
          className="sm:flex-1 py-3 text-base"
        >
          <Play className="h-4 w-4 fill-current" />
          {ui.start60sBrief}
        </ArcadeButton>
        <ArcadeButton
          variant="white"
          onClick={onShuffle}
          disabled={shuffling}
          className="sm:w-auto"
        >
          <Shuffle className={`h-4 w-4 ${shuffling ? 'animate-spin' : ''}`} />
          {shuffling ? ui.sparking : ui.shuffleTopic}
        </ArcadeButton>
      </div>
    </ArcadeCard>
  );
}
