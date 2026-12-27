import type { CSSProperties } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { getUi } from '../../config/i18n';
import type { DashboardLearningPath, SupportedLang } from '../../types';

interface PathTrailProps {
  /** Translated path for display. */
  path: DashboardLearningPath;
  /** Same path, untranslated: module titles to open (same order as `path`). */
  canonical: DashboardLearningPath;
  language: SupportedLang;
  onOpenTopic: (canonicalTitle: string) => void;
  onOpenPathDetail: (pathId: string) => void;
}

/** The learner's active track as a stepping-stone trail: mastered ✓ → YOU ARE HERE → locked. */
export function PathTrail({ path, canonical, language, onOpenTopic, onOpenPathDetail }: PathTrailProps) {
  const ui = getUi(language);
  const minutesLeft = path.modules
    .filter((m) => m.status !== 'mastered')
    .reduce((sum, m) => sum + m.estimatedMinutes, 0);
  const firstLocked = path.modules.findIndex((m) => m.status === 'locked');

  return (
    <ArcadeCard tone="white" className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <ArcadeBadge tone="yellow">{ui.ptYourTrack}</ArcadeBadge>
          <h2 className="mt-1.5 font-display text-xl font-extrabold leading-tight">
            <button type="button" onClick={() => onOpenPathDetail(path.id)} className="text-left cursor-pointer hover:underline">
              {path.title}
            </button>
          </h2>
        </div>
        <span className="font-mono text-xs font-extrabold">
          {ui.ptProgress(path.completedCount, path.totalCount, minutesLeft)}
        </span>
      </div>

      <ol
        className="grid grid-cols-3 gap-x-2 gap-y-6 pt-4 sm:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
        style={{ '--n': path.modules.length } as CSSProperties}
      >
        {path.modules.map((m, i) => {
          const canonicalTitle = canonical.modules[i]?.title ?? m.title;
          const locked = m.status === 'locked';
          const prevTitle = path.modules[i - 1]?.title ?? '';
          return (
            <li key={m.slug} className="flex justify-center">
              <button
                type="button"
                disabled={locked}
                aria-label={locked ? `${m.title} — ${ui.ptLockedHint(prevTitle)}` : m.title}
                onClick={() => onOpenTopic(canonicalTitle)}
                className="relative flex w-full flex-col items-center gap-1.5 text-center enabled:cursor-pointer disabled:cursor-default"
              >
                {m.status === 'active' && (
                  <span className="absolute -top-5 whitespace-nowrap rounded-md bg-[#111] px-1.5 font-mono text-[9px] font-extrabold text-[#FFE866]">
                    {ui.ptHere}
                  </span>
                )}
                <span
                  className={`flex h-14 w-14 items-center justify-center rounded-full border-[2.5px] border-[#111] font-display text-lg font-extrabold ${
                    m.status === 'mastered'
                      ? 'bg-[#A7F3D0] shadow-[3px_3px_0_#111]'
                      : m.status === 'active'
                        ? 'bg-[#FF6B4A] shadow-[3px_3px_0_#111] motion-safe:animate-pulse'
                        : 'border-dashed bg-[#F3F3EF] text-[#888]'
                  }`}
                >
                  {m.status === 'mastered' ? '✓' : locked ? '🔒' : m.order}
                </span>
                <span className="font-display text-xs font-bold leading-tight">{m.title}</span>
                <span
                  className={`font-mono text-[10px] font-extrabold ${
                    m.status === 'mastered' ? 'text-[#047857]' : m.status === 'active' ? 'text-[#B91C1C]' : 'text-[#888]'
                  }`}
                >
                  {m.status === 'mastered'
                    ? m.xpEarned
                      ? `+${m.xpEarned} XP`
                      : ''
                    : m.status === 'active'
                      ? `~${m.estimatedMinutes} min`
                      : i === firstLocked
                        ? ui.ptUnlocksNext
                        : ''}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </ArcadeCard>
  );
}
