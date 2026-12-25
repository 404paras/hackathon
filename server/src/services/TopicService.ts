import type { ICurriculumProvider } from '../integrations/sarvam/interfaces.js';
import type {
  IProgressRepository,
  ITopicRepository,
  IUserRepository,
} from '../repositories/interfaces.js';
import type {
  IDailySpark,
  ITopic,
  ITopicDeepDive,
  ITopicQuiz,
  IUserProgress,
  LearningStyle,
} from '../types/domain.js';
import { AppError } from '../utils/AppError.js';
import { getTodayDateString } from '../utils/date.js';
import { toSlug } from '../utils/slug.js';

/**
 * Orchestrates personalized Daily Sparks, Visual Briefs, 4-Step Deep Dives, and Quizzes
 * with credit-saving cache lookup before calling Sarvam AI (SRP + DIP).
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
    if (!params.shuffle && user.dailySparkTitle && user.dailySparkDate === today) {
      return {
        title: user.dailySparkTitle,
        slug: toSlug(user.dailySparkTitle),
        teaser:
          user.dailySparkTeaser ||
          `A bite-sized 60-second visual brief tailored to ${user.fieldOfStudy}.`,
        estimatedSeconds: 60,
        tags: [user.fieldOfStudy.split('—')[0].trim(), '60s Brief', 'Audio Spark'],
      };
    }

    const progress = await this.progressRepo.listByUser(user.id);
    const exclude = Array.from(
      new Set([
        ...params.excludeTitles,
        ...progress.filter((p) => p.status === 'mastered').map((p) => p.topicTitle),
        ...(params.shuffle && user.dailySparkTitle ? [user.dailySparkTitle] : []),
      ])
    );

    const spark = await this.curriculumAI.generateDailySpark({
      fieldOfStudy: user.fieldOfStudy,
      level: user.level,
      goal: user.goal,
      excludeTitles: exclude,
    });

    await this.userRepo.updateById(user.id, {
      dailySparkTitle: spark.title,
      dailySparkTeaser: spark.teaser,
      dailySparkDate: today,
    });

    return spark;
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
    if (cached?.deepDive && cached.deepDive.steps.length > 0) {
      await this.markDeepDiveViewed(user.id, slug, cached.title);
      return cached.deepDive;
    }

    const deepDive = await this.curriculumAI.generateTopicDeepDive({
      topicTitle: params.topicTitle,
      fieldOfStudy: user.fieldOfStudy,
      level: user.level,
      style: params.style,
    });

    await this.topicRepo.saveDeepDive(slug, user.level, params.style, deepDive);
    await this.markDeepDiveViewed(user.id, slug, params.topicTitle);
    return deepDive;
  }

  async getOrGenerateQuiz(params: {
    userId: string;
    topicTitle: string;
    style: LearningStyle;
  }): Promise<ITopicQuiz> {
    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User not found.', 404, 'USER_NOT_FOUND');

    const slug = toSlug(params.topicTitle);
    const cached = await this.topicRepo.findByKey(slug, user.level, params.style);
    if (cached?.quiz && cached.quiz.questions.length > 0) {
      return cached.quiz;
    }

    const quiz = await this.curriculumAI.generateTopicQuiz({
      topicTitle: params.topicTitle,
      level: user.level,
      style: params.style,
    });

    await this.topicRepo.saveQuiz(slug, user.level, params.style, quiz);
    return quiz;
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
