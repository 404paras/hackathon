import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  Loader2,
  Play,
  Settings,
  Sparkles,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DashboardPending } from './DashboardPending';
import { LoadingBlock } from '../../components/ui/LoadingBlock';
import { QUICK_TOPIC_SUGGESTIONS } from '../../config/constants';
import { useApp } from '../../context/AppContext';
import { useDashboardTranslation } from '../../hooks/useTopicTranslation';

interface ExplorePathsPageProps {
  onOpenPathDetail: (pathId: string) => void;
  onOpenSettings: () => void;
}

/**
 * Dedicated `/paths` page for browsing all preference-tailored Learning Paths
 * and generating brand-new AI tracks on demand.
 */
export function ExplorePathsPage({
  onOpenPathDetail,
  onOpenSettings,
}: ExplorePathsPageProps) {
  const { user, dashboard, regeneratingPaths, regenerateLearningPaths } = useApp();
  const [confirmRegenOpen, setConfirmRegenOpen] = useState(false);

  const activeLang = user?.preferredLang ?? 'en-IN';
  const { dashboard: displayDashboard } = useDashboardTranslation(
    dashboard,
    QUICK_TOPIC_SUGGESTIONS,
    activeLang
  );

  if (!user || !dashboard || !displayDashboard) {
    return <DashboardPending title="Loading Learning Paths..." subtitle="Preparing your personalized study tracks." />;
  }

  const allPaths = displayDashboard.learningPaths ?? [displayDashboard.learningPath];
  const activePathId = displayDashboard.activeLearningPathId ?? displayDashboard.learningPath.id;
  const orderedPaths = [...allPaths].sort((a, b) => Number(b.recommended) - Number(a.recommended));

  const fields =
    user.fieldsOfStudy && user.fieldsOfStudy.length > 0
      ? user.fieldsOfStudy
      : [user.fieldOfStudy];
  const goals = user.goals && user.goals.length > 0 ? user.goals : [user.goal];

  return (
    <main className="mx-auto max-w-6xl px-3 py-5 sm:px-5 sm:py-8 space-y-6">
      {/* Page Header + Current Profile Strip + Generate New Paths Action */}
      <ArcadeCard tone="white" className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <ArcadeBadge tone="lavender">
              <Compass className="h-3.5 w-3.5" />
              EXPLORE LEARNING PATHS
            </ArcadeBadge>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight">
              Tailored Tracks for Your Goals
            </h1>
            <p className="text-sm text-[#444] max-w-2xl leading-relaxed">
              Open any path to inspect its complete module syllabus before deciding. Want a fresh
              angle? Generate brand-new paths from your current profile anytime — your XP, Streak
              &amp; Mastery Seals always stay safe.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <ArcadeButton
              type="button"
              variant="white"
              onClick={onOpenSettings}
              className="text-xs sm:text-sm"
            >
              <Settings className="h-4 w-4" />
              Edit Profile
            </ArcadeButton>

            <ArcadeButton
              type="button"
              variant="coral"
              disabled={regeneratingPaths}
              onClick={() => setConfirmRegenOpen(true)}
              className="text-xs sm:text-sm py-2.5 px-4"
            >
              {regeneratingPaths ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Fresh Paths...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate New Learning Paths
                </>
              )}
            </ArcadeButton>
          </div>
        </div>

        {/* Active Learning Profile Summary Strip */}
        <div className="flex flex-wrap items-center gap-2 border-t-2 border-dashed border-[#111]/20 pt-3">
          <span className="font-mono text-[10px] font-extrabold uppercase text-[#555]">
            Built for:
          </span>
          {fields.map((f) => (
            <span
              key={f}
              className="rounded-lg border-2 border-[#111] bg-[#FFE866] px-2.5 py-0.5 font-mono text-[11px] font-extrabold"
            >
              {f}
            </span>
          ))}
          <span className="rounded-lg border-2 border-[#111] bg-[#A7F3D0] px-2.5 py-0.5 font-mono text-[11px] font-extrabold capitalize">
            {user.level}
          </span>
          {goals.map((g) => (
            <span
              key={g}
              className="rounded-lg border-2 border-[#111] bg-[#DDD6FE] px-2.5 py-0.5 font-mono text-[11px] font-bold"
            >
              🎯 {g}
            </span>
          ))}
        </div>
      </ArcadeCard>

      {regeneratingPaths ? (
        <LoadingBlock
          title="Crafting 3 Brand-New Learning Paths..."
          subtitle={`Sarvam AI is sequencing fresh ${user.level} modules for ${fields.join(' & ')}.`}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {orderedPaths.map((track) => {
            const isActive = track.id === activePathId;
            const pct =
              track.totalCount > 0
                ? Math.round((track.completedCount / track.totalCount) * 100)
                : 0;

            return (
              <ArcadeCard
                key={track.id}
                tone={isActive ? 'yellow' : 'white'}
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <ArcadeBadge tone={track.recommended ? 'ink' : 'lavender'}>
                      {track.recommended ? (
                        <>
                          <Star className="h-3 w-3 fill-[#FFE866] text-[#FFE866]" />
                          RECOMMENDED
                        </>
                      ) : (
                        track.focusTag.toUpperCase()
                      )}
                    </ArcadeBadge>

                    {isActive && (
                      <ArcadeBadge tone="mint">
                        <CheckCircle2 className="h-3 w-3" />
                        ACTIVE
                      </ArcadeBadge>
                    )}
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-extrabold leading-snug">
                      {track.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#333] leading-relaxed">
                      {track.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-bold text-[#444]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />~{track.estimatedMinutes} min
                    </span>
                    <span>·</span>
                    <span>{track.totalCount} modules</span>
                  </div>

                  <div className="rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-3 space-y-1.5">
                    <div className="font-mono text-[10px] font-extrabold uppercase text-[#555]">
                      Modules Inside
                    </div>
                    <ol className="space-y-1.5 text-xs font-medium text-[#222]">
                      {track.modules.map((mod) => (
                        <li key={mod.slug} className="flex items-center gap-2">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#111] font-mono text-[10px] font-extrabold ${
                              mod.status === 'mastered'
                                ? 'bg-[#A7F3D0] text-[#047857]'
                                : 'bg-white text-[#111]'
                            }`}
                          >
                            {mod.status === 'mastered' ? '✓' : mod.order}
                          </span>
                          <span className="truncate font-bold">{mod.title}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t-2 border-dashed border-[#111]/20">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between font-mono text-[11px] font-bold text-[#333]">
                      <span>
                        {track.completedCount}/{track.totalCount} mastered
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full border-2 border-[#111] bg-white">
                      <div className="h-full bg-[#111]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <ArcadeButton
                    type="button"
                    variant={isActive ? 'ink' : 'white'}
                    fullWidth
                    onClick={() => onOpenPathDetail(track.id)}
                  >
                    {isActive ? (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        Continue Learning
                        <ArrowRight className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" />
                        Check What&apos;s Inside
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </ArcadeButton>
                </div>
              </ArcadeCard>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmRegenOpen}
        title="Generate fresh learning paths?"
        subtitle="AI CURRICULUM REFRESH"
        description="This will replace your current suggested tracks with brand-new learning paths tailored to your active goals and skill level."
        note="Your earned XP, streak, and Mastery Stamps stay safely saved."
        confirmLabel="Generate Fresh Paths"
        cancelLabel="Keep Current Paths"
        tone="coral"
        icon="sparkles"
        busy={regeneratingPaths}
        onCancel={() => setConfirmRegenOpen(false)}
        onConfirm={() => {
          setConfirmRegenOpen(false);
          void regenerateLearningPaths();
        }}
      />
    </main>
  );
}
