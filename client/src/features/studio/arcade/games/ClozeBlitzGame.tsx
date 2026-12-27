import { CheckCircle2, LogOut, Timer, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ArcadeBadge } from '../../../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../../../components/ui/ArcadeCard';
import { useCountdown } from '../../../../hooks/useCountdown';
import type { TopicGame } from '../../../../types';
import type { ArcadeGameProps, GameExplanationRow } from '../arcadeTypes';

type ClozeGame = Extract<TopicGame, { format: 'cloze-blitz' }>;

const MAX_CHECKS = 2;

/**
 * Cloze Blitz: fill numbered paragraph blanks from a shared word bank before
 * the timer ends. Two graded attempts; wrong blanks empty back to the bank.
 */
export function ClozeBlitzGame({ game, sfx, onFinish, onQuit }: ArcadeGameProps) {
  const clozeGame = game as ClozeGame;
  const { segments, blanks } = clozeGame.payload;

  const [filled, setFilled] = useState<(string | null)[]>(() => blanks.map(() => null));
  const [locked, setLocked] = useState<Record<number, boolean>>({});
  const [wrongSlots, setWrongSlots] = useState<Record<number, boolean>>({});
  const [checksUsed, setChecksUsed] = useState(0);
  const [finished, setFinished] = useState(false);

  const bankWords = useMemo(() => {
    const all = blanks.flatMap((b) => b.options);
    return Array.from(new Set(all));
  }, [blanks]);

  const usedCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filled.forEach((w) => {
      if (w) counts.set(w, (counts.get(w) ?? 0) + 1);
    });
    return counts;
  }, [filled]);

  const allFilled = filled.every((w) => w !== null);
  const lockedCount = Object.values(locked).filter(Boolean).length;

  const finish = (finalFilled: (string | null)[], expired: boolean) => {
    if (finished) return;
    setFinished(true);
    const correct = finalFilled.filter((w, idx) => w === blanks[idx].answer).length;
    const won = correct === blanks.length;
    if (won) sfx.playWin();

    const explanations: GameExplanationRow[] = blanks.map((b, idx) => ({
      label: `Blank ${idx + 1} (${b.answer})`,
      text: b.explanation,
      correct: finalFilled[idx] === b.answer,
    }));

    onFinish({
      won,
      scoreText: expired
        ? `Time! ${correct}/${blanks.length} blanks right`
        : won
          ? `Perfect fill — all ${blanks.length} blanks correct!`
          : `${correct}/${blanks.length} blanks right after ${MAX_CHECKS} tries`,
      explanations,
    });
  };

  const { remaining, isUrgent } = useCountdown({
    seconds: clozeGame.timeLimitSec,
    running: !finished,
    onExpire: () => finish(filled, true),
  });

  const handleBlankTap = (idx: number) => {
    if (finished || locked[idx] || filled[idx] === null) return;
    sfx.playTap();
    setWrongSlots((prev) => ({ ...prev, [idx]: false }));
    setFilled((prev) => {
      const next = [...prev];
      next[idx] = null;
      return next;
    });
  };

  const handleBankTap = (word: string) => {
    if (finished) return;
    const emptyIdx = filled.findIndex((w, idx) => w === null && !locked[idx]);
    if (emptyIdx < 0) return;
    sfx.playTap();
    setWrongSlots((prev) => ({ ...prev, [emptyIdx]: false }));
    setFilled((prev) => {
      const next = [...prev];
      next[emptyIdx] = word;
      return next;
    });
  };

  const handleCheck = () => {
    if (finished || !allFilled) return;
    const attemptSnapshot = [...filled];
    const results = attemptSnapshot.map((w, idx) => w === blanks[idx].answer);
    const allCorrect = results.every(Boolean);
    const nextChecksUsed = checksUsed + 1;
    setChecksUsed(nextChecksUsed);

    if (allCorrect) {
      const allLocked: Record<number, boolean> = {};
      blanks.forEach((_, idx) => {
        allLocked[idx] = true;
      });
      setLocked(allLocked);
      setWrongSlots({});
      sfx.playCorrect();
      window.setTimeout(() => finish(attemptSnapshot, false), 450);
      return;
    }

    sfx.playWrong();
    const nextLocked = { ...locked };
    const nextWrong: Record<number, boolean> = {};
    const nextFilled: (string | null)[] = [...attemptSnapshot];

    results.forEach((ok, idx) => {
      if (ok) {
        nextLocked[idx] = true;
      } else {
        nextWrong[idx] = true;
        if (nextChecksUsed < MAX_CHECKS) {
          nextFilled[idx] = null;
        }
      }
    });

    setLocked(nextLocked);
    setWrongSlots(nextWrong);
    setFilled(nextFilled);

    if (nextChecksUsed >= MAX_CHECKS) {
      window.setTimeout(() => finish(attemptSnapshot, false), 850);
    }
  };

  return (
    <div className="space-y-4">
      <ArcadeCard compact tone="lavender">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <ArcadeBadge tone="ink">✏️ {clozeGame.title}</ArcadeBadge>
            <p className="mt-1.5 text-xs sm:text-sm text-[#222]">{clozeGame.payload.instructions}</p>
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

      {/* Paragraph with interactive blanks */}
      <ArcadeCard tone="white" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-extrabold uppercase text-[#555]">
          <span>
            Locked: {lockedCount}/{blanks.length}
          </span>
          <span>
            Tries left: {Math.max(0, MAX_CHECKS - checksUsed)}/{MAX_CHECKS}
          </span>
        </div>

        <p className="text-sm sm:text-base leading-[2.3] text-[#111]">
          {segments.map((seg, idx) => (
            <span key={idx}>
              <span>{seg}</span>
              {idx < blanks.length && (
                <button
                  type="button"
                  onClick={() => handleBlankTap(idx)}
                  disabled={locked[idx] || filled[idx] === null || finished}
                  className={`mx-1 inline-flex items-center gap-1 rounded-lg border-2 border-[#111] px-2.5 py-0.5 align-baseline font-mono text-xs sm:text-sm font-extrabold transition ${
                    locked[idx]
                      ? 'bg-[#A7F3D0] text-[#047857] cursor-default'
                      : wrongSlots[idx]
                        ? 'bg-[#FFE1D9] text-[#B91C1C]'
                        : filled[idx]
                          ? 'bg-[#FFE866] cursor-pointer hover:bg-[#FF6B4A]/30 shadow-[2px_2px_0_#111]'
                          : 'border-dashed bg-[#FFFDF5] text-[#666] cursor-default'
                  }`}
                >
                  {locked[idx] && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                  {wrongSlots[idx] && !locked[idx] && <XCircle className="h-3.5 w-3.5 shrink-0" />}
                  <span>{filled[idx] ?? `[ ${idx + 1} ]`}</span>
                </button>
              )}
            </span>
          ))}
        </p>

        <p className="font-mono text-[11px] text-[#555]">
          Tap a word below to fill the next blank. Tap any filled yellow blank to clear it.
        </p>
      </ArcadeCard>

      {/* Word Bank */}
      <ArcadeCard tone="white" className="space-y-3">
        <div className="font-mono text-[11px] font-extrabold uppercase text-[#555]">Word Bank</div>
        <div className="flex flex-wrap gap-2">
          {bankWords.map((word) => {
            const capacity = Math.max(1, blanks.filter((b) => b.answer === word).length);
            const isUsed = (usedCounts.get(word) ?? 0) >= capacity;
            return (
              <button
                key={word}
                type="button"
                disabled={isUsed || finished}
                onClick={() => handleBankTap(word)}
                className={`rounded-xl border-2 border-[#111] px-3 py-2 text-xs sm:text-sm font-bold transition ${
                  isUsed
                    ? 'bg-gray-100 text-[#888] line-through opacity-60 cursor-default'
                    : 'bg-[#FFFDF5] cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866] active:translate-y-0.5'
                }`}
              >
                {word}
              </button>
            );
          })}
        </div>

        <div className="pt-1">
          <ArcadeButton
            type="button"
            variant="coral"
            fullWidth
            disabled={!allFilled || finished}
            onClick={handleCheck}
          >
            <CheckCircle2 className="h-4 w-4" />
            Check Blanks ({filled.filter(Boolean).length}/{blanks.length})
          </ArcadeButton>
        </div>
      </ArcadeCard>
    </div>
  );
}
