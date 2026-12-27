import { Flame, LogOut, XCircle } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArcadeBadge } from '../../../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../../../components/ui/ArcadeCard';
import type { TopicGame } from '../../../../types';
import type { ArcadeGameProps, GameExplanationRow } from '../arcadeTypes';

type MythGame = Extract<TopicGame, { format: 'myth-buster' }>;

interface AnsweredStatement {
  claim: string;
  pickedTrue: boolean;
  isTrue: boolean;
  explanation: string;
}

/**
 * Myth Buster: rapid-fire FACT or CAP on one statement at a time with a
 * combo streak counter. Each answer instantly explains the real fact.
 */
export function MythBusterGame({ game, sfx, onFinish, onQuit }: ArcadeGameProps) {
  const mythGame = game as MythGame;
  const { statements } = mythGame.payload;

  const [idx, setIdx] = useState(0);
  const [answered, setAnswered] = useState<AnsweredStatement[]>([]);
  const [lastPick, setLastPick] = useState<boolean | null>(null);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = statements[idx];
  const correctCount = answered.filter((a) => a.pickedTrue === a.isTrue).length;

  const finish = (finalAnswered: AnsweredStatement[]) => {
    if (finished) return;
    setFinished(true);
    const correct = finalAnswered.filter((a) => a.pickedTrue === a.isTrue).length;
    const total = statements.length;
    const won = correct >= Math.ceil(total * 0.6);
    if (won) sfx.playWin();

    const explanations: GameExplanationRow[] = finalAnswered
      .filter((a) => a.pickedTrue !== a.isTrue)
      .map((a) => ({
        label: a.claim,
        text: a.explanation,
        correct: false,
      }));

    onFinish({
      won,
      scoreText: `${correct}/${total} busted right · best combo ×${bestCombo}`,
      explanations,
    });
  };

  const handleAnswer = (pickedTrue: boolean) => {
    if (finished || lastPick !== null) return;
    sfx.playTap();

    const isCorrect = pickedTrue === current.isTrue;
    const record: AnsweredStatement = {
      claim: current.claim,
      pickedTrue,
      isTrue: current.isTrue,
      explanation: current.explanation,
    };
    const nextAnswered = [...answered, record];
    setAnswered(nextAnswered);
    setLastPick(pickedTrue);

    if (isCorrect) {
      sfx.playCorrect();
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
    } else {
      sfx.playWrong();
      setCombo(0);
    }
  };

  const handleNext = () => {
    if (finished) return;
    sfx.playTap();
    setLastPick(null);
    if (idx + 1 >= statements.length) {
      finish(answered);
    } else {
      setIdx((i) => i + 1);
    }
  };

  const lastWasCorrect = lastPick !== null && answered[answered.length - 1]?.pickedTrue === answered[answered.length - 1]?.isTrue;

  return (
    <div className="space-y-4">
      {/* Header */}
      <ArcadeCard compact tone="coral">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <ArcadeBadge tone="ink">⚡ {mythGame.title}</ArcadeBadge>
            <p className="mt-1.5 text-xs sm:text-sm text-[#222]">{mythGame.payload.instructions}</p>
          </div>
          <div className="flex items-center gap-2">
            {combo > 1 && (
              <motion.span
                key={combo}
                initial={{ scale: 1.4 }}
                animate={{ scale: 1 }}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-[#111] bg-[#FFE866] px-2.5 py-1.5 font-mono text-xs font-extrabold shadow-[2px_2px_0_#111]"
              >
                <Flame className="h-4 w-4 text-[#FF6B4A] fill-[#FF6B4A]" />
                ×{combo} combo
              </motion.span>
            )}
            <span className="rounded-xl border-2 border-[#111] bg-white px-3 py-1.5 font-mono text-sm font-extrabold shadow-[2px_2px_0_#111]">
              {idx + 1}/{statements.length}
            </span>
            <ArcadeButton variant="white" onClick={onQuit} className="!px-2.5 !py-1.5 text-xs">
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </ArcadeButton>
          </div>
        </div>
      </ArcadeCard>

      {/* The Claim */}
      <ArcadeCard tone="white">
        <div className="font-mono text-[11px] font-extrabold uppercase text-[#555] mb-2">
          Statement {idx + 1} — judge it
        </div>
        <motion.p
          key={idx}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          className="font-display text-lg sm:text-2xl font-extrabold leading-snug"
        >
          “{current.claim}”
        </motion.p>

        {/* FACT / CAP buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <ArcadeButton
            variant="mint"
            disabled={lastPick !== null || finished}
            onClick={() => handleAnswer(true)}
            className="py-3 text-base"
          >
            ✓ FACT
          </ArcadeButton>
          <ArcadeButton
            variant="coral"
            disabled={lastPick !== null || finished}
            onClick={() => handleAnswer(false)}
            className="py-3 text-base"
          >
            <XCircle className="h-5 w-5" />
            CAP!
          </ArcadeButton>
        </div>

        {/* Verdict + explanation */}
        {lastPick !== null && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-4 rounded-xl border-2 border-[#111] p-3.5 ${
              lastWasCorrect ? 'bg-[#A7F3D0]' : 'bg-[#FFE1D9]'
            }`}
          >
            <div className="font-mono text-xs font-extrabold uppercase">
              {lastWasCorrect ? 'Nailed it! 🔥' : current.isTrue ? 'Actually a FACT ✅' : 'Actually a myth 🤯'}
            </div>
            <p className="mt-1 text-sm leading-snug text-[#111]">{current.explanation}</p>
            <ArcadeButton
              variant="ink"
              fullWidth
              className="mt-3"
              onClick={handleNext}
            >
              {idx + 1 >= statements.length ? 'See My Score →' : 'Next Statement →'}
            </ArcadeButton>
          </motion.div>
        )}
      </ArcadeCard>

      {/* Progress dots */}
      <div className="flex justify-center gap-1.5 flex-wrap">
        {statements.map((_s, i) => {
          const record = answered[i];
          return (
            <span
              key={i}
              className={`h-2.5 w-2.5 rounded-full border-2 border-[#111] ${
                record
                  ? record.pickedTrue === record.isTrue
                    ? 'bg-[#047857]'
                    : 'bg-[#B91C1C]'
                  : i === idx
                    ? 'bg-[#FFE866]'
                    : 'bg-white'
              }`}
            />
          );
        })}
      </div>
      <p className="text-center font-mono text-[11px] font-bold text-[#555]">
        Correct so far: {correctCount}/{answered.length}
      </p>
    </div>
  );
}

