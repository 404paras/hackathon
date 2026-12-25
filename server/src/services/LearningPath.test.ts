import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ICurriculumProvider } from '../integrations/sarvam/interfaces.js';
import {
  MemoryProgressRepository,
  MemoryTopicRepository,
  MemoryUserRepository,
} from '../repositories/memory/MemoryRepositories.js';
import type { ILearningPath, IUserProgress } from '../types/domain.js';
import { AuthService } from './AuthService.js';
import { computeLearningPathState, DashboardService } from './DashboardService.js';
import type { TopicService } from './TopicService.js';

const SAMPLE_PATH: ILearningPath = {
  id: 'math-ai-foundations',
  title: 'Math & AI Foundations',
  description: 'Master linear algebra and neural intuition step by step.',
  completionCriteria: 'Master all 4 modules sequentially.',
  estimatedMinutes: 20,
  recommended: true,
  focusTag: 'Recommended · Core',
  generatedAt: new Date().toISOString(),
  modules: [
    { order: 1, slug: 'vectors', title: 'Vectors', summary: 'Arrows & magnitudes', estimatedMinutes: 5 },
    { order: 2, slug: 'dot-products', title: 'Dot Products', summary: 'Measuring alignment', estimatedMinutes: 5 },
    { order: 3, slug: 'gradients', title: 'Gradients', summary: 'Slope of error', estimatedMinutes: 5 },
    { order: 4, slug: 'attention', title: 'Attention', summary: 'Weighted context focus', estimatedMinutes: 5 },
  ],
};

const ALT_PATH: ILearningPath = {
  id: 'applied-ai-sprint',
  title: 'Applied AI Sprint',
  description: 'Hands-on modern AI architectures.',
  completionCriteria: 'Master all 3 modules sequentially.',
  estimatedMinutes: 15,
  recommended: false,
  focusTag: 'Applied Sprint',
  generatedAt: new Date().toISOString(),
  modules: [
    { order: 1, slug: 'vectors', title: 'Vectors', summary: 'Embeddings as vectors', estimatedMinutes: 5 },
    { order: 2, slug: 'rag-pipelines', title: 'RAG Pipelines', summary: 'Retrieval-augmented generation', estimatedMinutes: 5 },
    { order: 3, slug: 'eval-harnesses', title: 'Eval Harnesses', summary: 'Measuring LLM accuracy', estimatedMinutes: 5 },
  ],
};

function makeMasteredProgress(slug: string, title: string, xp = 90): IUserProgress {
  return {
    id: `p-${slug}`,
    userId: 'u1',
    topicSlug: slug,
    topicTitle: title,
    status: 'mastered',
    mcqScore: 3,
    mcqTotal: 3,
    voiceScore: null,
    voiceTranscript: null,
    voiceFeedback: null,
    xpEarned: xp,
    masteredAt: new Date().toISOString(),
    gamesPlayed: [],
    zineCollected: false,
    updatedAt: new Date().toISOString(),
  };
}

describe('Learning Path sequential gating, multi-path switching & track-only reset', () => {
  describe('computeLearningPathState', () => {
    it('locks modules 2..N until module 1 is mastered', () => {
      const state = computeLearningPathState(SAMPLE_PATH, []);
      expect(state.completedCount).toBe(0);
      expect(state.isCompleted).toBe(false);
      expect(state.activeModule?.slug).toBe('vectors');
      expect(state.modules.map((m) => m.status)).toEqual(['active', 'locked', 'locked', 'locked']);
    });

    it('unlocks strictly the next sequential module as earlier ones are mastered', () => {
      const state = computeLearningPathState(SAMPLE_PATH, [
        makeMasteredProgress('vectors', 'Vectors', 110),
        makeMasteredProgress('dot-products', 'Dot Products', 95),
      ]);
      expect(state.completedCount).toBe(2);
      expect(state.activeModule?.slug).toBe('gradients');
      expect(state.modules.map((m) => m.status)).toEqual([
        'mastered',
        'mastered',
        'active',
        'locked',
      ]);
      expect(state.modules[0].xpEarned).toBe(110);
    });

    it('marks track completed once all modules are mastered', () => {
      const state = computeLearningPathState(
        SAMPLE_PATH,
        SAMPLE_PATH.modules.map((m) => makeMasteredProgress(m.slug, m.title))
      );
      expect(state.isCompleted).toBe(true);
      expect(state.activeModule).toBeNull();
      expect(state.completedCount).toBe(4);
    });
  });

  describe('AuthService multi-path switching, duplicate email protection & track-only reset', () => {
    let userRepo: MemoryUserRepository;
    let progressRepo: MemoryProgressRepository;
    let topicRepo: MemoryTopicRepository;
    let authService: AuthService;
    let userId: string;

    beforeEach(async () => {
      userRepo = new MemoryUserRepository();
      progressRepo = new MemoryProgressRepository();
      topicRepo = new MemoryTopicRepository();
      authService = new AuthService(userRepo, progressRepo, topicRepo);

      const user = await userRepo.upsertByEmail({
        name: 'Nona',
        email: 'nona@test.dev',
        isDemo: false,
        fieldOfStudy: 'MATH',
        fieldsOfStudy: ['MATH'],
        level: 'beginner',
        goal: 'Ace university exams',
        goals: ['Ace university exams'],
        preferredLang: 'en-IN',
        streakCount: 5,
        totalXp: 350,
        learningPath: SAMPLE_PATH,
        learningPaths: [SAMPLE_PATH, ALT_PATH],
        activeLearningPathId: SAMPLE_PATH.id,
      });
      userId = user.id;

      await progressRepo.upsert(userId, 'vectors', {
        topicTitle: 'Vectors',
        status: 'mastered',
        mcqScore: 3,
        mcqTotal: 3,
        voiceScore: 8,
        voiceTranscript: null,
        voiceFeedback: null,
        xpEarned: 122,
        masteredAt: new Date().toISOString(),
        gamesPlayed: [],
        zineCollected: false,
      });
    });

    it('rejects onboarding with an already-registered email (prevents account overwrite)', async () => {
      await expect(
        authService.onboardUser({
          name: 'Attacker',
          email: 'nona@test.dev',
          fieldOfStudy: 'Physics',
          level: 'beginner',
          goal: 'Overwrite profile',
          preferredLang: 'en-IN',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'EMAIL_ALREADY_EXISTS' });
    });

    it('switches active learning path cleanly while preserving XP, Streak & Stamps', async () => {
      const switched = await authService.switchActiveLearningPath(userId, ALT_PATH.id);
      expect(switched.activeLearningPathId).toBe(ALT_PATH.id);
      expect(switched.learningPath?.id).toBe(ALT_PATH.id);
      expect(switched.totalXp).toBe(350);
      expect(switched.streakCount).toBe(5);
      const stamps = await progressRepo.listByUser(userId);
      expect(stamps).toHaveLength(1);
    });

    it('keeps active learningPath intact when only preferredLang changes', async () => {
      const updated = await authService.updateProfile(userId, { preferredLang: 'hi-IN' });
      expect(updated.preferredLang).toBe('hi-IN');
      expect(updated.learningPath?.title).toBe(SAMPLE_PATH.title);
    });

    it('resets ONLY learning paths while preserving XP, Streak & Stamp Book when fields change', async () => {
      const updated = await authService.updateProfile(userId, {
        fieldsOfStudy: ['MATH', 'AI & Machine Learning'],
        goals: ['Ace university exams', 'Build real-world projects'],
      });

      expect(updated.learningPath).toBeNull();
      expect(updated.learningPaths).toEqual([]);
      expect(updated.activeLearningPathId).toBeNull();
      expect(updated.dailySparkTitle).toBe('');
      expect(updated.dailySparkTeaser).toBe('');
      expect(updated.dailySparkDate).toBe('');
      expect(updated.totalXp).toBe(350);
      expect(updated.streakCount).toBe(5);
      const stamps = await progressRepo.listByUser(userId);
      expect(stamps).toHaveLength(1);
      expect(stamps[0].status).toBe('mastered');
    });

    it('regenerates 3 fresh non-repeating learning paths on demand while preserving XP & Seals', async () => {
      const capturedExclude: string[][] = [];
      const mockCurriculum = {
        generateLearningPaths: vi.fn(async (req: { excludeTitles?: string[] }) => {
          capturedExclude.push(req.excludeTitles ?? []);
          return [
            {
              ...SAMPLE_PATH,
              id: 'fresh-track-1',
              title: 'Fresh Calculus Foundations',
              recommended: true,
            },
            {
              ...ALT_PATH,
              id: 'fresh-track-2',
              title: 'Applied Matrix Lab',
              recommended: false,
            },
            {
              ...ALT_PATH,
              id: 'fresh-track-3',
              title: 'Proof & Problem Solving',
              recommended: false,
            },
          ];
        }),
        generateDailySpark: vi.fn(async () => ({
          title: 'Eigenvalues Intuition',
          teaser: 'Why some vectors refuse to rotate.',
          estimatedMinutes: 3,
        })),
      } as unknown as ICurriculumProvider;

      const mockTopicService = {
        getOrGenerateDailySpark: vi.fn(async () => ({
          title: 'Eigenvalues Intuition',
          teaser: 'Why some vectors refuse to rotate.',
          estimatedMinutes: 3,
          completedToday: false,
          streakEligible: true,
        })),
      } as unknown as TopicService;

      const dashboardService = new DashboardService(
        userRepo,
        progressRepo,
        mockTopicService,
        mockCurriculum
      );
      const result = await dashboardService.regenerateLearningPaths(userId);

      expect(capturedExclude[0]).toContain(SAMPLE_PATH.title);
      expect(capturedExclude[0]).toContain(ALT_PATH.title);
      expect(result.learningPaths).toHaveLength(3);
      expect(result.learningPath.title).toBe('Fresh Calculus Foundations');
      expect(result.activeLearningPathId).toMatch(/^fresh-track-1-/);
      expect(result.user.totalXp).toBe(350);
      expect(result.user.streakCount).toBe(5);
      expect(result.progress).toHaveLength(1);
    });
  });
});
