import { TopicModel } from '../../models/TopicModel.js';
import { UserModel } from '../../models/UserModel.js';
import { UserProgressModel } from '../../models/UserProgressModel.js';
import type {
  GameFormat,
  ILearningPath,
  ITopic,
  ITopicBrief,
  ITopicDeepDive,
  ITopicGame,
  ITopicQuiz,
  IUser,
  IUserProgress,
  IZinePage,
  LearningStyle,
  SkillLevel,
} from '../../types/domain.js';
import type { IProgressRepository, ITopicRepository, IUserRepository } from '../interfaces.js';

function mapUser(doc: Record<string, unknown>): IUser {
  return {
    id: String(doc._id),
    name: String(doc.name),
    email: String(doc.email),
    isDemo: Boolean(doc.isDemo),
    fieldOfStudy: String(doc.fieldOfStudy),
    fieldsOfStudy:
      Array.isArray(doc.fieldsOfStudy) && doc.fieldsOfStudy.length > 0
        ? (doc.fieldsOfStudy as string[])
        : [String(doc.fieldOfStudy)],
    level: doc.level as SkillLevel,
    goal: String(doc.goal),
    goals:
      Array.isArray(doc.goals) && doc.goals.length > 0
        ? (doc.goals as string[])
        : [String(doc.goal)],
    preferredLang: doc.preferredLang as IUser['preferredLang'],
    streakCount: Number(doc.streakCount ?? 0),
    lastActiveDate: (doc.lastActiveDate as string | null) ?? null,
    totalXp: Number(doc.totalXp ?? 0),
    learningPath: (doc.learningPath as ILearningPath | null | undefined) ?? null,
    learningPaths: Array.isArray(doc.learningPaths)
      ? (doc.learningPaths as ILearningPath[])
      : [],
    activeLearningPathId: (doc.activeLearningPathId as string | null | undefined) ?? null,
    dailySparkTitle: doc.dailySparkTitle as string | undefined,
    dailySparkTeaser: doc.dailySparkTeaser as string | undefined,
    dailySparkDate: doc.dailySparkDate as string | undefined,
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
  };
}

function mapTopic(doc: Record<string, unknown>): ITopic {
  return {
    id: String(doc._id),
    slug: String(doc.slug),
    title: String(doc.title),
    field: String(doc.field),
    level: doc.level as SkillLevel,
    style: doc.style as LearningStyle,
    brief: doc.brief as ITopicBrief | undefined,
    deepDive: doc.deepDive as ITopicDeepDive | undefined,
    quiz: doc.quiz as ITopicQuiz | undefined,
    games: (doc.games as Partial<Record<GameFormat, ITopicGame>> | undefined) ?? undefined,
    zine: doc.zine as IZinePage | undefined,
    createdAt: doc.createdAt ? new Date(String(doc.createdAt)).toISOString() : new Date().toISOString(),
  };
}

function mapProgress(doc: Record<string, unknown>): IUserProgress {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    topicSlug: String(doc.topicSlug),
    topicTitle: String(doc.topicTitle),
    status: doc.status as IUserProgress['status'],
    mcqScore: doc.mcqScore === null || doc.mcqScore === undefined ? null : Number(doc.mcqScore),
    mcqTotal: Number(doc.mcqTotal ?? 3),
    voiceScore: doc.voiceScore === null || doc.voiceScore === undefined ? null : Number(doc.voiceScore),
    voiceTranscript: (doc.voiceTranscript as string | null) ?? null,
    voiceFeedback: (doc.voiceFeedback as string | null) ?? null,
    xpEarned: Number(doc.xpEarned ?? 0),
    masteredAt: (doc.masteredAt as string | null) ?? null,
    gamesPlayed: Array.isArray(doc.gamesPlayed) ? (doc.gamesPlayed as IUserProgress['gamesPlayed']) : [],
    zineCollected: Boolean(doc.zineCollected ?? false),
    updatedAt: doc.updatedAt ? new Date(String(doc.updatedAt)).toISOString() : new Date().toISOString(),
  };
}

export class MongoUserRepository implements IUserRepository {
  async findById(id: string): Promise<IUser | null> {
    try {
      const doc = await UserModel.findById(id).lean<Record<string, unknown>>();
      return doc ? mapUser(doc) : null;
    } catch {
      return null;
    }
  }

  async findByEmail(email: string): Promise<IUser | null> {
    const doc = await UserModel.findOne({ email: email.toLowerCase() }).lean<Record<string, unknown>>();
    return doc ? mapUser(doc) : null;
  }

  async upsertByEmail(
    data: Omit<IUser, 'id' | 'createdAt' | 'streakCount' | 'lastActiveDate' | 'totalXp'> &
      Partial<Pick<IUser, 'streakCount' | 'lastActiveDate' | 'totalXp'>>
  ): Promise<IUser> {
    const email = data.email.toLowerCase();
    const doc = await UserModel.findOneAndUpdate(
      { email },
      { $set: { ...data, email } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean<Record<string, unknown>>();
    return mapUser(doc!);
  }

  async updateById(
    id: string,
    patch: Partial<Omit<IUser, 'id' | 'email' | 'createdAt'>>
  ): Promise<IUser | null> {
    const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean<
      Record<string, unknown>
    >();
    return doc ? mapUser(doc) : null;
  }

  async deleteByEmail(email: string): Promise<void> {
    await UserModel.deleteOne({ email: email.toLowerCase() });
  }
}

export class MongoTopicRepository implements ITopicRepository {
  async findByKey(slug: string, level: SkillLevel, style: LearningStyle): Promise<ITopic | null> {
    const doc = await TopicModel.findOne({ slug, level, style }).lean<Record<string, unknown>>();
    return doc ? mapTopic(doc) : null;
  }

  async saveBrief(params: {
    slug: string;
    title: string;
    field: string;
    level: SkillLevel;
    style: LearningStyle;
    brief: ITopicBrief;
  }): Promise<ITopic> {
    const doc = await TopicModel.findOneAndUpdate(
      { slug: params.slug, level: params.level, style: params.style },
      { $set: { title: params.title, field: params.field, brief: params.brief } },
      { new: true, upsert: true }
    ).lean<Record<string, unknown>>();
    return mapTopic(doc!);
  }

  async saveDeepDive(
    slug: string,
    level: SkillLevel,
    style: LearningStyle,
    deepDive: ITopicDeepDive
  ): Promise<ITopic | null> {
    const doc = await TopicModel.findOneAndUpdate(
      { slug, level, style },
      { $set: { deepDive }, $setOnInsert: { title: slug, field: 'General' } },
      { new: true, upsert: true }
    ).lean<Record<string, unknown>>();
    return doc ? mapTopic(doc) : null;
  }

  async saveQuiz(
    slug: string,
    level: SkillLevel,
    style: LearningStyle,
    quiz: ITopicQuiz
  ): Promise<ITopic | null> {
    const doc = await TopicModel.findOneAndUpdate(
      { slug, level, style },
      { $set: { quiz }, $setOnInsert: { title: slug, field: 'General' } },
      { new: true, upsert: true }
    ).lean<Record<string, unknown>>();
    return doc ? mapTopic(doc) : null;
  }

  async saveGame(
    slug: string,
    level: SkillLevel,
    style: LearningStyle,
    format: GameFormat,
    game: ITopicGame
  ): Promise<ITopic | null> {
    const doc = await TopicModel.findOneAndUpdate(
      { slug, level, style },
      { $set: { [`games.${format}`]: game }, $setOnInsert: { title: slug, field: 'General' } },
      { new: true, upsert: true }
    ).lean<Record<string, unknown>>();
    return doc ? mapTopic(doc) : null;
  }

  async saveZine(
    slug: string,
    level: SkillLevel,
    style: LearningStyle,
    zine: IZinePage
  ): Promise<ITopic | null> {
    const doc = await TopicModel.findOneAndUpdate(
      { slug, level, style },
      { $set: { zine }, $setOnInsert: { title: slug, field: 'General' } },
      { new: true, upsert: true }
    ).lean<Record<string, unknown>>();
    return doc ? mapTopic(doc) : null;
  }
}

export class MongoProgressRepository implements IProgressRepository {
  async listByUser(userId: string): Promise<IUserProgress[]> {
    const docs = await UserProgressModel.find({ userId })
      .sort({ updatedAt: -1 })
      .lean<Record<string, unknown>[]>();
    return docs.map(mapProgress);
  }

  async findOne(userId: string, topicSlug: string): Promise<IUserProgress | null> {
    const doc = await UserProgressModel.findOne({ userId, topicSlug }).lean<Record<string, unknown>>();
    return doc ? mapProgress(doc) : null;
  }

  async upsert(
    userId: string,
    topicSlug: string,
    data: Omit<IUserProgress, 'id' | 'userId' | 'topicSlug' | 'updatedAt'>
  ): Promise<IUserProgress> {
    const doc = await UserProgressModel.findOneAndUpdate(
      { userId, topicSlug },
      { $set: data },
      { new: true, upsert: true }
    ).lean<Record<string, unknown>>();
    return mapProgress(doc!);
  }

  async deleteAllByUser(userId: string): Promise<void> {
    await UserProgressModel.deleteMany({ userId });
  }
}
