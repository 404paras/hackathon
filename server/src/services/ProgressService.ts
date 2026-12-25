import { GAMIFICATION_CONFIG, getMinMcqToPass } from '../config/constants.js';
import type { IProgressRepository, IUserRepository } from '../repositories/interfaces.js';
import type { GameFormat, IUser, IUserProgress } from '../types/domain.js';
import { AppError } from '../utils/AppError.js';
import { getTodayDateString, isYesterday } from '../utils/date.js';
import { toSlug } from '../utils/slug.js';

/**
 * Evaluates Mastery Quiz results, computes XP awards, updates Daily Streaks,
 * and tracks one-time arcade cabinet bonuses & Study Zine collections (SRP + OCP).
 */
export class ProgressService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly progressRepo: IProgressRepository
  ) {}

  /**
   * Record a finished mini-game attempt. Winning a cabinet awards a one-time
   * XP bonus per (user, topic, format); replays never double-award. Games do
   * NOT touch streaks or mastery status — the Mastery Quiz keeps that meaning.
   */
  async completeGame(params: {
    userId: string;
    topicSlug: string;
    topicTitle: string;
    format: GameFormat;
    won: boolean;
  }): Promise<{
    xpEarned: number;
    alreadyCleared: boolean;
    user: IUser;
    progress: IUserProgress;
  }> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');

    const existing = await this.progressRepo.findOne(user.id, params.topicSlug);
    const alreadyCleared = existing?.gamesPlayed?.includes(params.format) ?? false;
    const awardXp = params.won && !alreadyCleared;
    const xpEarned = awardXp ? GAMIFICATION_CONFIG.XP_GAME_COMPLETE : 0;

    // Only mark a format as "cleared" when the one-time XP has been claimed.
    const gamesPlayed = Array.from(
      new Set([...(existing?.gamesPlayed ?? []), ...(awardXp ? [params.format] : [])])
    );

    const updatedUser =
      (await this.userRepo.updateById(user.id, { totalXp: user.totalXp + xpEarned })) ?? user;

    const progress = await this.progressRepo.upsert(user.id, params.topicSlug, {
      topicTitle: existing?.topicTitle ?? params.topicTitle,
      status: existing?.status ?? 'brief_viewed',
      mcqScore: existing?.mcqScore ?? null,
      mcqTotal: existing?.mcqTotal ?? 3,
      voiceScore: existing?.voiceScore ?? null,
      voiceTranscript: existing?.voiceTranscript ?? null,
      voiceFeedback: existing?.voiceFeedback ?? null,
      xpEarned: (existing?.xpEarned ?? 0) + xpEarned,
      masteredAt: existing?.masteredAt ?? null,
      gamesPlayed,
      zineCollected: existing?.zineCollected ?? false,
    });

    return { xpEarned, alreadyCleared, user: updatedUser, progress };
  }

  /**
   * Mark a mastered topic's comic page as collected into the learner's Study
   * Zine. Idempotent — collecting twice is a no-op.
   */
  async collectZine(params: {
    userId: string;
    topicSlug: string;
    topicTitle: string;
  }): Promise<{ progress: IUserProgress }> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');

    const existing = await this.progressRepo.findOne(user.id, params.topicSlug);
    if (existing?.zineCollected && existing) return { progress: existing };

    const progress = await this.progressRepo.upsert(user.id, params.topicSlug, {
      topicTitle: existing?.topicTitle ?? params.topicTitle,
      status: existing?.status ?? 'brief_viewed',
      mcqScore: existing?.mcqScore ?? null,
      mcqTotal: existing?.mcqTotal ?? 3,
      voiceScore: existing?.voiceScore ?? null,
      voiceTranscript: existing?.voiceTranscript ?? null,
      voiceFeedback: existing?.voiceFeedback ?? null,
      xpEarned: existing?.xpEarned ?? 0,
      masteredAt: existing?.masteredAt ?? null,
      gamesPlayed: existing?.gamesPlayed ?? [],
      zineCollected: true,
    });

    return { progress };
  }

  async completeTopicQuiz(params: {
    userId: string;
    topicSlug: string;
    topicTitle: string;
    mcqScore: number;
    mcqTotal: number;
    voiceScore: number | null;
    voiceTranscript: string | null;
    voiceFeedback: string | null;
  }): Promise<{
    passed: boolean;
    xpEarned: number;
    streakIncremented: boolean;
    isDailySpark: boolean;
    user: IUser;
    progress: IUserProgress;
  }> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');

    // Defense-in-depth: clamp scores within valid bounds
    const safeMcqTotal = Math.max(1, Math.min(10, params.mcqTotal));
    const safeMcqScore = Math.max(0, Math.min(safeMcqTotal, params.mcqScore));
    const safeVoiceScore =
      params.voiceScore !== null ? Math.max(0, Math.min(10, params.voiceScore)) : null;

    const minMcqRequired = getMinMcqToPass(safeMcqTotal);
    const passedByMcq = safeMcqScore >= minMcqRequired;
    const passedByVoiceRescue =
      safeVoiceScore !== null && safeVoiceScore >= GAMIFICATION_CONFIG.MIN_VOICE_SCORE_TO_PASS;
    const passed = passedByMcq || passedByVoiceRescue;

    const existing = await this.progressRepo.findOne(user.id, params.topicSlug);
    const alreadyMastered = existing?.status === 'mastered';

    const mcqXp = safeMcqScore * GAMIFICATION_CONFIG.XP_PER_CORRECT_MCQ;
    const masteryBonus = passed ? GAMIFICATION_CONFIG.XP_MASTERY_BONUS : 0;
    const voiceBonus =
      safeVoiceScore !== null
        ? Math.min(
            GAMIFICATION_CONFIG.XP_VOICE_MAX,
            Math.round(safeVoiceScore * GAMIFICATION_CONFIG.XP_VOICE_MULTIPLIER)
          )
        : 0;

    const computedXp = mcqXp + masteryBonus + voiceBonus;
    // Award only positive delta if user retries an already-mastered topic
    const deltaXp = alreadyMastered ? Math.max(0, computedXp - (existing?.xpEarned ?? 0)) : computedXp;

    // Daily Streak rule: streak ONLY updates when the learner completes TODAY'S Daily Spark!
    const today = getTodayDateString();
    const todaySparkSlug =
      user.dailySparkDate === today && user.dailySparkTitle
        ? toSlug(user.dailySparkTitle)
        : null;
    const isDailySpark = Boolean(todaySparkSlug && todaySparkSlug === params.topicSlug);

    let streakCount = user.streakCount;
    let lastActiveDate = user.lastActiveDate;
    let streakIncremented = false;

    if (passed && isDailySpark) {
      if (lastActiveDate !== today) {
        streakCount = isYesterday(lastActiveDate, today) ? streakCount + 1 : 1;
        lastActiveDate = today;
        streakIncremented = true;
      }
    }

    const updatedUser =
      (await this.userRepo.updateById(user.id, {
        totalXp: user.totalXp + deltaXp,
        streakCount,
        lastActiveDate,
      })) ?? user;

    const progress = await this.progressRepo.upsert(user.id, params.topicSlug, {
      topicTitle: params.topicTitle,
      status: passed || alreadyMastered ? 'mastered' : existing?.status ?? 'brief_viewed',
      mcqScore: Math.max(safeMcqScore, existing?.mcqScore ?? 0),
      mcqTotal: safeMcqTotal,
      voiceScore:
        safeVoiceScore !== null
          ? Math.max(safeVoiceScore, existing?.voiceScore ?? 0)
          : existing?.voiceScore ?? null,
      voiceTranscript: params.voiceTranscript ?? existing?.voiceTranscript ?? null,
      voiceFeedback: params.voiceFeedback ?? existing?.voiceFeedback ?? null,
      xpEarned: Math.max(computedXp, existing?.xpEarned ?? 0),
      masteredAt:
        passed || alreadyMastered ? existing?.masteredAt ?? new Date().toISOString() : null,
      gamesPlayed: existing?.gamesPlayed ?? [],
      zineCollected: existing?.zineCollected ?? false,
    });

    return {
      passed,
      xpEarned: deltaXp > 0 ? deltaXp : computedXp,
      streakIncremented,
      isDailySpark,
      user: updatedUser,
      progress,
    };
  }
}
