import type {
  GameFormat,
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
} from '../types/domain.js';

/**
 * Persistence contract for User entities (ISP + LSP).
 */
export interface IUserRepository {
  findById(id: string): Promise<IUser | null>;
  findByEmail(email: string): Promise<IUser | null>;
  upsertByEmail(
    data: Omit<IUser, 'id' | 'createdAt' | 'streakCount' | 'lastActiveDate' | 'totalXp'> &
      Partial<Pick<IUser, 'streakCount' | 'lastActiveDate' | 'totalXp'>>
  ): Promise<IUser>;
  updateById(id: string, patch: Partial<Omit<IUser, 'id' | 'email' | 'createdAt'>>): Promise<IUser | null>;
  deleteByEmail(email: string): Promise<void>;
}

/**
 * Persistence contract for AI-generated Topic cache (ISP + LSP).
 */
export interface ITopicRepository {
  findByKey(slug: string, level: SkillLevel, style: LearningStyle): Promise<ITopic | null>;
  saveBrief(params: {
    slug: string;
    title: string;
    field: string;
    level: SkillLevel;
    style: LearningStyle;
    brief: ITopicBrief;
  }): Promise<ITopic>;
  saveDeepDive(slug: string, level: SkillLevel, style: LearningStyle, deepDive: ITopicDeepDive): Promise<ITopic | null>;
  saveQuiz(slug: string, level: SkillLevel, style: LearningStyle, quiz: ITopicQuiz): Promise<ITopic | null>;
  saveGame(
    slug: string,
    level: SkillLevel,
    style: LearningStyle,
    format: GameFormat,
    game: ITopicGame
  ): Promise<ITopic | null>;
  saveZine(slug: string, level: SkillLevel, style: LearningStyle, zine: IZinePage): Promise<ITopic | null>;
}

/**
 * Persistence contract for UserTopicProgress entities (ISP + LSP).
 */
export interface IProgressRepository {
  listByUser(userId: string): Promise<IUserProgress[]>;
  findOne(userId: string, topicSlug: string): Promise<IUserProgress | null>;
  upsert(
    userId: string,
    topicSlug: string,
    data: Omit<IUserProgress, 'id' | 'userId' | 'topicSlug' | 'updatedAt'>
  ): Promise<IUserProgress>;
  deleteAllByUser(userId: string): Promise<void>;
}
