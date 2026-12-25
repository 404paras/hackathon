import { GAMIFICATION_CONFIG } from '../config/constants.js';
import type { IProgressRepository, IUserRepository } from '../repositories/interfaces.js';
import type { IUser, IUserProgress } from '../types/domain.js';
import { AppError } from '../utils/AppError.js';
import { getTodayDateString, isYesterday } from '../utils/date.js';

/**
 * Evaluates Mastery Quiz results, computes XP awards, and updates Daily Streaks (SRP + OCP).
 */
export class ProgressService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly progressRepo: IProgressRepository
  ) {}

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
    user: IUser;
    progress: IUserProgress;
  }> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');

    const passedByMcq = params.mcqScore >= GAMIFICATION_CONFIG.MIN_MCQ_TO_PASS;
    const passedByVoiceRescue =
      params.voiceScore !== null && params.voiceScore >= GAMIFICATION_CONFIG.MIN_VOICE_SCORE_TO_PASS;
    const passed = passedByMcq || passedByVoiceRescue;

    const existing = await this.progressRepo.findOne(user.id, params.topicSlug);
    const alreadyMastered = existing?.status === 'mastered';

    const mcqXp = params.mcqScore * GAMIFICATION_CONFIG.XP_PER_CORRECT_MCQ;
    const masteryBonus = passed ? GAMIFICATION_CONFIG.XP_MASTERY_BONUS : 0;
    const voiceBonus =
      params.voiceScore !== null
        ? Math.round(params.voiceScore * GAMIFICATION_CONFIG.XP_VOICE_MULTIPLIER)
        : 0;

    const computedXp = mcqXp + masteryBonus + voiceBonus;
    // Award only positive delta if user retries an already-mastered topic
    const deltaXp = alreadyMastered ? Math.max(0, computedXp - (existing?.xpEarned ?? 0)) : computedXp;

    let streakCount = user.streakCount;
    let lastActiveDate = user.lastActiveDate;
    let streakIncremented = false;

    if (passed) {
      const today = getTodayDateString();
      if (lastActiveDate !== today) {
        streakCount = isYesterday(lastActiveDate, today) ? streakCount + 1 : Math.max(1, streakCount === 0 ? 1 : 1);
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
      mcqScore: Math.max(params.mcqScore, existing?.mcqScore ?? 0),
      mcqTotal: params.mcqTotal,
      voiceScore:
        params.voiceScore !== null
          ? Math.max(params.voiceScore, existing?.voiceScore ?? 0)
          : existing?.voiceScore ?? null,
      voiceTranscript: params.voiceTranscript ?? existing?.voiceTranscript ?? null,
      voiceFeedback: params.voiceFeedback ?? existing?.voiceFeedback ?? null,
      xpEarned: Math.max(computedXp, existing?.xpEarned ?? 0),
      masteredAt:
        passed || alreadyMastered ? existing?.masteredAt ?? new Date().toISOString() : null,
    });

    return {
      passed,
      xpEarned: deltaXp > 0 ? deltaXp : computedXp,
      streakIncremented,
      user: updatedUser,
      progress,
    };
  }
}
