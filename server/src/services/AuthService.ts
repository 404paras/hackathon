import type {
  IProgressRepository,
  ITopicRepository,
  IUserRepository,
} from '../repositories/interfaces.js';
import {
  buildDemoUserSeed,
  DEMO_CONSISTENT_HASHING_BRIEF,
  DEMO_CONSISTENT_HASHING_DEEP_DIVE,
  DEMO_CONSISTENT_HASHING_QUIZ,
  DEMO_EMAIL,
  DEMO_MASTERED_TOPICS,
} from '../repositories/demoSeed.js';
import type { IUser, SkillLevel, SupportedLang } from '../types/domain.js';
import { AppError } from '../utils/AppError.js';

/**
 * Handles lightweight learner onboarding, profile updates, and 1-Click Live Demo seeding (SRP + DIP).
 */
export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly progressRepo: IProgressRepository,
    private readonly topicRepo: ITopicRepository
  ) {}

  async loginByEmail(email: string): Promise<{ found: boolean; user: IUser | null }> {
    const existing = await this.userRepo.findByEmail(email.trim().toLowerCase());
    return { found: Boolean(existing), user: existing };
  }

  async onboardUser(input: {
    name: string;
    email: string;
    fieldOfStudy: string;
    level: SkillLevel;
    goal: string;
    preferredLang: SupportedLang;
  }): Promise<IUser> {
    return this.userRepo.upsertByEmail({
      ...input,
      isDemo: false,
    });
  }

  async getOrCreateDemoUser(reset = false): Promise<IUser> {
    let demoUser = await this.userRepo.findByEmail(DEMO_EMAIL);

    if (demoUser && reset) {
      await this.progressRepo.deleteAllByUser(demoUser.id);
      await this.userRepo.deleteByEmail(DEMO_EMAIL);
      demoUser = null;
    }

    if (!demoUser) {
      demoUser = await this.userRepo.upsertByEmail(buildDemoUserSeed());

      // Seed 4 mastered topics so the Skill Map and Stamp Book shine immediately
      const nowIso = new Date().toISOString();
      await Promise.all(
        DEMO_MASTERED_TOPICS.map((item) =>
          this.progressRepo.upsert(demoUser!.id, item.topicSlug, {
            topicTitle: item.topicTitle,
            status: 'mastered',
            mcqScore: item.mcqScore,
            mcqTotal: item.mcqTotal,
            voiceScore: item.voiceScore,
            voiceTranscript: null,
            voiceFeedback: null,
            xpEarned: item.xpEarned,
            masteredAt: nowIso,
          })
        )
      );
    }

    // Ensure the starter "Consistent Hashing" topic is pre-cached for instant Demo speed
    await this.ensureDemoTopicCached();
    return demoUser;
  }

  async updateProfile(
    userId: string,
    patch: Partial<Pick<IUser, 'preferredLang' | 'level' | 'fieldOfStudy' | 'goal'>>
  ): Promise<IUser> {
    const updated = await this.userRepo.updateById(userId, patch);
    if (!updated) {
      throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
    }
    return updated;
  }

  private async ensureDemoTopicCached(): Promise<void> {
    const existing = await this.topicRepo.findByKey('consistent-hashing', 'intermediate', 'practical');
    if (existing?.brief && existing?.deepDive && existing?.quiz) return;

    await this.topicRepo.saveBrief({
      slug: 'consistent-hashing',
      title: 'Consistent Hashing',
      field: 'Computer Science — System Design',
      level: 'intermediate',
      style: 'practical',
      brief: DEMO_CONSISTENT_HASHING_BRIEF,
    });
    await this.topicRepo.saveDeepDive(
      'consistent-hashing',
      'intermediate',
      'practical',
      DEMO_CONSISTENT_HASHING_DEEP_DIVE
    );
    await this.topicRepo.saveQuiz(
      'consistent-hashing',
      'intermediate',
      'practical',
      DEMO_CONSISTENT_HASHING_QUIZ
    );
  }
}
