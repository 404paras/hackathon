import { CheckCircle2, Clock, Flame, Play, Shuffle, Sparkles } from 'lucide-react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { getUi } from '../../config/i18n';
import type { DailySpark, SupportedLang } from '../../types';

interface DailySparkCardProps {
  spark: DailySpark;
  canonicalTitle: string;
  streakCount: number;
  language: SupportedLang;
  shuffling: boolean;
  onStart: (topicTitle: string) => void;
  onShuffle: () => void;
}

/**
 * Daily Spark hero strip tied strictly to the Daily Streak ritual:
 * Completing today's Daily Spark is what secures and grows the learner's Daily Streak!
 */
export function DailySparkCard({
  spark,
  canonicalTitle,
  streakCount,
  language,
  shuffling,
  onStart,
  onShuffle,
}: DailySparkCardProps) {
  const ui = getUi(language);
  const doneToday = Boolean(spark.completedToday);

  return (
    <ArcadeCard tone={doneToday ? 'mint' : 'yellow'} className="relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <ArcadeBadge tone="ink">
            <Sparkles className="h-3.5 w-3.5 text-[#FFE866]" />
            {ui.todaysDailySpark}
          </ArcadeBadge>

          {doneToday ? (
            <ArcadeBadge tone="white">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" />
              Today&apos;s Streak Secured · {streakCount}d
            </ArcadeBadge>
          ) : (
            <ArcadeBadge tone="coral">
              <Flame className="h-3.5 w-3.5 fill-current" />
              Complete Today&apos;s Spark → +1 Day Streak
            </ArcadeBadge>
          )}
        </div>

        <ArcadeBadge tone="white">
          <Clock className="h-3.5 w-3.5" />
          {ui.briefShort}
        </ArcadeBadge>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold leading-tight">
            {spark.title}
          </h2>
          <p className="mt-1.5 text-sm text-[#222] max-w-2xl leading-relaxed">
            {spark.teaser}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 shrink-0">
          <ArcadeButton
            variant={doneToday ? 'ink' : 'coral'}
            onClick={() => onStart(canonicalTitle)}
            className="py-2.5 px-5 text-sm sm:text-base"
          >
            <Play className="h-4 w-4 fill-current" />
            {doneToday ? 'Revisit Spark' : ui.start60sBrief}
          </ArcadeButton>

          {!doneToday && (
            <ArcadeButton
              variant="white"
              onClick={onShuffle}
              disabled={shuffling}
              className="py-2.5"
              title="Swap today's Daily Spark before completing it"
            >
              <Shuffle className={`h-4 w-4 ${shuffling ? 'animate-spin' : ''}`} />
              {shuffling ? ui.sparking : ui.shuffleTopic}
            </ArcadeButton>
          )}
        </div>
      </div>
    </ArcadeCard>
  );
}
