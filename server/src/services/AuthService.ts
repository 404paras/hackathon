import type {
  IProgressRepository,
  ITopicRepository,
  IUserRepository,
} from '../repositories/interfaces.js';
import {
  buildDemoUserSeed,
  DEMO_CONSISTENT_HASHING_BRIEF,
  DEMO_CONSISTENT_HASHING_DEEP_DIVE,
  DEMO_CONSISTENT_HASHING_GAMES,
  DEMO_CONSISTENT_HASHING_QUIZ,
  DEMO_EMAIL,
  DEMO_MASTERED_TOPICS,
  DEMO_ZINE_PAGES,
} from '../repositories/demoSeed.js';
import type { GameFormat, IUser, SkillLevel, SupportedLang } from '../types/domain.js';
import { DEEP_DIVE_VERSION } from '../integrations/sarvam/deepDiveSanitizer.js';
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

  async getUserById(userId: string): Promise<IUser> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
    }
    return user;
  }

  async loginByEmail(email: string): Promise<{ found: boolean; user: IUser | null }> {
    const existing = await this.userRepo.findByEmail(email.trim().toLowerCase());
    return { found: Boolean(existing), user: existing };
  }

  async onboardUser(input: {
    name: string;
    email: string;
    fieldOfStudy: string;
    fieldsOfStudy?: string[];
    level: SkillLevel;
    goal: string;
    goals?: string[];
    preferredLang: SupportedLang;
  }): Promise<IUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.userRepo.findByEmail(normalizedEmail);
    if (existing) {
      throw new AppError(
        'An account with this email already exists. Please sign in instead.',
        409,
        'EMAIL_ALREADY_EXISTS'
      );
    }

    const cleanFields = Array.from(
      new Set(
        (input.fieldsOfStudy && input.fieldsOfStudy.length > 0
          ? input.fieldsOfStudy
          : [input.fieldOfStudy]
        )
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 3);

    const cleanGoals = Array.from(
      new Set(
        (input.goals && input.goals.length > 0 ? input.goals : [input.goal])
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 2);

    return this.userRepo.upsertByEmail({
      ...input,
      email: normalizedEmail,
      fieldsOfStudy: cleanFields,
      fieldOfStudy: cleanFields.join(', '),
      goals: cleanGoals,
      goal: cleanGoals.join(' · '),
      learningPath: null,
      learningPaths: [],
      activeLearningPathId: null,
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
      // Staggered mastery dates so the Home "Memory check" has something to resurface.
      const DAY_MS = 24 * 60 * 60 * 1000;
      const daysAgo = [8, 6, 5, 4];
      await Promise.all(
        DEMO_MASTERED_TOPICS.map((item, i) =>
          this.progressRepo.upsert(demoUser!.id, item.topicSlug, {
            topicTitle: item.topicTitle,
            status: 'mastered',
            mcqScore: item.mcqScore,
            mcqTotal: item.mcqTotal,
            voiceScore: item.voiceScore,
            voiceTranscript: null,
            voiceFeedback: null,
            xpEarned: item.xpEarned,
            masteredAt: new Date(Date.now() - (daysAgo[i] ?? 4) * DAY_MS).toISOString(),
            gamesPlayed: [],
            zineCollected: item.zineCollected ?? false,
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
    patch: Partial<
      Pick<IUser, 'preferredLang' | 'level' | 'fieldOfStudy' | 'fieldsOfStudy' | 'goal' | 'goals'>
    >
  ): Promise<IUser> {
    const existing = await this.userRepo.findById(userId);
    if (!existing) {
      throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
    }

    const nextPatch: Partial<IUser> = { ...patch };

    if (patch.fieldsOfStudy && patch.fieldsOfStudy.length > 0) {
      const cleanFields = Array.from(
        new Set(patch.fieldsOfStudy.map((s) => s.trim()).filter(Boolean))
      ).slice(0, 3);
      nextPatch.fieldsOfStudy = cleanFields;
      nextPatch.fieldOfStudy = cleanFields.join(', ');
    } else if (patch.fieldOfStudy) {
      nextPatch.fieldsOfStudy = [patch.fieldOfStudy.trim()];
      nextPatch.fieldOfStudy = patch.fieldOfStudy.trim();
    }

    if (patch.goals && patch.goals.length > 0) {
      const cleanGoals = Array.from(
        new Set(patch.goals.map((s) => s.trim()).filter(Boolean))
      ).slice(0, 2);
      nextPatch.goals = cleanGoals;
      nextPatch.goal = cleanGoals.join(' · ');
    } else if (patch.goal) {
      nextPatch.goals = [patch.goal.trim()];
      nextPatch.goal = patch.goal.trim();
    }

    const prevFields = (existing.fieldsOfStudy ?? [existing.fieldOfStudy])
      .map((s) => s.trim().toLowerCase())
      .join('|');
    const newFields = (nextPatch.fieldsOfStudy ?? existing.fieldsOfStudy ?? [existing.fieldOfStudy])
      .map((s) => s.trim().toLowerCase())
      .join('|');

    const prevGoals = (existing.goals ?? [existing.goal])
      .map((s) => s.trim().toLowerCase())
      .join('|');
    const newGoals = (nextPatch.goals ?? existing.goals ?? [existing.goal])
      .map((s) => s.trim().toLowerCase())
      .join('|');

    const trackChanged =
      prevFields !== newFields ||
      prevGoals !== newGoals ||
      (nextPatch.level !== undefined && nextPatch.level !== existing.level);

    // Changing Field, Level, or Goal resets ONLY the Learning Path catalog & Daily Spark (XP, Streak & Stamps stay safe)
    if (trackChanged) {
      nextPatch.learningPath = null;
      nextPatch.learningPaths = [];
      nextPatch.activeLearningPathId = null;
      nextPatch.dailySparkTitle = '';
      nextPatch.dailySparkTeaser = '';
      nextPatch.dailySparkDate = '';
    }

    const updated = await this.userRepo.updateById(userId, nextPatch);
    if (!updated) {
      throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
    }
    return updated;
  }

  async switchActiveLearningPath(userId: string, pathId: string): Promise<IUser> {
    const existing = await this.userRepo.findById(userId);
    if (!existing) {
      throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
    }

    const paths = existing.learningPaths ?? (existing.learningPath ? [existing.learningPath] : []);
    const target = paths.find((p) => p.id === pathId);
    if (!target) {
      throw new AppError('Requested learning path was not found.', 404, 'LEARNING_PATH_NOT_FOUND');
    }

    const updated = await this.userRepo.updateById(userId, {
      activeLearningPathId: target.id,
      learningPath: target,
    });
    if (!updated) {
      throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
    }
    return updated;
  }

  private async ensureDemoTopicCached(): Promise<void> {
    const existing = await this.topicRepo.findByKey('consistent-hashing', 'intermediate', 'practical');
    if (
      existing?.brief?.diagram?.exampleInput &&
      existing?.deepDive?.version === DEEP_DIVE_VERSION &&
      existing?.quiz &&
      existing?.games &&
      Object.keys(existing.games).length >= 2
    ) {
      return;
    }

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

    // Pre-cache 2 arcade cabinets so the demo Arcade tab plays instantly
    for (const [format, game] of Object.entries(DEMO_CONSISTENT_HASHING_GAMES) as [
      GameFormat,
      NonNullable<(typeof DEMO_CONSISTENT_HASHING_GAMES)[GameFormat]>,
    ][]) {
      if (!game) continue;
      await this.topicRepo.saveGame('consistent-hashing', 'intermediate', 'practical', format, game);
    }

    // Pre-mint zine pages for the demo persona's already-collected comic pages
    for (const { slug, zine } of DEMO_ZINE_PAGES) {
      await this.topicRepo.saveZine(slug, 'intermediate', 'practical', zine);
    }
  }
}
