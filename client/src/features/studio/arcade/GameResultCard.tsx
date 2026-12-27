import { ArrowLeft, CheckCircle2, RotateCcw, Trophy, XCircle, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { ArcadeBadge } from '../../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../../components/ui/ArcadeCard';

/** One "why" line shown on a finished game's result card. */
export interface GameExplanation {
  label: string;
  text: string;
  correct: boolean;
}

interface GameResultCardProps {
  cabinetLabel: string;
  won: boolean;
  scoreText: string;
  xpEarned: number;
  alreadyCleared: boolean;
  saveFailed?: boolean;
  explanations: GameExplanation[];
  onRetry: () => void;
  onPlayAnother: () => void;
  onOpenQuiz: () => void;
}

/**
 * Shared end-of-cabinet result card: win/loss banner, score, one-time XP
 * badge, per-item "why" explanations (so every cabinet teaches), and the
 * next-move actions (another cabinet vs Mastery Quiz).
 */
export function GameResultCard({
  cabinetLabel,
  won,
  scoreText,
  xpEarned,
  alreadyCleared,
  saveFailed,
  explanations,
  onRetry,
  onPlayAnother,
  onOpenQuiz,
}: GameResultCardProps) {
  return (
    <div className="space-y-4">
      <ArcadeCard tone={won ? 'mint' : 'coral'} className="text-center space-y-3">
        <motion.div
          initial={{ scale: 1.8, rotate: -12, opacity: 0 }}
          animate={{ scale: 1, rotate: won ? -4 : 3, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className={`mx-auto inline-block rounded-2xl border-[3px] px-5 py-2.5 font-mono text-xl sm:text-2xl font-extrabold tracking-wider shadow-[4px_4px_0_#111] ${
            won ? 'border-[#047857] bg-white text-[#047857]' : 'border-[#111] bg-[#FFE866] text-[#111]'
          }`}
        >
          {won ? '★ CLEARED ★' : 'SO CLOSE!'}
        </motion.div>
        <div>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold">{cabinetLabel}</h3>
          <p className="mt-1 font-mono text-sm font-bold text-[#333]">{scoreText}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {saveFailed ? (
            <ArcadeBadge tone="coral">Couldn’t save progress — XP not saved. Retry when you’re online.</ArcadeBadge>
          ) : xpEarned > 0 ? (
            <ArcadeBadge tone="yellow">
              <Zap className="h-3.5 w-3.5 fill-[#FF6B4A]" />+{xpEarned} XP banked!
            </ArcadeBadge>
          ) : won ? (
            <ArcadeBadge tone="white">Already cleared — replay for glory</ArcadeBadge>
          ) : (
            <ArcadeBadge tone="white">Retry to claim +15 XP</ArcadeBadge>
          )}
          {alreadyCleared && won && <ArcadeBadge tone="mint">One-time XP already claimed</ArcadeBadge>}
        </div>
      </ArcadeCard>

      {explanations.length > 0 && (
        <ArcadeCard tone="white">
          <div className="font-mono text-[11px] font-extrabold uppercase text-[#555] mb-2.5">
            <Trophy className="mr-1 inline h-3.5 w-3.5 text-[#FF6B4A]" />
            The why behind every card
          </div>
          <ul className="space-y-2.5">
            {explanations.map((exp, idx) => (
              <li key={idx} className="flex items-start gap-2 rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-2.5">
                {exp.correct ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                )}
                <div className="text-xs sm:text-sm leading-snug">
                  <span className="font-bold">{exp.label}: </span>
                  <span className="text-[#333]">{exp.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </ArcadeCard>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <ArcadeButton variant="white" onClick={onRetry}>
          <RotateCcw className="h-4 w-4" />
          Retry this game
        </ArcadeButton>
        <ArcadeButton variant="white" onClick={onPlayAnother}>
          <ArrowLeft className="h-4 w-4" />
          Play Another Cabinet
        </ArcadeButton>
        <ArcadeButton variant="coral" onClick={onOpenQuiz}>
          <Trophy className="h-4 w-4" />
          Take Mastery Quiz →
        </ArcadeButton>
      </div>
    </div>
  );
}
