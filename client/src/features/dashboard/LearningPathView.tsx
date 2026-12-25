import {
  ArrowRight,
  Clock,
  Play,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import type { DashboardLearningPath } from '../../types';

interface CurrentLearningPathCardProps {
  path: DashboardLearningPath;
  onContinueLearning: (pathId: string) => void;
}

/**
 * Full-width, balanced Current Learning Path card for the Home Hub.
 * Left column shows track progress & completion criteria; right column highlights
 * the Up Next module with a single crisp "Continue Learning ->" CTA opening `/paths/:id`.
 */
export function CurrentLearningPathCard({
  path,
  onContinueLearning,
}: CurrentLearningPathCardProps) {
  const pct =
    path.totalCount > 0 ? Math.round((path.completedCount / path.totalCount) * 100) : 0;

  return (
    <ArcadeCard tone={path.isCompleted ? 'mint' : 'white'}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <ArcadeBadge tone="ink">CURRENT LEARNING PATH</ArcadeBadge>
            <ArcadeBadge tone={path.recommended ? 'yellow' : 'lavender'}>
              {path.isCompleted ? (
                <>
                  <Trophy className="h-3.5 w-3.5" />
                  COMPLETED
                </>
              ) : path.recommended ? (
                <>
                  <Star className="h-3.5 w-3.5 fill-current" />
                  RECOMMENDED
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  {path.focusTag.toUpperCase()}
                </>
              )}
            </ArcadeBadge>
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#555]">
              <Clock className="h-3.5 w-3.5" />~{path.estimatedMinutes} min
            </span>
          </div>

          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              {path.title}
            </h2>
            <p className="mt-1 text-sm text-[#333] leading-relaxed">{path.description}</p>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between font-mono text-xs font-extrabold">
              <span>
                {path.completedCount}/{path.totalCount} modules mastered
              </span>
              <span>{pct}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#111] bg-[#FFFDF5]">
              <div
                className="h-full bg-[#111] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="font-mono text-[11px] font-bold text-[#555]">
              🎯 {path.completionCriteria}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border-[2.5px] border-[#111] bg-[#FFFDF5] p-4 shadow-[4px_4px_0_#111] space-y-3">
            {path.activeModule ? (
              <>
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-extrabold uppercase">
                  <span className="rounded-md border border-[#111] bg-[#FFE866] px-2 py-0.5 text-[#111]">
                    UP NEXT · MODULE 0{path.activeModule.order}
                  </span>
                  <span className="text-[#555]">~{path.activeModule.estimatedMinutes} min</span>
                </div>
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold leading-snug">
                    {path.activeModule.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#444] leading-relaxed line-clamp-2">
                    {path.activeModule.summary}
                  </p>
                </div>
              </>
            ) : (
              <div>
                <h3 className="font-display text-lg font-extrabold">
                  🏆 Track 100% Mastered!
                </h3>
                <p className="mt-1 text-xs text-[#444] leading-relaxed">
                  Review any module in the full syllabus or explore fresh tracks below.
                </p>
              </div>
            )}

            <ArcadeButton
              type="button"
              variant="ink"
              fullWidth
              onClick={() => onContinueLearning(path.id)}
              className="py-3 text-sm sm:text-base"
            >
              <Play className="h-4 w-4 fill-current" />
              {path.isCompleted ? 'Open Track Syllabus' : 'Continue Learning'}
              <ArrowRight className="h-4 w-4" />
            </ArcadeButton>
          </div>
        </div>
      </div>
    </ArcadeCard>
  );
}
