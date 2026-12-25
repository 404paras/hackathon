import { beforeEach, describe, expect, it } from 'vitest';
import { GAMIFICATION_CONFIG, getMinMcqToPass } from '../config/constants.js';
import {
  MemoryProgressRepository,
  MemoryUserRepository,
} from '../repositories/memory/MemoryRepositories.js';
import { getTodayDateString } from '../utils/date.js';
import { ProgressService } from './ProgressService.js';

describe('ProgressService', () => {
  let userRepo: MemoryUserRepository;
  let progressRepo: MemoryProgressRepository;
  let service: ProgressService;
  let userId: string;

  beforeEach(async () => {
    userRepo = new MemoryUserRepository();
    progressRepo = new MemoryProgressRepository();
    service = new ProgressService(userRepo, progressRepo);

    const today = getTodayDateString();
    const yesterday = new Date(Date.now() + 5.5 * 3600 * 1000 - 86400 * 1000)
      .toISOString()
      .slice(0, 10);

    const user = await userRepo.upsertByEmail({
      name: 'Test Learner',
      email: 'learner@brainarcade.test',
      isDemo: false,
      fieldOfStudy: 'AI & Machine Learning',
      fieldsOfStudy: ['AI & Machine Learning'],
      level: 'beginner',
      goal: 'Master core AI intuition',
      goals: ['Master core AI intuition'],
      preferredLang: 'en-IN',
      streakCount: 3,
      lastActiveDate: yesterday,
      totalXp: 100,
      dailySparkTitle: 'Attention Mechanisms',
      dailySparkDate: today,
    });
    userId = user.id;
  });

  describe('completeTopicQuiz daily-spark streak gating', () => {
    it('awards XP & mastery on a regular topic WITHOUT incrementing daily streak', async () => {
      const res = await service.completeTopicQuiz({
        userId,
        topicSlug: 'backpropagation',
        topicTitle: 'Backpropagation',
        mcqScore: 3,
        mcqTotal: 3,
        voiceScore: null,
        voiceTranscript: null,
        voiceFeedback: null,
      });

      expect(res.passed).toBe(true);
      expect(res.isDailySpark).toBe(false);
      expect(res.streakIncremented).toBe(false);
      expect(res.user.streakCount).toBe(3); // Streak unchanged because this is not today's Daily Spark
      expect(res.progress.status).toBe('mastered');
      expect(res.xpEarned).toBe(
        3 * GAMIFICATION_CONFIG.XP_PER_CORRECT_MCQ + GAMIFICATION_CONFIG.XP_MASTERY_BONUS
      );
    });

    it('increments daily streak strictly when mastering TODAYS Daily Spark', async () => {
      const res = await service.completeTopicQuiz({
        userId,
        topicSlug: 'attention-mechanisms',
        topicTitle: 'Attention Mechanisms',
        mcqScore: 2,
        mcqTotal: 3,
        voiceScore: 8,
        voiceTranscript: 'Attention weights tokens by relevance.',
        voiceFeedback: 'Clear explanation!',
      });

      expect(res.passed).toBe(true);
      expect(res.isDailySpark).toBe(true);
      expect(res.streakIncremented).toBe(true);
      expect(res.user.streakCount).toBe(4);
      expect(res.user.lastActiveDate).toBe(getTodayDateString());
    });

    it('clamps out-of-range mcqScore safely to mcqTotal', async () => {
      const res = await service.completeTopicQuiz({
        userId,
        topicSlug: 'backpropagation',
        topicTitle: 'Backpropagation',
        mcqScore: 9,
        mcqTotal: 3,
        voiceScore: null,
        voiceTranscript: null,
        voiceFeedback: null,
      });
      expect(res.progress.mcqScore).toBe(3);
    });

    it('applies proportional pass thresholds for dynamic MCQ counts (3, 5, 7, 10)', async () => {
      expect(getMinMcqToPass(3)).toBe(2);
      expect(getMinMcqToPass(5)).toBe(4);
      expect(getMinMcqToPass(7)).toBe(5);
      expect(getMinMcqToPass(10)).toBe(7);

      const fail5 = await service.completeTopicQuiz({
        userId,
        topicSlug: 'raft-consensus',
        topicTitle: 'Raft Consensus',
        mcqScore: 3,
        mcqTotal: 5,
        voiceScore: null,
        voiceTranscript: null,
        voiceFeedback: null,
      });
      expect(fail5.passed).toBe(false);

      const pass5 = await service.completeTopicQuiz({
        userId,
        topicSlug: 'raft-consensus',
        topicTitle: 'Raft Consensus',
        mcqScore: 4,
        mcqTotal: 5,
        voiceScore: null,
        voiceTranscript: null,
        voiceFeedback: null,
      });
      expect(pass5.passed).toBe(true);
    });
  });

  describe('completeGame', () => {
    it('awards one-time XP on first win and dedupes replays of the same format', async () => {
      const firstWin = await service.completeGame({
        userId,
        topicSlug: 'backpropagation',
        topicTitle: 'Backpropagation',
        format: 'sort-rush',
        won: true,
      });

      expect(firstWin.xpEarned).toBe(GAMIFICATION_CONFIG.XP_GAME_COMPLETE);
      expect(firstWin.alreadyCleared).toBe(false);
      expect(firstWin.user.totalXp).toBe(100 + GAMIFICATION_CONFIG.XP_GAME_COMPLETE);
      expect(firstWin.user.streakCount).toBe(3);
      expect(firstWin.progress.status).toBe('brief_viewed');
      expect(firstWin.progress.gamesPlayed).toEqual(['sort-rush']);

      const replayWin = await service.completeGame({
        userId,
        topicSlug: 'backpropagation',
        topicTitle: 'Backpropagation',
        format: 'sort-rush',
        won: true,
      });

      expect(replayWin.xpEarned).toBe(0);
      expect(replayWin.alreadyCleared).toBe(true);
      expect(replayWin.user.totalXp).toBe(100 + GAMIFICATION_CONFIG.XP_GAME_COMPLETE);
    });

    it('awards 0 XP on a loss and does NOT mark the format cleared', async () => {
      const loss = await service.completeGame({
        userId,
        topicSlug: 'backpropagation',
        topicTitle: 'Backpropagation',
        format: 'myth-buster',
        won: false,
      });

      expect(loss.xpEarned).toBe(0);
      expect(loss.progress.gamesPlayed).toEqual([]);

      const subsequentWin = await service.completeGame({
        userId,
        topicSlug: 'backpropagation',
        topicTitle: 'Backpropagation',
        format: 'myth-buster',
        won: true,
      });

      expect(subsequentWin.xpEarned).toBe(GAMIFICATION_CONFIG.XP_GAME_COMPLETE);
      expect(subsequentWin.progress.gamesPlayed).toEqual(['myth-buster']);
    });

    it('accumulates independent one-time XP across multiple game formats on the same topic', async () => {
      await service.completeGame({
        userId,
        topicSlug: 'transformers',
        topicTitle: 'Transformers',
        format: 'sort-rush',
        won: true,
      });
      const second = await service.completeGame({
        userId,
        topicSlug: 'transformers',
        topicTitle: 'Transformers',
        format: 'memory-pairs',
        won: true,
      });

      expect(second.xpEarned).toBe(GAMIFICATION_CONFIG.XP_GAME_COMPLETE);
      expect(second.user.totalXp).toBe(100 + GAMIFICATION_CONFIG.XP_GAME_COMPLETE * 2);
      expect(second.progress.gamesPlayed).toEqual(['sort-rush', 'memory-pairs']);
    });
  });

  describe('collectZine', () => {
    it('marks zineCollected idempotently', async () => {
      const first = await service.collectZine({
        userId,
        topicSlug: 'backpropagation',
        topicTitle: 'Backpropagation',
      });
      expect(first.progress.zineCollected).toBe(true);

      const second = await service.collectZine({
        userId,
        topicSlug: 'backpropagation',
        topicTitle: 'Backpropagation',
      });
      expect(second.progress.zineCollected).toBe(true);
    });
  });
});
