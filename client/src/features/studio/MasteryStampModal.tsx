import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Download,
  Flame,
  Home,
  Loader2,
  RotateCcw,
  Sparkles,
  Unlock,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeModal } from '../../components/ui/ArcadeModal';
import { StampSeal } from '../../components/ui/StampSeal';
import { getUi } from '../../config/i18n';
import { useApp } from '../../context/AppContext';
import { progressApi } from '../../services/api/progressApi';
import { topicApi } from '../../services/api/topicApi';
import type {
  LearningStyle,
  MasteryCompletionResult,
  SupportedLang,
  UserProgress,
  ZinePage,
} from '../../types';
import { exportZinePng } from '../../utils/exportZinePng';
import { ZinePageView } from './zine/ZinePageView';

interface MasteryStampModalProps {
  open: boolean;
  topicSlug: string;
  canonicalTopicTitle: string;
  topicTitle: string;
  style: LearningStyle;
  language: SupportedLang;
  result: MasteryCompletionResult | null;
  relatedTopics: string[];
  canonicalRelatedTopics: string[];
  initialZine?: ZinePage;
  initialZineCollected?: boolean;
  onZineCollected?: (progress: UserProgress) => void;
  onClose: () => void;
  onGoHome: () => void;
  onSelectTopic: (title: string) => void;
}

/**
 * Celebratory Mastery Seal modal with confetti, XP/Streak award, unlocked next Learning Path
 * module handoff, and Study Zine comic page mint/export/collect.
 */
export function MasteryStampModal({
  open,
  topicSlug,
  canonicalTopicTitle,
  topicTitle,
  style,
  language,
  result,
  relatedTopics,
  canonicalRelatedTopics,
  initialZine,
  initialZineCollected = false,
  onZineCollected,
  onClose,
  onGoHome,
  onSelectTopic,
}: MasteryStampModalProps) {
  const { user, dashboard, refreshDashboard, showToast } = useApp();
  const ui = getUi(language);

  const [zine, setZine] = useState<ZinePage | null>(initialZine ?? null);
  const [minting, setMinting] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [collected, setCollected] = useState(initialZineCollected);

  useEffect(() => {
    setZine(initialZine ?? null);
    setCollected(initialZineCollected);
  }, [topicSlug, initialZine, initialZineCollected]);

  useEffect(() => {
    if (open && result?.passed) {
      confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#FFE866', '#FF6B4A', '#A7F3D0', '#DDD6FE'],
        disableForReducedMotion: true,
      });
    }
  }, [open, result?.passed]);

  // Identify the next unlocked module on the learner's active Learning Path
  const nextTrackModule = useMemo(() => {
    const modules = dashboard?.learningPath?.modules ?? [];
    const currentIdx = modules.findIndex((m) => m.slug === topicSlug);
    if (currentIdx >= 0 && currentIdx + 1 < modules.length) {
      return modules[currentIdx + 1];
    }
    return dashboard?.learningPath?.activeModule?.slug !== topicSlug
      ? dashboard?.learningPath?.activeModule ?? null
      : null;
  }, [dashboard?.learningPath, topicSlug]);

  if (!result) return null;

  const handleMintZine = async () => {
    if (!user || minting) return;
    try {
      setMinting(true);
      const { zine: minted } = await topicApi.getZine({
        userId: user.id,
        topicTitle: canonicalTopicTitle,
        style,
      });
      setZine(minted);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not mint comic page', 'error');
    } finally {
      setMinting(false);
    }
  };

  const handleCollectZine = async () => {
    if (!user || collecting || collected) return;
    try {
      setCollecting(true);
      const { progress } = await progressApi.collectZine({
        userId: user.id,
        topicSlug,
        topicTitle: canonicalTopicTitle,
      });
      setCollected(true);
      onZineCollected?.(progress);
      void refreshDashboard(user.id);
      showToast('Comic page collected into your Study Zine!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not collect zine page', 'error');
    } finally {
      setCollecting(false);
    }
  };

  return (
    <ArcadeModal
      open={open}
      onClose={onClose}
      maxWidthClass={zine ? 'sm:max-w-2xl' : 'sm:max-w-lg'}
      footer={
        <div className="flex flex-col sm:flex-row gap-2">
          <ArcadeButton variant="white" onClick={onGoHome} className="sm:w-auto">
            <Home className="h-4 w-4" />
            {ui.backToHomeHub}
          </ArcadeButton>

          {!result.passed && (
            <ArcadeButton variant="coral" fullWidth onClick={onClose}>
              <RotateCcw className="h-4 w-4" />
              Review &amp; retry
            </ArcadeButton>
          )}

          {result.passed && nextTrackModule && (
            <ArcadeButton
              variant="coral"
              fullWidth
              onClick={() => {
                onClose();
                onSelectTopic(nextTrackModule.title);
              }}
            >
              <Unlock className="h-4 w-4" />
              Continue: Module 0{nextTrackModule.order} · {nextTrackModule.title}
              <ArrowRight className="h-4 w-4" />
            </ArcadeButton>
          )}
        </div>
      }
    >
      <div className="text-center space-y-5">
        {/* Circular Rubber Mastery Seal Slam */}
        {result.passed ? (
          <motion.div
            initial={{ scale: 2.0, rotate: -22, opacity: 0 }}
            animate={{ scale: 1, rotate: -4, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 250, damping: 16 }}
            className="flex justify-center pt-1"
          >
            <StampSeal
              title={topicTitle}
              xpEarned={result.xpEarned}
              mcqLabel={
                result.progress.mcqScore !== null
                  ? `${result.progress.mcqScore}/${result.progress.mcqTotal}`
                  : undefined
              }
              voiceScore={result.progress.voiceScore}
              zineCollected={collected}
              size="lg"
            />
          </motion.div>
        ) : (
          <div className="mx-auto inline-block rounded-2xl border-[3px] border-[#111] bg-[#FFE866] px-5 py-2.5 font-mono text-xl font-extrabold">
            KEEP SPARKING!
          </div>
        )}

        <div>
          <h3 className="font-display text-2xl font-extrabold">
            {result.passed ? 'Seal Stamped to Your Passport!' : topicTitle}
          </h3>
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
              {result.streakIncremented
                ? 'Daily Spark · +1 Streak!'
                : result.isDailySpark
                  ? 'Daily Spark Complete'
                  : 'Complete Daily Spark for Streak'}
            </div>
          </div>
        </div>

        {/* Study Zine Comic Minting */}
        {result.passed && (
          <div className="text-left space-y-3">
            {!zine ? (
              <ArcadeButton
                type="button"
                variant="lavender"
                fullWidth
                disabled={minting}
                onClick={() => void handleMintZine()}
              >
                {minting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Minting Your 4-Panel Comic Page...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    🖼 Mint Your Comic Page
                  </>
                )}
              </ArcadeButton>
            ) : (
              <div className="space-y-3">
                <ZinePageView topicTitle={topicTitle} zine={zine} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <ArcadeButton
                    type="button"
                    variant="yellow"
                    fullWidth
                    onClick={() => {
                      exportZinePng(canonicalTopicTitle, zine);
                      showToast('Study Zine PNG downloaded!', 'success');
                    }}
                  >
                    <Download className="h-4 w-4" />
                    ⬇ Download PNG
                  </ArcadeButton>
                  <ArcadeButton
                    type="button"
                    variant={collected ? 'mint' : 'coral'}
                    fullWidth
                    disabled={collecting || collected}
                    onClick={() => void handleCollectZine()}
                  >
                    {collected ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Collected in Zine!
                      </>
                    ) : collecting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Collecting...
                      </>
                    ) : (
                      <>
                        <BookMarked className="h-4 w-4" />
                        📥 Collect to Zine
                      </>
                    )}
                  </ArcadeButton>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Fallback Side Topics if no next track module */}
        {result.passed && !nextTrackModule && relatedTopics.length > 0 && (
          <div className="text-left rounded-xl border-2 border-[#111] bg-white p-3.5">
            <div className="font-mono text-[11px] font-extrabold uppercase text-[#555] mb-2">
              {ui.keepMomentum}
            </div>
            <div className="flex flex-col gap-2">
              {relatedTopics.slice(0, 2).map((rel, idx) => (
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
      </div>
    </ArcadeModal>
  );
}
