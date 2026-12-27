import {
  CheckCircle2,
  Clock,
  Lock,
  Play,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { DashboardPending } from './DashboardPending';
import { QUICK_TOPIC_SUGGESTIONS } from '../../config/constants';
import { useApp } from '../../context/AppContext';
import { useDashboardTranslation } from '../../hooks/useTopicTranslation';

interface LearningPathDetailPageProps {
  pathId: string;
  onStartTopic: (canonicalTitle: string) => void;
  onOpenSettings: () => void;
  onExplorePaths: () => void;
}

/**
 * Dedicated Learning Path Detail Page:
 * - Shows complete track overview, completion criteria, time estimate, and full module syllabus.
 * - If this is the learner's active path: lets them start/continue modules directly from here.
 * - If previewing another path from "Explore Learning Paths": lets them inspect every module
 *   before deciding to activate it (preserving all XP, Streaks & Mastery Seals).
 */
export function LearningPathDetailPage({
  pathId,
  onStartTopic,
  onOpenSettings,
  onExplorePaths,
}: LearningPathDetailPageProps) {
  const { user, dashboard, switchLearningPath } = useApp();
  const [activating, setActivating] = useState(false);

  const activeLang = user?.preferredLang ?? 'en-IN';
  const { dashboard: displayDashboard } = useDashboardTranslation(
    dashboard,
    QUICK_TOPIC_SUGGESTIONS,
    activeLang
  );

  if (!user || !dashboard || !displayDashboard) {
    return <DashboardPending title="Loading Learning Path..." subtitle="Preparing full syllabus and progress." widthClass="max-w-4xl" />;
  }

  const allDisplayPaths = displayDashboard.learningPaths ?? [displayDashboard.learningPath];
  const allCanonicalPaths = dashboard.learningPaths ?? [dashboard.learningPath];
  const activePathId = dashboard.activeLearningPathId ?? dashboard.learningPath.id;

  const displayPath = allDisplayPaths.find((p) => p.id === pathId);
  const canonicalPath = allCanonicalPaths.find((p) => p.id === pathId);
  if (!displayPath || !canonicalPath) {
    return (
      <main className="mx-auto max-w-xl px-3 py-10 sm:px-5">
        <ArcadeCard tone="white" className="space-y-3 text-center">
          <h1 className="font-display text-xl font-extrabold">This learning path no longer exists</h1>
          <p className="text-sm text-[#444]">It may have been replaced when your paths were regenerated.</p>
          <ArcadeButton type="button" variant="ink" onClick={onExplorePaths}>
            Back to my paths
          </ArcadeButton>
        </ArcadeCard>
      </main>
    );
  }

  const isActivePath = displayPath.id === activePathId;
  const pct =
    displayPath.totalCount > 0
      ? Math.round((displayPath.completedCount / displayPath.totalCount) * 100)
      : 0;

  const activeCanonicalModule = displayPath.activeModule
    ? canonicalPath.modules.find((m) => m.slug === displayPath.activeModule?.slug) ??
      canonicalPath.modules[0]
    : null;

  const handleActivate = async () => {
    try {
      setActivating(true);
      await switchLearningPath(displayPath.id);
    } finally {
      setActivating(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-3 py-5 sm:px-5 sm:py-8 space-y-5">
      {/* Track Overview Hero Card */}
      <ArcadeCard tone={displayPath.isCompleted ? 'mint' : 'white'} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <ArcadeBadge tone={displayPath.recommended ? 'yellow' : 'lavender'}>
              {displayPath.recommended ? (
                <>
                  <Star className="h-3.5 w-3.5 fill-current" />
                  RECOMMENDED PATH
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  {displayPath.focusTag.toUpperCase()}
                </>
              )}
            </ArcadeBadge>

            {isActivePath ? (
              <ArcadeBadge tone="mint">
                <CheckCircle2 className="h-3.5 w-3.5" />
                YOUR ACTIVE PATH
              </ArcadeBadge>
            ) : (
              <ArcadeBadge tone="white">PREVIEWING SYLLABUS</ArcadeBadge>
            )}
          </div>

          <div className="flex items-center gap-2 font-mono text-xs font-extrabold">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />~{displayPath.estimatedMinutes} min total
            </span>
            <span>·</span>
            <span>
              {displayPath.completedCount}/{displayPath.totalCount} mastered
            </span>
          </div>
        </div>

        <div>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight">
            {displayPath.title}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#333] leading-relaxed">
            {displayPath.description}
          </p>
        </div>

        {/* Progress Bar + Completion Criteria */}
        <div className="space-y-2 rounded-2xl border-2 border-[#111] bg-[#FFFDF5] p-3.5">
          <div className="flex items-center justify-between font-mono text-xs font-extrabold">
            <span>Track Progress</span>
            <span>
              {displayPath.completedCount}/{displayPath.totalCount} modules ({pct}%)
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#111] bg-white">
            <div
              className="h-full bg-[#111] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="font-mono text-[11px] font-bold text-[#444]">
            🎯 Completion Rule: {displayPath.completionCriteria}
          </p>
        </div>

        {/* Primary Action Box: Start/Continue if active, OR Activate Path if previewing */}
        {isActivePath ? (
          displayPath.activeModule && activeCanonicalModule ? (
            <div className="rounded-2xl border-[2.5px] border-[#111] bg-[#FFE866] p-4 shadow-[4px_4px_0_#111] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-extrabold uppercase">
                  <span className="rounded-md border border-[#111] bg-white px-2 py-0.5 text-[#111]">
                    UP NEXT · MODULE 0{displayPath.activeModule.order} OF 0{displayPath.totalCount}
                  </span>
                  <span>~{displayPath.activeModule.estimatedMinutes} min</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold leading-snug">
                  {displayPath.activeModule.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#222] leading-relaxed">
                  {displayPath.activeModule.summary}
                </p>
              </div>

              <ArcadeButton
                type="button"
                variant="ink"
                onClick={() => onStartTopic(activeCanonicalModule.title)}
                className="shrink-0 py-3 px-5 text-sm sm:text-base"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Module
              </ArcadeButton>
            </div>
          ) : (
            <div className="rounded-2xl border-[2.5px] border-[#111] bg-white p-4 shadow-[4px_4px_0_#111] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-extrabold flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-[#047857]" />
                  Track 100% Mastered!
                </h2>
                <p className="text-xs sm:text-sm text-[#444] mt-0.5">
                  Review any module below or tune your Study Track preferences for fresh tracks.
                </p>
              </div>
              <ArcadeButton
                type="button"
                variant="ink"
                onClick={onOpenSettings}
                className="shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Edit Profile
              </ArcadeButton>
            </div>
          )
        ) : (
          <div className="rounded-2xl border-[2.5px] border-[#111] bg-[#DDD6FE]/60 p-4 shadow-[4px_4px_0_#111] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-display text-base sm:text-lg font-extrabold">
                Like what&apos;s inside this Learning Path?
              </div>
              <p className="text-xs sm:text-sm text-[#333] leading-relaxed">
                Make this your active track to start studying right from Module 0
                {displayPath.activeModule?.order ?? 1}.{' '}
                <strong>Your XP, Daily Streak &amp; Mastery Seals stay 100% intact.</strong>
              </p>
            </div>

            <ArcadeButton
              type="button"
              variant="coral"
              disabled={activating}
              onClick={() => void handleActivate()}
              className="shrink-0 py-3 px-5 text-sm sm:text-base"
            >
              <Zap className="h-4 w-4 fill-current" />
              {activating ? 'Activating Path...' : 'Activate This Path'}
            </ArcadeButton>
          </div>
        )}
      </ArcadeCard>

      {/* Complete Module-by-Module Syllabus */}
      <ArcadeCard tone="white" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold">
              What&apos;s Inside ({displayPath.totalCount} Modules)
            </h2>
            <p className="text-xs text-[#555] mt-0.5">
              {isActivePath
                ? 'Master each module in order to unlock the next. Click any mastered or active module to start.'
                : 'Inspect every topic covered in this track before activating it.'}
            </p>
          </div>
          <ArcadeBadge tone="white">Sequential Roadmap</ArcadeBadge>
        </div>

        <div className="space-y-2.5">
          {displayPath.modules.map((mod, idx) => {
            const canonical = canonicalPath.modules[idx] ?? mod;
            const isMastered = mod.status === 'mastered';
            const isActive = isActivePath && mod.status === 'active';
            const isLocked = isActivePath && mod.status === 'locked';
            const clickable = isActivePath || isMastered;

            return (
              <div
                key={mod.slug}
                className={`rounded-2xl border-2 p-4 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isMastered
                    ? 'border-[#111] bg-[#A7F3D0]/45 shadow-[2px_2px_0_#111]'
                    : isActive
                      ? 'border-[2.5px] border-[#111] bg-[#FFE866]/70 shadow-[3px_3px_0_#111]'
                      : 'border-dashed border-[#111]/40 bg-[#FFFDF5]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 font-mono text-xs font-extrabold ${
                      isMastered
                        ? 'border-[#047857] bg-[#047857] text-white'
                        : isActive
                          ? 'border-[#111] bg-[#111] text-[#FFE866]'
                          : 'border-[#111]/40 bg-white text-[#555]'
                    }`}
                  >
                    {isMastered ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : isLocked ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      String(mod.order).padStart(2, '0')
                    )}
                  </span>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base sm:text-lg font-extrabold leading-snug">
                        {mod.title}
                      </h3>
                      <span className="font-mono text-[10px] font-bold text-[#555]">
                        ~{mod.estimatedMinutes} min
                      </span>
                      {isActive && (
                        <span className="rounded border border-[#111] bg-white px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase">
                          Up Next
                        </span>
                      )}
                      {isMastered && (
                        <span className="rounded border border-[#047857] bg-white px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase text-[#047857]">
                          ★ Mastered {mod.xpEarned ? `· +${mod.xpEarned} XP` : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-[#333] leading-relaxed">{mod.summary}</p>
                  </div>
                </div>

                {isLocked ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border-2 border-dashed border-[#111]/40 px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#555] sm:self-center">
                    <Lock className="h-3 w-3" />
                    Master “{displayPath.activeModule?.title ?? 'the active module'}” to unlock
                  </span>
                ) : clickable ? (
                  <ArcadeButton
                    type="button"
                    variant={isActive ? 'ink' : 'white'}
                    onClick={() => onStartTopic(canonical.title)}
                    className="shrink-0 self-start sm:self-center text-xs px-3.5 py-2"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {isMastered ? 'Review' : 'Start Now'}
                  </ArcadeButton>
                ) : (
                  <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-[#555]">
                    Module {String(mod.order).padStart(2, '0')}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </ArcadeCard>
    </main>
  );
}
