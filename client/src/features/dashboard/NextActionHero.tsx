import { Play, Shuffle } from 'lucide-react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { getUi } from '../../config/i18n';
import type { StudioTab } from '../../hooks/useAppRouter';
import type { DashboardData, SupportedLang } from '../../types';
import type { LastTopic } from '../../utils/studyProgress';

type Ui = ReturnType<typeof getUi>;

interface Candidate {
  kind: 'resume' | 'spark' | 'module';
  slug: string;
  /** Canonical (untranslated) title — what the studio route needs. */
  title: string;
  shown: string;
  blurb: string;
  tab: StudioTab;
}

export interface NextAction {
  primary: Candidate;
  reasons: string[];
  minutes: number;
  /** Other candidates for different topics, offered as small secondary buttons. */
  alts: Candidate[];
}

/**
 * One "best next step" instead of three competing cards.
 * Priority: resume an unfinished topic > today's spark > the active track module.
 * Candidates for the same topic are merged into a single card with all their reasons.
 */
export function pickNextAction(
  dashboard: DashboardData,
  display: DashboardData,
  resume: LastTopic | null,
  ui: Ui,
  preferSpark = false
): NextAction | null {
  const cands: Candidate[] = [];
  const spark = dashboard.dailySpark;
  const path = dashboard.learningPath;
  const mod = path.activeModule;
  const displayMod = display.learningPath.activeModule;

  const sparkCand: Candidate | null = !spark.completedToday
    ? {
        kind: 'spark',
        slug: spark.slug,
        title: spark.title,
        shown: display.dailySpark.title,
        blurb: display.dailySpark.teaser,
        tab: 'brief',
      }
    : null;
  const resumeCand: Candidate | null = resume
    ? {
        kind: 'resume',
        slug: resume.slug,
        title: resume.title,
        shown: resume.title,
        blurb: '',
        tab: resume.tab,
      }
    : null;

  if (preferSpark) {
    if (sparkCand) cands.push(sparkCand);
    if (resumeCand) cands.push(resumeCand);
  } else {
    if (resumeCand) cands.push(resumeCand);
    if (sparkCand) cands.push(sparkCand);
  }
  if (mod && displayMod) {
    cands.push({ kind: 'module', slug: mod.slug, title: mod.title, shown: displayMod.title, blurb: displayMod.summary, tab: 'brief' });
  }

  const primary = cands[0];
  if (!primary) return null;
  const same = cands.filter((c) => c.slug === primary.slug);
  const best = same.find((c) => c.kind !== 'resume') ?? primary;

  const reasons: string[] = [];
  if (same.some((c) => c.kind === 'resume')) reasons.push(ui.nhWhyResume);
  if (same.some((c) => c.kind === 'spark')) reasons.push(ui.nhWhyStreak(dashboard.user.streakCount), ui.nhWhySpark);
  if (mod && same.some((c) => c.kind === 'module')) reasons.push(ui.nhWhyModule(mod.order, path.totalCount));

  const minutes =
    mod && same.some((c) => c.kind === 'module')
      ? mod.estimatedMinutes
      : same.some((c) => c.kind === 'spark')
        ? Math.max(1, Math.round(spark.estimatedSeconds / 60))
        : 5;

  const seen = new Set([primary.slug]);
  const alts = cands.filter((c) => !seen.has(c.slug) && seen.add(c.slug));

  return { primary: { ...primary, shown: best.shown, blurb: best.blurb }, reasons, minutes, alts };
}

interface NextActionHeroProps {
  dashboard: DashboardData;
  display: DashboardData;
  resume: LastTopic | null;
  preferSpark?: boolean;
  language: SupportedLang;
  shuffling: boolean;
  onOpenTopic: (title: string, tab?: StudioTab) => void;
  onShuffle: () => void;
  onFocusSearch: () => void;
}

export function NextActionHero({
  dashboard,
  display,
  resume,
  preferSpark = false,
  language,
  shuffling,
  onOpenTopic,
  onShuffle,
  onFocusSearch,
}: NextActionHeroProps) {
  const ui = getUi(language);
  const action = pickNextAction(dashboard, display, resume, ui, preferSpark);

  if (!action) {
    return (
      <ArcadeCard tone="mint" className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">🎉 {ui.nhAllDoneTitle}</h2>
        <p className="text-sm text-[#222]">{ui.nhAllDoneSub}</p>
        <ArcadeButton variant="ink" onClick={onFocusSearch}>
          {ui.learnIt}
        </ArcadeButton>
      </ArcadeCard>
    );
  }

  const { primary, reasons, minutes, alts } = action;
  const tabLabel = { brief: ui.tabBrief, deepDive: ui.tabDeepDive, arcade: ui.tabArcade, quiz: ui.tabQuiz }[primary.tab];
  const mod = dashboard.learningPath.activeModule;
  const cta =
    primary.kind === 'resume'
      ? ui.nhResume(tabLabel)
      : primary.kind === 'module' && mod
        ? ui.nhStartModule(mod.order)
        : ui.start60sBrief;
  const kicker =
    primary.kind === 'resume' ? ui.continueWhereLeftOff : primary.kind === 'spark' ? ui.nhKickerSpark : ui.nhKickerModule;

  // Four-step strip from this topic's saved progress; the first unfinished step is highlighted.
  const prog = dashboard.progress.find((p) => p.topicSlug === primary.slug);
  const mastered = prog?.status === 'mastered';
  const done = [
    Boolean(prog),
    prog?.status === 'deep_dive_viewed' || mastered,
    Boolean(prog?.gamesPlayed?.length) || mastered,
    mastered,
  ];
  const firstOpen = done.indexOf(false);
  const steps = [ui.nhStepBrief, ui.nhStepStudy, ui.nhStepPlay, ui.nhStepQuiz];

  return (
    <ArcadeCard tone="yellow" className="grid gap-4 md:grid-cols-[1.4fr_1fr] md:items-center">
      <div className="min-w-0">
        <ArcadeBadge tone="ink">⚡ {kicker}</ArcadeBadge>
        <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{primary.shown}</h2>
        {primary.blurb && <p className="mt-1.5 max-w-xl text-sm text-[#222]">{primary.blurb}</p>}
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {reasons.map((r) => (
            <li key={r} className="rounded-full border-2 border-[#111] bg-white px-2.5 py-0.5 font-mono text-[11px] font-extrabold">
              {r}
            </li>
          ))}
        </ul>
        <ArcadeButton variant="coral" onClick={() => onOpenTopic(primary.title, primary.tab)} className="mt-4 px-5 py-3 text-base">
          <Play className="h-4 w-4 fill-current" />
          {cta}
        </ArcadeButton>
        <div className="mt-3 flex flex-wrap gap-2">
          {alts.map((a) => (
            <ArcadeButton key={a.slug} variant="white" onClick={() => onOpenTopic(a.title, a.tab)} className="!px-3 !py-2 text-xs">
              {a.kind === 'spark'
                ? `${ui.nhAltSpark}: ${a.shown}`
                : a.kind === 'module'
                  ? ui.nhAltTrack
                  : `${ui.continueWhereLeftOff}: ${a.shown}`}
            </ArcadeButton>
          ))}
          {!dashboard.dailySpark.completedToday && (
            <ArcadeButton variant="white" onClick={onShuffle} disabled={shuffling} className="!px-3 !py-2 text-xs">
              <Shuffle className={`h-3.5 w-3.5 ${shuffling ? 'animate-spin' : ''}`} />
              {ui.nhDifferentSpark}
            </ArcadeButton>
          )}
        </div>
      </div>

      <div className="rounded-2xl border-[2.5px] border-[#111] bg-white p-3.5 shadow-[3px_3px_0_#111]">
        <div className="font-mono text-[11px] font-extrabold uppercase text-[#555]">{ui.nhToday}</div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-display text-5xl font-extrabold leading-none">{minutes}</span>
          <span className="font-mono text-xs font-extrabold">{ui.nhMinutesLabel}</span>
        </div>
        <ol className="mt-3 grid grid-cols-4 gap-1.5">
          {steps.map((label, i) => (
            <li
              key={label}
              className={`truncate rounded-lg border-2 border-[#111] py-1.5 text-center font-mono text-[10px] font-extrabold ${
                done[i] ? 'bg-[#A7F3D0]' : i === firstOpen ? 'bg-[#FF6B4A]' : 'bg-[#FFFDF5]'
              }`}
            >
              {done[i] ? '✓ ' : ''}
              {label}
            </li>
          ))}
        </ol>
      </div>
    </ArcadeCard>
  );
}
