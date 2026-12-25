import crypto from 'node:crypto';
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
} from '../../types/domain.js';
import type { IProgressRepository, ITopicRepository, IUserRepository } from '../interfaces.js';

export class MemoryUserRepository implements IUserRepository {
  private readonly usersById = new Map<string, IUser>();
  private readonly idByEmail = new Map<string, string>();

  async findById(id: string): Promise<IUser | null> {
    return this.usersById.get(id) ?? null;
  }

  async findByEmail(email: string): Promise<IUser | null> {
    const id = this.idByEmail.get(email.toLowerCase());
    return id ? this.usersById.get(id) ?? null : null;
  }

  async upsertByEmail(
    data: Omit<IUser, 'id' | 'createdAt' | 'streakCount' | 'lastActiveDate' | 'totalXp'> &
      Partial<Pick<IUser, 'streakCount' | 'lastActiveDate' | 'totalXp'>>
  ): Promise<IUser> {
    const normalizedEmail = data.email.toLowerCase();
    const existing = await this.findByEmail(normalizedEmail);
    if (existing) {
      const updated: IUser = {
        ...existing,
        ...data,
        email: normalizedEmail,
        streakCount: data.streakCount ?? existing.streakCount,
        lastActiveDate: data.lastActiveDate !== undefined ? data.lastActiveDate : existing.lastActiveDate,
        totalXp: data.totalXp ?? existing.totalXp,
      };
      this.usersById.set(updated.id, updated);
      return updated;
    }

    const user: IUser = {
      id: crypto.randomUUID(),
      ...data,
      email: normalizedEmail,
      streakCount: data.streakCount ?? 0,
      lastActiveDate: data.lastActiveDate ?? null,
      totalXp: data.totalXp ?? 0,
      createdAt: new Date().toISOString(),
    };
    this.usersById.set(user.id, user);
    this.idByEmail.set(normalizedEmail, user.id);
    return user;
  }

  async updateById(
    id: string,
    patch: Partial<Omit<IUser, 'id' | 'email' | 'createdAt'>>
  ): Promise<IUser | null> {
    const existing = this.usersById.get(id);
    if (!existing) return null;
    const updated: IUser = { ...existing, ...patch };
    this.usersById.set(id, updated);
    return updated;
  }

  async deleteByEmail(email: string): Promise<void> {
    const normalized = email.toLowerCase();
    const id = this.idByEmail.get(normalized);
    if (id) {
      this.usersById.delete(id);
      this.idByEmail.delete(normalized);
    }
  }
}

export class MemoryTopicRepository implements ITopicRepository {
  private readonly topics = new Map<string, ITopic>();

  private key(slug: string, level: SkillLevel, style: LearningStyle): string {
    return `${slug}::${level}::${style}`;
  }

  async findByKey(slug: string, level: SkillLevel, style: LearningStyle): Promise<ITopic | null> {
    return this.topics.get(this.key(slug, level, style)) ?? null;
  }

  async saveBrief(params: {
    slug: string;
    title: string;
    field: string;
    level: SkillLevel;
    style: LearningStyle;
    brief: ITopicBrief;
  }): Promise<ITopic> {
    const k = this.key(params.slug, params.level, params.style);
    const existing = this.topics.get(k);
    const topic: ITopic = existing
      ? { ...existing, title: params.title, field: params.field, brief: params.brief }
      : {
          id: crypto.randomUUID(),
          slug: params.slug,
          title: params.title,
          field: params.field,
          level: params.level,
          style: params.style,
          brief: params.brief,
          createdAt: new Date().toISOString(),
        };
    this.topics.set(k, topic);
    return topic;
  }

  async saveDeepDive(
    slug: string,
    level: SkillLevel,
    style: LearningStyle,
    deepDive: ITopicDeepDive
  ): Promise<ITopic | null> {
    const k = this.key(slug, level, style);
    const existing = this.topics.get(k);
    const topic: ITopic = existing
      ? { ...existing, deepDive }
      : {
          id: crypto.randomUUID(),
          slug,
          title: slug,
          field: 'General',
          level,
          style,
          deepDive,
          createdAt: new Date().toISOString(),
        };
    this.topics.set(k, topic);
    return topic;
  }

  async saveQuiz(
    slug: string,
    level: SkillLevel,
    style: LearningStyle,
    quiz: ITopicQuiz
  ): Promise<ITopic | null> {
    const k = this.key(slug, level, style);
    const existing = this.topics.get(k);
    const topic: ITopic = existing
      ? { ...existing, quiz }
      : {
          id: crypto.randomUUID(),
          slug,
          title: slug,
          field: 'General',
          level,
          style,
          quiz,
          createdAt: new Date().toISOString(),
        };
    this.topics.set(k, topic);
    return topic;
  }

  async saveGame(
    slug: string,
    level: SkillLevel,
    style: LearningStyle,
    format: GameFormat,
    game: ITopicGame
  ): Promise<ITopic | null> {
    const k = this.key(slug, level, style);
    const existing = this.topics.get(k);
    const topic: ITopic = existing
      ? { ...existing, games: { ...existing.games, [format]: game } }
      : {
          id: crypto.randomUUID(),
          slug,
          title: slug,
          field: 'General',
          level,
          style,
          games: { [format]: game },
          createdAt: new Date().toISOString(),
        };
    this.topics.set(k, topic);
    return topic;
  }

  async saveZine(
    slug: string,
    level: SkillLevel,
    style: LearningStyle,
    zine: IZinePage
  ): Promise<ITopic | null> {
    const k = this.key(slug, level, style);
    const existing = this.topics.get(k);
    const topic: ITopic = existing
      ? { ...existing, zine }
      : {
          id: crypto.randomUUID(),
          slug,
          title: slug,
          field: 'General',
          level,
          style,
          zine,
          createdAt: new Date().toISOString(),
        };
    this.topics.set(k, topic);
    return topic;
  }
}

export class MemoryProgressRepository implements IProgressRepository {
  private readonly records = new Map<string, IUserProgress>();

  private key(userId: string, topicSlug: string): string {
    return `${userId}::${topicSlug}`;
  }

  async listByUser(userId: string): Promise<IUserProgress[]> {
    return Array.from(this.records.values())
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async findOne(userId: string, topicSlug: string): Promise<IUserProgress | null> {
    return this.records.get(this.key(userId, topicSlug)) ?? null;
  }

  async upsert(
    userId: string,
    topicSlug: string,
    data: Omit<IUserProgress, 'id' | 'userId' | 'topicSlug' | 'updatedAt'>
  ): Promise<IUserProgress> {
    const k = this.key(userId, topicSlug);
    const existing = this.records.get(k);
    // Merge with existing so fields omitted from `data` persist —
    // identical semantics to Mongo's `$set` partial updates (LSP).
    const record: IUserProgress = {
      ...(existing ?? {}),
      id: existing?.id ?? crypto.randomUUID(),
      userId,
      topicSlug,
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.records.set(k, record);
    return record;
  }

  async deleteAllByUser(userId: string): Promise<void> {
    for (const [k, rec] of this.records.entries()) {
      if (rec.userId === userId) this.records.delete(k);
    }
  }
}
