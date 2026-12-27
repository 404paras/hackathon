import { CheckCircle2, Gamepad2, Play, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ArcadeBadge } from '../../../components/ui/ArcadeBadge';
import { ArcadeCard } from '../../../components/ui/ArcadeCard';
import { LoadingBlock } from '../../../components/ui/LoadingBlock';
import { GAME_FORMATS, GAMIFICATION_RULES } from '../../../config/constants';
import { useApp } from '../../../context/AppContext';
import { useGameSfx } from '../../../hooks/useGameSfx';
import { progressApi } from '../../../services/api/progressApi';
import { topicApi } from '../../../services/api/topicApi';
import type { GameFormat, LearningStyle, TopicGame, UserProgress } from '../../../types';
import type { ArcadeGameResult } from './arcadeTypes';
import { GameResultCard } from './GameResultCard';
import { ClozeBlitzGame } from './games/ClozeBlitzGame';
import { MemoryPairsGame } from './games/MemoryPairsGame';
import { MythBusterGame } from './games/MythBusterGame';
import { PipelineBuilderGame } from './games/PipelineBuilderGame';
import { SortRushGame } from './games/SortRushGame';

interface ArcadeFloorViewProps {
  topicSlug: string;
  topicTitle: string;
  displayTopicTitle?: string;
  style: LearningStyle;
  initialGames?: Partial<Record<GameFormat, TopicGame>>;
  clearedFormats: GameFormat[];
  onProgressUpdated: (progress: UserProgress) => void;
  onOpenQuiz: () => void;
}

interface CompletedState {
  format: GameFormat;
  label: string;
  result: ArcadeGameResult;
  xpEarned: number;
  alreadyCleared: boolean;
  /** The progress call failed, so any XP from this run was NOT saved. */
  saveFailed: boolean;
}

/**
 * BrainArcade Floor: orchestrates the 5 playable mini-game cabinets per topic.
 * Lazily fetches & caches each cabinet from `/api/topics/game`, owns Web Audio SFX,
 * renders the active cabinet or `GameResultCard`, and banks one-time XP via
 * `/api/progress/game-complete`.
 */
export function ArcadeFloorView({
  topicSlug,
  topicTitle,
  displayTopicTitle,
  style,
  initialGames,
  clearedFormats,
  onProgressUpdated,
  onOpenQuiz,
}: ArcadeFloorViewProps) {
  const { user, setSessionUser, refreshDashboard, showToast } = useApp();
  const sfx = useGameSfx();

  const [activeFormat, setActiveFormat] = useState<GameFormat | null>(null);
  const [activeGame, setActiveGame] = useState<TopicGame | null>(null);
  const [loadingFormat, setLoadingFormat] = useState<GameFormat | null>(null);
  const [completed, setCompleted] = useState<CompletedState | null>(null);
  const [localCleared, setLocalCleared] = useState<GameFormat[]>(clearedFormats);

  const cacheRef = useRef<Map<string, TopicGame>>(new Map());

  // Sync cleared formats & pre-cached cabinets when topic changes
  useEffect(() => {
    setLocalCleared(clearedFormats);
  }, [clearedFormats]);

  useEffect(() => {
    setActiveFormat(null);
    setActiveGame(null);
    setCompleted(null);
    if (initialGames) {
      (Object.entries(initialGames) as [GameFormat, TopicGame | undefined][]).forEach(([fmt, g]) => {
        if (g) cacheRef.current.set(`${topicSlug}::${style}::${fmt}`, g);
      });
    }
  }, [topicSlug, style, initialGames]);

  const handleLaunchCabinet = async (format: GameFormat) => {
    if (!user) return;
    sfx.playTap();
    setCompleted(null);

    const cacheKey = `${topicSlug}::${style}::${format}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setActiveFormat(format);
      setActiveGame(cached);
      return;
    }

    try {
      setLoadingFormat(format);
      const { game } = await topicApi.getGame({
        userId: user.id,
        topicTitle,
        style,
        format,
      });
      cacheRef.current.set(cacheKey, game);
      setActiveFormat(format);
      setActiveGame(game);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not boot this arcade cabinet. Try again!',
        'error'
      );
    } finally {
      setLoadingFormat(null);
    }
  };

  const handleFinishGame = async (result: ArcadeGameResult) => {
    if (!user || !activeFormat) return;
    const meta = GAME_FORMATS.find((f) => f.id === activeFormat);
    const wasAlreadyCleared = localCleared.includes(activeFormat);

    let xpEarned = 0;
    let alreadyCleared = wasAlreadyCleared;
    let saveFailed = false;

    try {
      const resp = await progressApi.completeGame({
        userId: user.id,
        topicSlug,
        topicTitle,
        format: activeFormat,
        won: result.won,
      });
      xpEarned = resp.xpEarned;
      alreadyCleared = resp.alreadyCleared;
      setSessionUser(resp.user);
      onProgressUpdated(resp.progress);
      if (resp.progress.gamesPlayed) {
        setLocalCleared(resp.progress.gamesPlayed);
      }
      if (xpEarned > 0) {
        showToast(`★ ${meta?.label ?? 'Cabinet'} cleared! +${xpEarned} XP`, 'success');
        void refreshDashboard(user.id);
      }
    } catch {
      // Non-fatal: still show the result card, but say the progress wasn't saved
      saveFailed = true;
    }

    setCompleted({
      format: activeFormat,
      label: meta ? `${meta.emoji} ${meta.label}` : activeFormat,
      result,
      xpEarned,
      alreadyCleared,
      saveFailed,
    });
    setActiveGame(null);
  };

  const handleBackToFloor = () => {
    sfx.playTap();
    setActiveFormat(null);
    setActiveGame(null);
    setCompleted(null);
  };

  if (loadingFormat) {
    const meta = GAME_FORMATS.find((f) => f.id === loadingFormat);
    return (
      <LoadingBlock
        title={`Booting ${meta?.emoji ?? '🕹️'} ${meta?.label ?? 'Cabinet'}...`}
        subtitle={`Sarvam 105B is crafting a playable ${meta?.label ?? 'mini-game'} for “${displayTopicTitle || topicTitle}”.`}
      />
    );
  }

  if (completed) {
    return (
      <GameResultCard
        cabinetLabel={completed.label}
        won={completed.result.won}
        scoreText={completed.result.scoreText}
        xpEarned={completed.xpEarned}
        alreadyCleared={completed.alreadyCleared}
        saveFailed={completed.saveFailed}
        explanations={completed.result.explanations}
        onRetry={() => void handleLaunchCabinet(completed.format)}
        onPlayAnother={handleBackToFloor}
        onOpenQuiz={onOpenQuiz}
      />
    );
  }

  if (activeGame) {
    const sfxActions = {
      playTap: sfx.playTap,
      playCorrect: sfx.playCorrect,
      playWrong: sfx.playWrong,
      playWin: sfx.playWin,
    };

    const sharedProps = {
      game: activeGame,
      sfx: sfxActions,
      onFinish: (res: ArcadeGameResult) => void handleFinishGame(res),
      onQuit: handleBackToFloor,
    };

    return (
      <div className="space-y-3">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={sfx.toggleMute}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111] bg-white px-3 py-1.5 font-mono text-xs font-bold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866]"
          >
            {sfx.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {sfx.muted ? 'SFX Off' : 'SFX On'}
          </button>
        </div>

        {activeGame.format === 'sort-rush' && <SortRushGame {...sharedProps} />}
        {activeGame.format === 'pipeline-builder' && <PipelineBuilderGame {...sharedProps} />}
        {activeGame.format === 'myth-buster' && <MythBusterGame {...sharedProps} />}
        {activeGame.format === 'cloze-blitz' && <ClozeBlitzGame {...sharedProps} />}
        {activeGame.format === 'memory-pairs' && <MemoryPairsGame {...sharedProps} />}
      </div>
    );
  }

  const clearedCount = localCleared.length;

  return (
    <div className="space-y-5">
      {/* Arcade Floor Header */}
      <ArcadeCard compact tone="yellow">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ArcadeBadge tone="ink">
                <Gamepad2 className="h-3.5 w-3.5" />
                BrainArcade Floor
              </ArcadeBadge>
              <ArcadeBadge tone="white">
                <Zap className="h-3 w-3 fill-[#FF6B4A]" />+{GAMIFICATION_RULES.XP_GAME_WIN} XP / cabinet
              </ArcadeBadge>
            </div>
            <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold">
              Play “{displayTopicTitle || topicTitle}”
            </h2>
            <p className="text-xs sm:text-sm text-[#222]">
              Pick any of the 5 playable cabinets below to lock the concept into muscle memory.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-xl border-2 border-[#111] bg-white px-3 py-1.5 font-mono text-xs font-extrabold shadow-[2px_2px_0_#111]">
              {clearedCount}/{GAME_FORMATS.length} Cleared
            </span>
            <button
              type="button"
              onClick={sfx.toggleMute}
              title={sfx.muted ? 'Enable arcade SFX' : 'Mute arcade SFX'}
              aria-label={sfx.muted ? 'Enable arcade SFX' : 'Mute arcade SFX'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111] bg-white cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#A7F3D0]"
            >
              {sfx.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </ArcadeCard>

      {/* 5 Playable Cabinets Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {GAME_FORMATS.map((cabinet) => {
          const isCleared = localCleared.includes(cabinet.id);
          const isCached = cacheRef.current.has(`${topicSlug}::${style}::${cabinet.id}`);
          const toneBg =
            cabinet.tone === 'yellow'
              ? 'bg-[#FFE866]'
              : cabinet.tone === 'mint'
                ? 'bg-[#A7F3D0]'
                : cabinet.tone === 'coral'
                  ? 'bg-[#FFE1D9]'
                  : cabinet.tone === 'lavender'
                    ? 'bg-[#DDD6FE]'
                    : 'bg-white';

          return (
            <button
              key={cabinet.id}
              type="button"
              onClick={() => void handleLaunchCabinet(cabinet.id)}
              className={`group flex flex-col justify-between rounded-2xl border-[2.5px] border-[#111] p-4 text-left cursor-pointer transition shadow-[4px_4px_0_#111] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#111] ${toneBg}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-2xl leading-none" aria-hidden="true">
                    {cabinet.emoji}
                  </span>
                  {isCleared ? (
                    <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#047857] bg-white px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#047857]">
                      <CheckCircle2 className="h-3 w-3" /> CLEARED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#111] bg-white px-2 py-0.5 font-mono text-[10px] font-extrabold">
                      <Sparkles className="h-3 w-3 text-[#FF6B4A]" /> NEW
                    </span>
                  )}
                </div>

                <h3 className="font-display text-lg font-extrabold leading-tight">
                  {cabinet.label}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#222] leading-snug">
                  {cabinet.tagline}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t-2 border-[#111]/15 pt-2.5 font-mono text-[11px] font-extrabold">
                <span>
                  {isCleared
                    ? 'Replay cabinet'
                    : `+${GAMIFICATION_RULES.XP_GAME_WIN} XP${isCached ? ' · Instant' : ''}`}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#111] bg-[#111] px-2.5 py-1 text-white group-hover:bg-[#FF6B4A] group-hover:text-[#111] transition">
                  <Play className="h-3 w-3 fill-current" />
                  Play
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
