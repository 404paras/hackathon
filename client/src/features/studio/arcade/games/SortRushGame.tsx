import { LogOut, Timer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ArcadeBadge } from '../../../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../../../components/ui/ArcadeCard';
import { useCountdown } from '../../../../hooks/useCountdown';
import type { TopicGame } from '../../../../types';
import type { ArcadeGameProps } from '../arcadeTypes';
import { WIN_RATIO } from '../arcadeTypes';

type SortGame = Extract<TopicGame, { format: 'sort-rush' }>;

interface PlacedItem {
  bucket: string;
  correct: boolean;
}

/**
 * Sort Rush: tap a term chip, then tap the bucket it belongs to.
 * Instant green/red feedback per placement; every miss is explained at the end.
 */
export function SortRushGame({ game, sfx, onFinish, onQuit }: ArcadeGameProps) {
  const sortGame = game as SortGame;
  const { buckets, items } = sortGame.payload;

  const [selectedItem, setSelectedItem] = useState<number | null>(null);
  const [placements, setPlacements] = useState<Record<number, PlacedItem>>({});
  const [finished, setFinished] = useState(false);
  const [lastMiss, setLastMiss] = useState<{ term: string; bucket: string; explanation: string } | null>(null);

  const correctCount = useMemo(
    () => Object.values(placements).filter((p) => p.correct).length,
    [placements]
  );

  const finish = (finalPlacements: Record<number, PlacedItem>, expired: boolean) => {
    if (finished) return;
    setFinished(true);
    const correct = Object.values(finalPlacements).filter((p) => p.correct).length;
    const total = items.length;
    const won = correct >= Math.ceil(total * WIN_RATIO);
    if (won) sfx.playWin();

    const explanations = items
      .map((item, idx) => {
        const placement = finalPlacements[idx];
        if (placement?.correct) return null;
        return {
          label: item.term,
          text: `${item.bucket} — ${item.explanation}`.trim(),
          correct: false,
        };
      })
      .filter((e): e is { label: string; text: string; correct: boolean } => e !== null);

    onFinish({
      won,
      scoreText: expired
        ? `Time! ${correct}/${total} sorted correctly`
        : `${correct}/${total} sorted correctly`,
      explanations,
    });
  };

  const { remaining, isUrgent } = useCountdown({
    seconds: sortGame.timeLimitSec,
    running: !finished,
    onExpire: () => finish(placements, true),
  });

  const handleBucketTap = (bucketName: string) => {
    if (finished || selectedItem === null) return;
    const isCorrect = items[selectedItem].bucket === bucketName;
    sfx.playTap();
    if (isCorrect) sfx.playCorrect();
    else sfx.playWrong();

    const next = { ...placements, [selectedItem]: { bucket: bucketName, correct: isCorrect } };
    setPlacements(next);
    setSelectedItem(null);
    setLastMiss(
      isCorrect
        ? null
        : { term: items[selectedItem].term, bucket: items[selectedItem].bucket, explanation: items[selectedItem].explanation }
    );

    if (Object.keys(next).length === items.length) {
      window.setTimeout(() => finish(next, false), 550);
    }
  };

  const remainingItems = items.map((item, idx) => ({ item, idx })).filter(({ idx }) => !placements[idx]);

  return (
    <div className="space-y-4">
      <ArcadeCard compact tone="yellow">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <ArcadeBadge tone="ink">🗂 {sortGame.title}</ArcadeBadge>
            <p className="mt-1.5 text-xs sm:text-sm text-[#222]">{sortGame.payload.instructions}</p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-xl border-2 border-[#111] px-3 py-1.5 font-mono text-sm font-extrabold shadow-[2px_2px_0_#111] ${
                isUrgent ? 'bg-[#FFE1D9] animate-pulse' : 'bg-white'
              }`}
            >
              <Timer className="h-4 w-4" />
              {remaining}s
            </span>
            <ArcadeButton variant="white" onClick={onQuit} className="!px-2.5 !py-1.5 text-xs">
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </ArcadeButton>
          </div>
        </div>
      </ArcadeCard>

      {/* Term Tray */}
      <ArcadeCard tone="white">
        <div className="font-mono text-[11px] font-extrabold uppercase text-[#555] mb-2">
          Terms left: {remainingItems.length}/{items.length} · Placed right: {correctCount}
        </div>
        <div className="flex flex-wrap gap-2">
          {remainingItems.map(({ item, idx }) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                sfx.playTap();
                setSelectedItem(selectedItem === idx ? null : idx);
              }}
              className={`max-w-full rounded-xl border-2 border-[#111] px-3 py-2 text-xs sm:text-sm font-bold text-left cursor-pointer transition shadow-[2px_2px_0_#111] ${
                selectedItem === idx
                  ? 'bg-[#FF6B4A] text-white -translate-y-0.5'
                  : 'bg-[#FFFDF5] hover:bg-[#FFE866]'
              }`}
            >
              {item.term}
            </button>
          ))}
          {remainingItems.length === 0 && (
            <p className="font-mono text-xs font-bold text-[#047857]">All terms placed!</p>
          )}
        </div>
        {selectedItem !== null && (
          <p className="mt-2 font-mono text-xs font-bold text-[#6D28D9]">
            Now tap the bucket it belongs to →
          </p>
        )}
      </ArcadeCard>

      {lastMiss && (
        <div role="status" className="rounded-xl border-2 border-[#111] bg-[#FFE1D9] p-3 text-xs sm:text-sm font-bold">
          Not quite: “{lastMiss.term}” belongs in <span className="underline">{lastMiss.bucket}</span>.
          {lastMiss.explanation && <span className="font-medium text-[#333]"> {lastMiss.explanation}</span>}
        </div>
      )}

      {/* Buckets */}
      <div className={`grid gap-3 ${buckets.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'}`}>
        {buckets.map((bucket) => {
          const placedHere = items
            .map((item, idx) => ({ item, idx, placement: placements[idx] }))
            .filter((e) => e.placement?.bucket === bucket.name);

          return (
            <button
              key={bucket.name}
              type="button"
              onClick={() => handleBucketTap(bucket.name)}
              className={`arcade-card-sm min-h-[44px] text-left p-3.5 transition ${
                selectedItem !== null ? 'hover:bg-[#FFE866] bg-[#FFFDF5] cursor-pointer' : 'bg-[#FFFDF5] cursor-default'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm sm:text-base font-extrabold">{bucket.name}</span>
                <span className="rounded-md border-2 border-[#111] bg-white px-1.5 py-0.5 font-mono text-[10px] font-extrabold">
                  {placedHere.length}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#555] leading-snug">{bucket.hint}</p>
              <div className="mt-2.5 space-y-1.5">
                {placedHere.map(({ item, idx, placement }) => (
                  <div
                    key={idx}
                    className={`rounded-lg border-2 border-[#111] px-2 py-1.5 text-[11px] sm:text-xs font-bold ${
                      placement?.correct ? 'bg-[#A7F3D0]' : 'bg-[#FFE1D9]'
                    }`}
                  >
                    {item.term}
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

