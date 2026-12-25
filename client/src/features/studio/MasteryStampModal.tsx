import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, Home, Zap } from 'lucide-react';
import { useEffect } from 'react';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeModal } from '../../components/ui/ArcadeModal';
import { getUi } from '../../config/i18n';
import type { MasteryCompletionResult, SupportedLang } from '../../types';

interface MasteryStampModalProps {
  open: boolean;
  topicTitle: string;
  language: SupportedLang;
  result: MasteryCompletionResult | null;
  relatedTopics: string[];
  canonicalRelatedTopics: string[];
  onClose: () => void;
  onGoHome: () => void;
  onSelectTopic: (title: string) => void;
}

/**
 * Celebratory ★ MASTERED ★ rubber-stamp modal with confetti, XP award,
 * updated daily streak, and one-tap next topic recommendations.
 */
export function MasteryStampModal({
  open,
  topicTitle,
  language,
  result,
  relatedTopics,
  canonicalRelatedTopics,
  onClose,
  onGoHome,
  onSelectTopic,
}: MasteryStampModalProps) {
  const ui = getUi(language);
  useEffect(() => {
    if (open && result?.passed) {
      confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#FFE866', '#FF6B4A', '#A7F3D0', '#DDD6FE'],
      });
    }
  }, [open, result?.passed]);

  if (!result) return null;

  return (
    <ArcadeModal open={open} onClose={onClose}>
      <div className="text-center space-y-5">
        {result.passed ? (
          <motion.div
            initial={{ scale: 2.2, rotate: -18, opacity: 0 }}
            animate={{ scale: 1, rotate: -6, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="mx-auto inline-block rounded-2xl border-[3px] border-[#047857] bg-[#A7F3D0] px-6 py-3 font-mono text-2xl sm:text-3xl font-extrabold tracking-wider text-[#047857] shadow-[4px_4px_0_#111]"
          >
            ★ MASTERED ★
          </motion.div>
        ) : (
          <div className="mx-auto inline-block rounded-2xl border-[3px] border-[#111] bg-[#FFE866] px-5 py-2.5 font-mono text-xl font-extrabold">
            KEEP SPARKING!
          </div>
        )}

        <div>
          <h3 className="font-display text-2xl sm:text-3xl font-extrabold">{topicTitle}</h3>
          <p className="mt-1 text-sm text-[#444]">
            {result.passed ? ui.stampedPermanently : ui.keepSparkingHint}
          </p>
        </div>

        {/* XP + Streak Rewards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border-2 border-[#111] bg-[#FFE866] p-3 shadow-[3px_3px_0_#111]">
            <div className="flex items-center justify-center gap-1 font-display text-2xl font-extrabold">
              <Zap className="h-5 w-5 fill-[#FF6B4A]" />+{result.xpEarned} XP
            </div>
            <div className="font-mono text-[10px] font-bold uppercase text-[#333]">
              {ui.totalXp}: {result.user.totalXp} XP
            </div>
          </div>

          <div className="rounded-xl border-2 border-[#111] bg-[#FFE1D9] p-3 shadow-[3px_3px_0_#111]">
            <div className="flex items-center justify-center gap-1 font-display text-2xl font-extrabold">
              <Flame className="h-5 w-5 text-[#FF6B4A] fill-[#FF6B4A]" />
              {result.user.streakCount} {ui.days}
            </div>
            <div className="font-mono text-[10px] font-bold uppercase text-[#333]">
              {ui.streak}
            </div>
          </div>
        </div>

        {/* Suggested Next Topics */}
        {relatedTopics.length > 0 && (
          <div className="text-left rounded-xl border-2 border-[#111] bg-white p-3.5">
            <div className="font-mono text-[11px] font-extrabold uppercase text-[#555] mb-2">
              {ui.keepMomentum}
            </div>
            <div className="flex flex-col gap-2">
              {relatedTopics.slice(0, 3).map((rel, idx) => (
                <button
                  key={`${canonicalRelatedTopics[idx] || rel}-${idx}`}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTopic(canonicalRelatedTopics[idx] || rel);
                  }}
                  className="flex items-center justify-between rounded-xl border-2 border-[#111] bg-[#FFFDF5] px-3 py-2 text-sm font-bold cursor-pointer hover:bg-[#FFE866]"
                >
                  <span>{rel}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        )}

        <ArcadeButton variant="ink" fullWidth onClick={onGoHome}>
          <Home className="h-4 w-4" />
          {ui.backToHomeHub}
        </ArcadeButton>
      </div>
    </ArcadeModal>
  );
}
