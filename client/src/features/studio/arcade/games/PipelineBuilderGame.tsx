import { CheckCircle2, LogOut, RotateCcw, Timer, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ArcadeBadge } from '../../../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../../../components/ui/ArcadeCard';
import { useCountdown } from '../../../../hooks/useCountdown';
import type { TopicGame } from '../../../../types';
import type { ArcadeGameProps } from '../arcadeTypes';

type PipelineGame = Extract<TopicGame, { format: 'pipeline-builder' }>;

const MAX_CHECKS = 2;

/**
 * Pipeline Builder: tap shuffled step chips to stack them in the correct
 * order. Two graded check attempts; wrong slots bounce back to the tray
 * (with hints) so the retry is a genuine learning pass.
 */
export function PipelineBuilderGame({ game, sfx, onFinish, onQuit }: ArcadeGameProps) {
  const pipelineGame = game as PipelineGame;
  const { steps, correctOrder } = pipelineGame.payload;
  const stepCount = steps.length;

  const [slots, setSlots] = useState<(string | null)[]>(() => Array.from({ length: stepCount }, () => null));
  const [lockedSlots, setLockedSlots] = useState<Record<number, boolean>>({});
  const [checked, setChecked] = useState(false);
  const [checksUsed, setChecksUsed] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [finished, setFinished] = useState(false);

  const stepById = useMemo(() => new Map(steps.map((s) => [s.id, s])), [steps]);
  const placedIds = slots.filter((id): id is string => id !== null);
  const allPlaced = placedIds.length === stepCount;

  const finish = (finalSlots: (string | null)[], won: boolean, expired: boolean) => {
    if (finished) return;
    setFinished(true);
    if (won) sfx.playWin();

    const explanations = finalSlots.map((id, idx) => {
      if (id === correctOrder[idx]) return null;
      const correctStep = stepById.get(correctOrder[idx]);
      const placedStep = id ? stepById.get(id) : undefined;
      return {
        label: `Slot ${idx + 1} → ${correctStep?.text ?? '—'}`,
        text: correctStep
          ? `${placedStep ? `You placed "${placedStep.text}". ` : ''}${correctStep.hint}`
          : 'Left empty when time ran out.',
        correct: false,
      };
    });
    const missed = explanations.filter((e): e is { label: string; text: string; correct: boolean } => e !== null);

    const correctCount = finalSlots.filter((id, idx) => id === correctOrder[idx]).length;
    onFinish({
      won,
      scoreText: expired
        ? `Time! ${correctCount}/${stepCount} steps in the right place`
        : won
          ? `Perfect rebuild — all ${stepCount} steps in order!`
          : `${correctCount}/${stepCount} steps right after ${MAX_CHECKS} tries`,
      explanations: missed,
    });
  };

  const { remaining, isUrgent } = useCountdown({
    seconds: pipelineGame.timeLimitSec,
    running: !finished,
    onExpire: () => finish(slots, slots.every((id, idx) => id === correctOrder[idx]), true),
  });

  const placeStep = (id: string) => {
    if (finished || checked) return;
    sfx.playTap();
    setSlots((prev) => {
      const next = [...prev];
      const emptyIdx = next.findIndex((s) => s === null);
      if (emptyIdx >= 0) next[emptyIdx] = id;
      return next;
    });
  };

  const removeSlot = (idx: number) => {
    if (finished || checked || lockedSlots[idx]) return;
    sfx.playTap();
    setSlots((prev) => {
      const next = [...prev];
      next[idx] = null;
      return next;
    });
  };

  const handleCheck = () => {
    if (finished || !allPlaced) return;
    const results = slots.map((id, idx) => id === correctOrder[idx]);
    const allCorrect = results.every(Boolean);
    setChecked(true);
    setChecksUsed((n) => n + 1);

    if (allCorrect) {
      sfx.playCorrect();
      window.setTimeout(() => finish(slots, true, false), 450);
      return;
    }

    sfx.playWrong();
    const nextLocked: Record<number, boolean> = { ...lockedSlots };
    const nextSlots = [...slots];
    results.forEach((ok, idx) => {
      if (ok) nextLocked[idx] = true;
      else nextSlots[idx] = null;
    });
    setLockedSlots(nextLocked);

    if (checksUsed + 1 >= MAX_CHECKS) {
      // Final attempt failed — reveal the true order as the answer key.
      setRevealed(true);
      setSlots([...correctOrder]);
      window.setTimeout(() => finish(correctOrder, false, false), 1400);
      return;
    }

    // Bounce wrong slots back to the tray and let the learner try again.
    window.setTimeout(() => {
      setSlots(nextSlots);
      setChecked(false);
    }, 700);
  };

  const traySteps = steps.filter((s) => !slots.includes(s.id));

  return (
    <div className="space-y-4">
      <ArcadeCard compact tone="mint">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <ArcadeBadge tone="ink">🔗 {pipelineGame.title}</ArcadeBadge>
            <p className="mt-1.5 text-xs sm:text-sm text-[#222]">{pipelineGame.payload.instructions}</p>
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

      {/* Shuffled step tray */}
      <ArcadeCard tone="white">
        <div className="font-mono text-[11px] font-extrabold uppercase text-[#555] mb-2">
          Shuffled pieces ({traySteps.length} left)
        </div>
        <div className="flex flex-wrap gap-2">
          {traySteps.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => placeStep(s.id)}
              disabled={checked && !revealed}
              className="rounded-xl border-2 border-[#111] bg-[#FFFDF5] px-3 py-2 text-xs sm:text-sm font-bold text-left cursor-pointer hover:bg-[#FFE866] transition shadow-[2px_2px_0_#111] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {s.text}
            </button>
          ))}
          {traySteps.length === 0 && (
            <p className="font-mono text-xs font-bold text-[#047857]">
              {revealed ? 'This is the true order below ↓' : 'All pieces placed — check your build!'}
            </p>
          )}
        </div>
      </ArcadeCard>

      {/* Ordered slots */}
      <ArcadeCard tone="yellow">
        <div className="font-mono text-[11px] font-extrabold uppercase text-[#333] mb-2.5">
          Your rebuilt pipeline
        </div>
        <div className="space-y-2">
          {slots.map((id, idx) => {
            const step = id ? stepById.get(id) : undefined;
            const isCorrect = id !== null && id === correctOrder[idx];
            const showResult = (checked || revealed) && id !== null;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => removeSlot(idx)}
                disabled={lockedSlots[idx] || finished || id === null || (checked && !revealed)}
                className={`flex w-full items-center gap-3 rounded-xl border-2 border-[#111] p-3 text-left transition ${
                  showResult
                    ? isCorrect
                      ? 'bg-[#A7F3D0]'
                      : 'bg-[#FFE1D9]'
                    : 'bg-white hover:bg-[#FFFDF5] cursor-pointer'
                } ${id === null ? 'border-dashed' : ''} disabled:cursor-default`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 border-[#111] bg-white font-mono text-xs font-extrabold">
                  {idx + 1}
                </span>
                <span className="flex-1 text-xs sm:text-sm font-bold">
                  {step?.text ?? <span className="text-[#777] font-mono text-[11px]">tap a piece to place it here</span>}
                </span>
                {showResult &&
                  (isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#047857]" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-[#B91C1C]" />
                  ))}
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold text-[#333]">
            Checks used: {checksUsed}/{MAX_CHECKS}
          </span>
          <ArcadeButton
            variant="coral"
            disabled={!allPlaced || checked || finished}
            onClick={handleCheck}
          >
            <RotateCcw className="h-4 w-4" />
            Check Order
          </ArcadeButton>
        </div>
      </ArcadeCard>
    </div>
  );
}

