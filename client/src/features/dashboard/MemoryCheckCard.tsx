import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { getUi } from '../../config/i18n';
import type { SupportedLang, UserProgress } from '../../types';
import { readStored, recallKey } from '../../utils/studyProgress';

const DAY_MS = 24 * 60 * 60 * 1000;
const RECALL_AFTER_DAYS = 3;

/** Oldest mastered topic (≥3 days ago) the learner hasn't re-quizzed in the last 3 days. */
export function pickMemoryCheck(progress: UserProgress[], userId: string, now = Date.now()) {
  return progress
    .filter((p) => p.status === 'mastered' && p.masteredAt)
    .map((p) => ({ p, days: Math.floor((now - Date.parse(p.masteredAt as string)) / DAY_MS) }))
    .filter(({ days }) => days >= RECALL_AFTER_DAYS)
    .sort((a, b) => b.days - a.days)
    .find(({ p }) => {
      const last = readStored<number>(recallKey(userId, p.topicSlug));
      return !last || now - last >= RECALL_AFTER_DAYS * DAY_MS;
    });
}

interface MemoryCheckCardProps {
  item: { p: UserProgress; days: number };
  /** Translated title for display. */
  shownTitle: string;
  language: SupportedLang;
  onRecall: (canonicalTitle: string) => void;
}

export function MemoryCheckCard({ item, shownTitle, language, onRecall }: MemoryCheckCardProps) {
  const ui = getUi(language);
  return (
    <ArcadeCard tone="lavender" className="flex flex-col justify-between gap-3">
      <div>
        <ArcadeBadge tone="white">{ui.mcTitle}</ArcadeBadge>
        <h2 className="mt-2 font-display text-xl font-extrabold leading-tight">{shownTitle}</h2>
        <p className="mt-1 text-sm text-[#222]">{ui.mcAgo(item.days)}</p>
      </div>
      <ArcadeButton variant="ink" fullWidth onClick={() => onRecall(item.p.topicTitle)}>
        {ui.mcCta}
      </ArcadeButton>
    </ArcadeCard>
  );
}
