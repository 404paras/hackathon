import { describe, expect, it, vi } from 'vitest';
import type { ICurriculumProvider } from '../integrations/sarvam/interfaces.js';
import type {
  IProgressRepository,
  ITopicRepository,
  IUserRepository,
} from '../repositories/interfaces.js';
import type { IUser } from '../types/domain.js';
import { getTodayDateString } from '../utils/date.js';
import { TopicService } from './TopicService.js';

function makeUser(overrides: Partial<IUser> = {}): IUser {
  const today = getTodayDateString();
  return {
    id: 'user-demo-1',
    name: 'Aarav',
    email: 'demo@brainarcade.app',
    fieldOfStudy: 'System Design',
    fieldsOfStudy: ['System Design'],
    level: 'intermediate',
    goal: 'Crack interviews',
    goals: ['Crack interviews'],
    preferredLang: 'en-IN',
    streakCount: 6,
    lastActiveDate: null,
    totalXp: 540,
    isDemo: true,
    dailySparkTitle: 'Consistent Hashing',
    dailySparkTeaser: 'Balance keys across rings.',
    dailySparkDate: today,
    learningPaths: [
      {
        id: 'path-1',
        title: 'Distributed Systems Track',
        description: 'Core scaling patterns',
        completionCriteria: 'Master 6 modules',
        recommended: true,
        modules: [
          {
            order: 1,
            slug: 'consistent-hashing',
            title: 'Consistent Hashing',
            summary: 'Hash rings',
            estimatedMinutes: 5,
          },
          {
            order: 2,
            slug: 'raft-consensus',
            title: 'Raft Consensus',
            summary: 'Leader election and log replication',
            estimatedMinutes: 6,
          },
        ],
      },
    ],
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('TopicService.getOrGenerateDailySpark shuffle resilience', () => {
  it('never repeats the current spark when shuffle=true even if the LLM returns a duplicate', async () => {
    let storedUser = makeUser();
    const userRepo = {
      findById: vi.fn(async () => storedUser),
      updateById: vi.fn(async (_id: string, patch: Partial<IUser>) => {
        storedUser = { ...storedUser, ...patch };
        return storedUser;
      }),
    } as unknown as IUserRepository;
    const topicRepo = {} as ITopicRepository;
    const progressRepo = {
      listByUser: vi.fn(async () => []),
    } as unknown as IProgressRepository;

    // LLM stubbornly returns the exact same spark every time
    const curriculumAI = {
      generateDailySpark: vi.fn(async () => ({
        title: 'Consistent Hashing',
        slug: 'consistent-hashing',
        teaser: 'Same old topic',
        estimatedSeconds: 60,
        tags: ['System Design'],
      })),
    } as unknown as ICurriculumProvider;

    const service = new TopicService(userRepo, topicRepo, progressRepo, curriculumAI);

    const seen: string[] = ['Consistent Hashing'];
    const first = await service.getOrGenerateDailySpark({
      userId: storedUser.id,
      shuffle: true,
      excludeTitles: seen,
    });
    expect(first.slug).not.toBe('consistent-hashing');
    seen.push(first.title);

    const second = await service.getOrGenerateDailySpark({
      userId: storedUser.id,
      shuffle: true,
      excludeTitles: seen,
    });
    expect(second.slug).not.toBe('consistent-hashing');
    expect(second.slug).not.toBe(first.slug);
    seen.push(second.title);

    const third = await service.getOrGenerateDailySpark({
      userId: storedUser.id,
      shuffle: true,
      excludeTitles: seen,
    });
    expect(new Set([first.slug, second.slug, third.slug]).size).toBe(3);
  });

  it('passes shuffle=true to the AI provider and accepts a fresh non-excluded topic', async () => {
    let storedUser = makeUser();
    const userRepo = {
      findById: vi.fn(async () => storedUser),
      updateById: vi.fn(async (_id: string, patch: Partial<IUser>) => {
        storedUser = { ...storedUser, ...patch };
        return storedUser;
      }),
    } as unknown as IUserRepository;
    const progressRepo = {
      listByUser: vi.fn(async () => []),
    } as unknown as IProgressRepository;
    const curriculumAI = {
      generateDailySpark: vi.fn(async () => ({
        title: 'Gossip Protocols',
        slug: 'gossip-protocols',
        teaser: 'Spread cluster state epidemically.',
        estimatedSeconds: 60,
        tags: ['Distributed Systems'],
      })),
    } as unknown as ICurriculumProvider;

    const service = new TopicService(userRepo, {} as ITopicRepository, progressRepo, curriculumAI);
    const spark = await service.getOrGenerateDailySpark({
      userId: storedUser.id,
      shuffle: true,
      excludeTitles: ['Consistent Hashing'],
    });

    expect(spark.title).toBe('Gossip Protocols');
    expect(curriculumAI.generateDailySpark).toHaveBeenCalledWith(
      expect.objectContaining({
        shuffle: true,
        excludeTitles: expect.arrayContaining(['Consistent Hashing']),
      })
    );
  });
});
