import { AlertTriangle, CheckCircle2, Loader2, Mic, Sparkles, Square } from 'lucide-react';
import { useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { GAMIFICATION_RULES } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { sarvamApi } from '../../services/api/sarvamApi';
import type { SupportedLang, VoiceGradeResult } from '../../types';

interface VoiceFeynmanCardProps {
  topicTitle: string;
  feynmanPrompt: string;
  expectedConcepts: string[];
  language: SupportedLang;
  result: VoiceGradeResult | null;
  onGraded: (result: VoiceGradeResult) => void;
}

/**
 * 15–25s Voice "Teach It Back" Feynman Bonus Challenge powered by Sarvam Saaras v4 (codemix)
 * + Sarvam 105B conceptual grading.
 */
export function VoiceFeynmanCard({
  topicTitle,
  feynmanPrompt,
  expectedConcepts,
  language,
  result,
  onGraded,
}: VoiceFeynmanCardProps) {
  const ui = getUi(language);
  const [grading, setGrading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const recorder = useVoiceRecorder(async (blob) => {
    try {
      setApiError(null);
      setGrading(true);
      const graded = await sarvamApi.transcribeAndGradeVoice({
        audioBlob: blob,
        topicTitle,
        feynmanPrompt,
        expectedConcepts,
      });
      onGraded(graded);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Voice grading failed. Please try again.');
    } finally {
      setGrading(false);
    }
  });

  return (
    <ArcadeCard tone="lavender" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ArcadeBadge tone="ink">
          <Mic className="h-3.5 w-3.5" />
          {ui.voiceBonusBadge}
        </ArcadeBadge>
        <span className="font-mono text-[11px] font-bold">
          Saaras v4
        </span>
      </div>

      <div>
        <h3 className="font-display text-lg sm:text-xl font-extrabold">
          {ui.teachItBackTitle}
        </h3>
        <p className="mt-1.5 text-sm sm:text-base text-[#111] leading-relaxed">{feynmanPrompt}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {!recorder.recording ? (
          <ArcadeButton
            type="button"
            variant="coral"
            onClick={recorder.startRecording}
            disabled={grading}
          >
            {grading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {ui.transcribingGrading}
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                {result ? ui.reRecordVoice : ui.recordVoice}
              </>
            )}
          </ArcadeButton>
        ) : (
          <ArcadeButton type="button" variant="ink" onClick={recorder.stopRecording}>
            <Square className="h-4 w-4 fill-[#FF6B4A] text-[#FF6B4A]" />
            {ui.stopRecording} ({recorder.seconds}s / {recorder.maxSeconds}s)
          </ArcadeButton>
        )}

        {recorder.recording && (
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold text-[#B91C1C]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF6B4A] animate-ping" />
            {ui.listeningLive}
          </span>
        )}
      </div>

      {(recorder.error || apiError) && (
        <p className="rounded-lg border-2 border-[#111] bg-[#FFE1D9] px-3 py-2 text-xs font-bold">
          {recorder.error || apiError}
        </p>
      )}

      {/* Graded Result Box */}
      {result && (
        <div className="rounded-xl border-2 border-[#111] bg-white p-4 space-y-3 shadow-[3px_3px_0_#111]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 font-display text-base font-extrabold">
              {result.score >= GAMIFICATION_RULES.MIN_VOICE_SCORE_TO_PASS ? (
                <CheckCircle2 className="h-5 w-5 text-[#047857]" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-[#B45309]" />
              )}
              {ui.conceptualScore}: {result.score} / 10
            </div>
            <ArcadeBadge tone="mint">
              +
              {Math.min(
                GAMIFICATION_RULES.XP_VOICE_MAX,
                Math.round(result.score * GAMIFICATION_RULES.XP_VOICE_MULTIPLIER)
              )}{' '}
              XP
            </ArcadeBadge>
          </div>

          <div className="rounded-lg border border-[#111]/30 bg-[#FFFDF5] p-2.5 text-xs sm:text-sm italic text-[#333]">
            “{result.transcript}”
          </div>

          <p className="text-sm text-[#111] leading-relaxed">{result.feedback}</p>
          {result.score < GAMIFICATION_RULES.MIN_VOICE_SCORE_TO_PASS && (
            <p className="rounded-lg border-2 border-[#111] bg-[#FDE68A] px-3 py-2 text-xs font-bold">
              {ui.vfTryAgain(result.missingPoint)}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border-2 border-[#111] bg-[#A7F3D0]/60 p-2.5">
              <div className="font-mono font-extrabold uppercase text-[#047857] mb-0.5">
                ★ {ui.whatYouNailed}
              </div>
              <p className="font-medium">{result.strength}</p>
            </div>
            <div className="rounded-lg border-2 border-[#111] bg-[#FFE866]/70 p-2.5">
              <div className="font-mono font-extrabold uppercase mb-0.5 flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> {ui.levelUpTip}
              </div>
              <p className="font-medium">{result.missingPoint}</p>
            </div>
          </div>
        </div>
      )}
    </ArcadeCard>
  );
}
