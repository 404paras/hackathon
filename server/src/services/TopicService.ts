import type { ICurriculumProvider } from '../integrations/sarvam/interfaces.js';
import type {
  IProgressRepository,
  ITopicRepository,
  IUserRepository,
} from '../repositories/interfaces.js';
import type {
  GameFormat,
  IDailySpark,
  ITopic,
  ITopicDeepDive,
  ITopicGame,
  ITopicQuiz,
  IUserProgress,
  IZinePage,
  LearningStyle,
} from '../types/domain.js';
import { DEEP_DIVE_VERSION } from '../integrations/sarvam/deepDiveSanitizer.js';
import { AppError } from '../utils/AppError.js';
import { getTodayDateString } from '../utils/date.js';
import { toSlug } from '../utils/slug.js';

/**
 * Orchestrates personalized Daily Sparks, Visual Briefs, Deep Dives, Quizzes,
 * mini-game cabinets, and Study Zine pages with credit-saving cache lookup
 * before calling Sarvam AI (SRP + DIP).
 */
export class TopicService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly topicRepo: ITopicRepository,
    private readonly progressRepo: IProgressRepository,
    private readonly curriculumAI: ICurriculumProvider
  ) {}

  async getOrGenerateDailySpark(params: {
    userId: string;
    shuffle: boolean;
    excludeTitles: string[];
  }): Promise<IDailySpark> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

    const today = getTodayDateString();
    const progress = await this.progressRepo.listByUser(user.id);
    const masteredSlugs = new Set(
      progress.filter((p) => p.status === 'mastered').map((p) => p.topicSlug)
    );

    if (!params.shuffle && user.dailySparkTitle && user.dailySparkDate === today) {
      const slug = toSlug(user.dailySparkTitle);
      const completedToday = user.lastActiveDate === today || masteredSlugs.has(slug);
      return {
        title: user.dailySparkTitle,
        slug,
        teaser:
          user.dailySparkTeaser ||
          `A bite-sized 60-second visual brief tailored to ${user.fieldOfStudy}.`,
        estimatedSeconds: 60,
        tags: [user.fieldOfStudy.split(/[,—]/)[0].trim(), 'Daily Streak', '60s Brief'],
        completedToday,
        streakEligible: user.lastActiveDate !== today,
      };
    }

    const exclude = Array.from(
      new Set([
        ...params.excludeTitles,
        ...progress.filter((p) => p.status === 'mastered').map((p) => p.topicTitle),
        ...(params.shuffle && user.dailySparkTitle ? [user.dailySparkTitle] : []),
      ])
    );
    const excludedSlugs = new Set(exclude.map((t) => toSlug(t)));

    const pickFallbackSpark = (): IDailySpark => {
      const primaryField = (user.fieldsOfStudy?.[0] || user.fieldOfStudy)
        .split(/[,—]/)[0]
        .trim();
      const pathModules = (
        user.learningPaths ?? (user.learningPath ? [user.learningPath] : [])
      ).flatMap((p) => p.modules);
      const unseenModule = pathModules.find(
        (m) => !masteredSlugs.has(m.slug) && !excludedSlugs.has(m.slug)
      );
      if (unseenModule) {
        return {
          title: unseenModule.title,
          slug: unseenModule.slug,
          teaser: unseenModule.summary,
          estimatedSeconds: 60,
          tags: [primaryField, 'Daily Streak', '60s Brief'],
        };
      }

      const curatedFallbacks: Array<{ title: string; teaser: string }> = [
        {
          title: 'Write-Ahead Logging',
          teaser: 'How databases survive sudden crashes without losing a single committed write.',
        },
        {
          title: 'Bloom Filters',
          teaser: 'Answer "is this key definitely missing?" in O(1) space using tiny bit arrays.',
        },
        {
          title: 'Circuit Breaker Pattern',
          teaser: 'Stop one slow microservice from cascading into a full system outage.',
        },
        {
          title: 'Backpressure in Streams',
          teaser: 'Keep fast producers from overwhelming slow consumers in real-time pipelines.',
        },
        {
          title: 'Vector Embeddings',
          teaser: 'Turn meaning into coordinates so AI finds concepts instead of exact keywords.',
        },
        {
          title: 'Idempotency Keys',
          teaser: 'Make payment retries safe so double clicks never charge a customer twice.',
        },
        {
          title: 'Token Bucket Rate Limiting',
          teaser: 'Allow bursty traffic cleanly while protecting APIs from noisy neighbors.',
        },
        {
          title: `${primaryField} Mental Models`,
          teaser: `Master a high-leverage ${primaryField} idea in 60 seconds and secure today's streak!`,
        },
      ];

      const freshFallback =
        curatedFallbacks.find((item) => !excludedSlugs.has(toSlug(item.title))) ??
        curatedFallbacks[0];

      return {
        title: freshFallback.title,
        slug: toSlug(freshFallback.title),
        teaser: freshFallback.teaser,
        estimatedSeconds: 60,
        tags: [primaryField, 'Daily Streak', '60s Brief'],
      };
    };

    let spark: IDailySpark | null = null;
    try {
      const candidate = await this.curriculumAI.generateDailySpark({
        fieldOfStudy: user.fieldOfStudy,
        level: user.level,
        goal: user.goal,
        excludeTitles: exclude,
        shuffle: params.shuffle,
      });
      // Reject a duplicate topic when the learner explicitly asked for a Different Spark
      if (!params.shuffle || !excludedSlugs.has(candidate.slug)) {
        spark = candidate;
      }
    } catch {
      spark = null;
    }

    if (!spark) {
      spark = pickFallbackSpark();
    }

    await this.userRepo.updateById(user.id, {
      dailySparkTitle: spark.title,
      dailySparkTeaser: spark.teaser,
      dailySparkDate: today,
    });

    return {
      ...spark,
      completedToday: user.lastActiveDate === today || masteredSlugs.has(spark.slug),
      streakEligible: user.lastActiveDate !== today,
    };
  }

  async getOrGenerateBrief(params: {
    userId: string;
    topicTitle: string;
    style: LearningStyle;
    forceRegenerate?: boolean;
  }): Promise<{ topic: ITopic; progress: IUserProgress }> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

    const slug = toSlug(params.topicTitle);
    let topic = !params.forceRegenerate
      ? await this.topicRepo.findByKey(slug, user.level, params.style)
      : null;

    if (!topic?.brief) {
      const brief = await this.curriculumAI.generateTopicBrief({
        topicTitle: params.topicTitle,
        fieldOfStudy: user.fieldOfStudy,
        level: user.level,
        style: params.style,
      });
      topic = await this.topicRepo.saveBrief({
        slug,
        title: params.topicTitle,
        field: user.fieldOfStudy,
        level: user.level,
        style: params.style,
        brief,
      });
    }

    const existingProgress = await this.progressRepo.findOne(user.id, slug);
    const progress =
      existingProgress ??
      (await this.progressRepo.upsert(user.id, slug, {
        topicTitle: topic.title,
        status: 'brief_viewed',
        mcqScore: null,
        mcqTotal: 3,
        voiceScore: null,
        voiceTranscript: null,
        voiceFeedback: null,
        xpEarned: 0,
        masteredAt: null,
      }));

    return { topic, progress };
  }

  async getOrGenerateDeepDive(params: {
    userId: string;
    topicTitle: string;
    style: LearningStyle;
  }): Promise<ITopicDeepDive> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

    const slug = toSlug(params.topicTitle);
    const cached = await this.topicRepo.findByKey(slug, user.level, params.style);
    const stale = cached?.deepDive && cached.deepDive.steps.length > 0 ? cached.deepDive : null;
    if (stale && stale.version === DEEP_DIVE_VERSION) {
      await this.markDeepDiveViewed(user.id, slug, cached!.title);
      return stale;
    }

    let deepDive: ITopicDeepDive;
    try {
      deepDive = await this.curriculumAI.generateTopicDeepDive({
        topicTitle: params.topicTitle,
        fieldOfStudy: user.fieldOfStudy,
        level: user.level,
        style: params.style,
      });
    } catch (err) {
      // An older-format dive still teaches; don't lose it just because regeneration failed.
      if (!stale) throw err;
      await this.markDeepDiveViewed(user.id, slug, cached!.title);
      return stale;
    }

    await this.topicRepo.saveDeepDive(slug, user.level, params.style, deepDive);
    await this.markDeepDiveViewed(user.id, slug, params.topicTitle);
    return deepDive;
  }

  async getOrGenerateQuiz(params: {
    userId: string;
    topicTitle: string;
    style: LearningStyle;
    questionCount?: number;
    excludeQuestions?: string[];
    forceFresh?: boolean;
  }): Promise<ITopicQuiz> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

    const targetCount = Math.max(3, Math.min(10, Math.round(params.questionCount ?? 3)));
    const excludeQuestions = params.excludeQuestions ?? [];
    const slug = toSlug(params.topicTitle);
    const cached = await this.topicRepo.findByKey(slug, user.level, params.style);

    if (
      !params.forceFresh &&
      excludeQuestions.length === 0 &&
      cached?.quiz &&
      cached.quiz.questions.length === targetCount
    ) {
      return cached.quiz;
    }

    const quiz = await this.curriculumAI.generateTopicQuiz({
      topicTitle: params.topicTitle,
      level: user.level,
      style: params.style,
      questionCount: targetCount,
      excludeQuestions,
    });

    // ponytail: one quiz slot per topic — alternating question counts regenerates; per-count slots if that gets common.
    if (!params.forceFresh && excludeQuestions.length === 0) {
      await this.topicRepo.saveQuiz(slug, user.level, params.style, quiz);
    }
    return quiz;
  }

  /**
   * Return the cached mini-game cabinet for a topic/format, or generate it via
   * sarvam-105b and cache it by (slug, level, style, format) for instant replays.
   */
  async getOrGenerateGame(params: {
    userId: string;
    topicTitle: string;
    style: LearningStyle;
    format: GameFormat;
  }): Promise<ITopicGame> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

    const slug = toSlug(params.topicTitle);
    const cached = await this.topicRepo.findByKey(slug, user.level, params.style);
    const cachedGame = cached?.games?.[params.format];
    if (cachedGame) return cachedGame;

    const game = await this.curriculumAI.generateTopicGame({
      topicTitle: params.topicTitle,
      level: user.level,
      style: params.style,
      format: params.format,
    });

    await this.topicRepo.saveGame(slug, user.level, params.style, params.format, game);
    return game;
  }

  /**
   * Return the cached Study Zine comic page for a topic, or mint a fresh one
   * via sarvam-105b and cache it by (slug, level, style).
   */
  async getOrGenerateZine(params: {
    userId: string;
    topicTitle: string;
    style: LearningStyle;
  }): Promise<IZinePage> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

    const slug = toSlug(params.topicTitle);
    const cached = await this.topicRepo.findByKey(slug, user.level, params.style);
    if (cached?.zine) return cached.zine;

    const zine = await this.curriculumAI.generateZinePage({
      topicTitle: params.topicTitle,
      fieldOfStudy: user.fieldOfStudy,
      level: user.level,
    });

    await this.topicRepo.saveZine(slug, user.level, params.style, zine);
    return zine;
  }

  private async markDeepDiveViewed(userId: string, slug: string, title: string): Promise<void> {
    const existing = await this.progressRepo.findOne(userId, slug);
    if (existing?.status === 'mastered') return;
    await this.progressRepo.upsert(userId, slug, {
      topicTitle: existing?.topicTitle || title,
      status: 'deep_dive_viewed',
      mcqScore: existing?.mcqScore ?? null,
      mcqTotal: existing?.mcqTotal ?? 3,
      voiceScore: existing?.voiceScore ?? null,
      voiceTranscript: existing?.voiceTranscript ?? null,
      voiceFeedback: existing?.voiceFeedback ?? null,
      xpEarned: existing?.xpEarned ?? 0,
      masteredAt: existing?.masteredAt ?? null,
    });
  }
}
