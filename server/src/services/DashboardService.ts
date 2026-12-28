import type {
  ICurriculumProvider,
  IDocumentProvider,
} from '../integrations/sarvam/interfaces.js';
import type { IProgressRepository, IUserRepository } from '../repositories/interfaces.js';
import type {
  IDashboardData,
  IDashboardLearningPath,
  ILearningPath,
  ILearningPathModuleState,
  ISkillMapEdge,
  ISkillMapNode,
  IUserProgress,
  SupportedLang,
} from '../types/domain.js';
import { AppError } from '../utils/AppError.js';
import { toSlug } from '../utils/slug.js';
import type { TopicService } from './TopicService.js';

/**
 * Generates 3 tailored preference-based fallback Learning Paths when the upstream AI provider
 * is temporarily unavailable, ensuring learners always get a Recommended track + 2 alternatives.
 */
export function buildFallbackLearningPaths(
  fieldsOfStudy: string[],
  level: string,
  goals: string[]
): ILearningPath[] {
  const primary = fieldsOfStudy[0] || 'Core Concepts';
  const secondary = fieldsOfStudy[1] || primary;
  const primaryGoal = goals[0] || 'Conceptual Mastery';
  const generatedAt = new Date().toISOString();

  const makePath = (
    id: string,
    title: string,
    focusTag: string,
    description: string,
    recommended: boolean,
    items: Array<{ title: string; summary: string; mins?: number }>
  ): ILearningPath => {
    const modules = items.map((item, idx) => ({
      order: idx + 1,
      slug: toSlug(item.title),
      title: item.title,
      summary: item.summary,
      estimatedMinutes: item.mins ?? 5,
    }));
    return {
      id,
      title,
      focusTag,
      description,
      completionCriteria: `Master all ${modules.length} modules sequentially (2/3 MCQ or Voice Teach-Back) to complete this track.`,
      estimatedMinutes: modules.reduce((acc, m) => acc + m.estimatedMinutes, 0),
      recommended,
      modules,
      generatedAt,
    };
  };

  return [
    makePath(
      toSlug(`${primary}-recommended-track`) || 'recommended-track',
      `${primary} Mastery Track`,
      'Recommended · Flagship',
      `Your primary ${level} track built around ${primary} to help you ${primaryGoal.toLowerCase()}.`,
      true,
      [
        {
          title: `${primary} First Principles`,
          summary: `Build rock-solid intuition on the foundational ideas behind ${primary}.`,
        },
        {
          title: `Core ${primary} Mechanics`,
          summary: `Trace step-by-step how key building blocks operate under the hood.`,
        },
        {
          title: `${primary} Mental Models`,
          summary: `Internalize the high-leverage frameworks experts use to reason fast.`,
        },
        {
          title: `${primary} Trade-Offs & Pitfalls`,
          summary: `Compare competing approaches and dodge classic ${level}-level traps.`,
        },
        {
          title: `Applied ${primary} Scenarios`,
          summary: `Connect every concept together on realistic end-to-end challenges.`,
          mins: 6,
        },
      ]
    ),
    makePath(
      toSlug(`${secondary}-foundations-track`) || 'foundations-track',
      secondary !== primary
        ? `${secondary} Deep-Dive Track`
        : `${primary} Deep Foundations Track`,
      secondary !== primary ? `Focus · ${secondary}` : 'Deep Foundations',
      `Strengthen core intuition and problem-solving speed across ${secondary}.`,
      false,
      [
        {
          title: `${secondary} Building Blocks`,
          summary: `Demystify the core primitives and vocabulary of ${secondary}.`,
        },
        {
          title: `Visualizing ${secondary}`,
          summary: `Turn abstract rules into clear, memorable visual simulations.`,
        },
        {
          title: `${secondary} Patterns`,
          summary: `Recognize recurring structures that appear in exams and real projects.`,
        },
        {
          title: `Debugging ${secondary} Mistakes`,
          summary: `Spot subtle edge cases and false intuitions before they trip you up.`,
        },
        {
          title: `${secondary} Capstone Synthesis`,
          summary: `Synthesize your mental models into fluent explanations.`,
          mins: 6,
        },
      ]
    ),
    makePath(
      toSlug(`${primary}-applied-sprint`) || 'applied-sprint',
      `${primary} Applied Problem Sprint`,
      'Applied Sprint',
      `Fast-paced practical track focused on real-world scenarios, trade-offs, and explain-it-back fluency.`,
      false,
      [
        {
          title: `Real-World ${primary} Architecture`,
          summary: `See how modern teams use ${primary} in production systems.`,
        },
        {
          title: `Scaling ${primary}`,
          summary: `Understand what breaks when complexity or volume grows 10x.`,
        },
        {
          title: `${primary} Case Studies`,
          summary: `Walk through concrete industry examples with clear pros and cons.`,
        },
        {
          title: `${primary} Decision Frameworks`,
          summary: `Choose the right tool or formula under time pressure.`,
        },
        {
          title: `${primary} Rapid Mastery Review`,
          summary: `Lock in crisp interview-ready and exam-ready explanations.`,
          mins: 6,
        },
      ]
    ),
  ];
}

/**
 * Pure sequential-gating helper: computes mastered / active / locked statuses across a track.
 * - Any module whose slug is mastered in `progress` is marked `mastered`.
 * - The FIRST unmastered module in order becomes the sole `active` ("Up Next") module.
 * - Every subsequent unmastered module stays strictly `locked` until earlier modules are mastered.
 */
export function computeLearningPathState(
  path: ILearningPath,
  progress: IUserProgress[]
): IDashboardLearningPath {
  const masteredBySlug = new Map<string, IUserProgress>();
  for (const item of progress) {
    if (item.status === 'mastered') {
      masteredBySlug.set(item.topicSlug, item);
    }
  }

  let activeAssigned = false;
  const modules: ILearningPathModuleState[] = [...path.modules]
    .sort((a, b) => a.order - b.order)
    .map((mod) => {
      const done = masteredBySlug.get(mod.slug);
      if (done) {
        return {
          ...mod,
          status: 'mastered',
          xpEarned: done.xpEarned,
        };
      }
      if (!activeAssigned) {
        activeAssigned = true;
        return { ...mod, status: 'active' };
      }
      return { ...mod, status: 'locked' };
    });

  const completedCount = modules.filter((m) => m.status === 'mastered').length;
  const activeModule = modules.find((m) => m.status === 'active') ?? null;

  return {
    id: path.id || toSlug(path.title) || 'recommended-track',
    title: path.title,
    description: path.description,
    completionCriteria: path.completionCriteria,
    estimatedMinutes: path.estimatedMinutes,
    recommended: Boolean(path.recommended),
    focusTag: path.focusTag || (path.recommended ? 'Recommended' : 'Tailored Track'),
    completedCount,
    totalCount: modules.length,
    isCompleted: modules.length > 0 && completedCount === modules.length,
    activeModule,
    modules,
  };
}

/**
 * Builds the Home Hub dashboard payload:
 * - Independent Today's Daily Spark (strictly governs the Daily Streak!)
 * - Multi-Track Learning Path catalog (1 Recommended + 2 tailored tracks) + active sequential roadmap
 * - Skill Map graph & mastery stats (SRP)
 */
export class DashboardService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly progressRepo: IProgressRepository,
    private readonly topicService: TopicService,
    private readonly curriculumProvider: ICurriculumProvider,
    private readonly documentProvider?: IDocumentProvider
  ) {}

  async createLearningPathFromNotes(params: {
    userId: string;
    buffer: Buffer;
    filename: string;
    mimeType: string;
    language?: SupportedLang;
    contentType?: 'handwritten' | 'mixed' | 'printed';
  }): Promise<{
    path: ILearningPath;
    dashboard: IDashboardData;
    pageCount: number;
    charCount: number;
  }> {
    if (!this.documentProvider) {
      throw new AppError(
        'Document parsing is temporarily unavailable.',
        503,
        'AI_SERVICE_UNAVAILABLE'
      );
    }

    const user = await this.userRepo.findById(params.userId);
    if (!user) throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');

    const extracted = await this.documentProvider.extractText({
      buffer: params.buffer,
      filename: params.filename,
      mimeType: params.mimeType,
      language: params.language ?? user.preferredLang,
      contentType: params.contentType ?? 'mixed',
    });

    const newPath = await this.curriculumProvider.generateLearningPathFromNotes({
      notesText: extracted.text,
      sourceFilename: params.filename,
      level: user.level,
      preferredLang: user.preferredLang,
    });

    const existingPaths = Array.isArray(user.learningPaths)
      ? user.learningPaths.filter((p) => p && Array.isArray(p.modules) && p.modules.length > 0)
      : [];

    const nextPaths = [newPath, ...existingPaths].slice(0, 12);

    await this.userRepo.updateById(user.id, {
      learningPaths: nextPaths,
      activeLearningPathId: newPath.id,
      learningPath: newPath,
    });

    const dashboard = await this.getDashboard(user.id);
    return {
      path: newPath,
      dashboard,
      pageCount: extracted.pageCount,
      charCount: extracted.text.length,
    };
  }

  /**
   * Forces generation of 3 brand-new preference-matched Learning Paths (avoiding prior titles),
   * persists them as the user's catalog, and returns the updated Dashboard payload.
   * Earned XP, Streaks & Mastery Seals are never touched.
   */
  async regenerateLearningPaths(userId: string): Promise<IDashboardData> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');

    const fields =
      user.fieldsOfStudy && user.fieldsOfStudy.length > 0
        ? user.fieldsOfStudy
        : [user.fieldOfStudy];
    const goals = user.goals && user.goals.length > 0 ? user.goals : [user.goal];
    const excludeTitles = (user.learningPaths ?? []).map((p) => p.title).filter(Boolean);

    let freshPaths: ILearningPath[];
    try {
      freshPaths = await this.curriculumProvider.generateLearningPaths({
        fieldsOfStudy: fields,
        level: user.level,
        goals,
        excludeTitles,
      });
    } catch {
      freshPaths = buildFallbackLearningPaths(fields, user.level, goals);
    }

    const salt = Date.now().toString(36).slice(-3);
    const normalized = freshPaths.map((p, idx) => ({
      ...p,
      id: `${p.id || toSlug(p.title) || `track-${idx + 1}`}-${salt}`,
      recommended: idx === 0,
    }));

    await this.userRepo.updateById(user.id, {
      learningPaths: normalized,
      activeLearningPathId: normalized[0].id,
      learningPath: normalized[0],
    });

    return this.getDashboard(user.id);
  }

  async getDashboard(userId: string): Promise<IDashboardData> {
    let user = await this.userRepo.findById(userId);
    if (!user) throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');

    const progress = await this.progressRepo.listByUser(user.id);

    // Ensure the learner has a 3-track preference-based Learning Path catalog
    let rawPaths: ILearningPath[] = Array.isArray(user.learningPaths)
      ? user.learningPaths.filter((p) => p && Array.isArray(p.modules) && p.modules.length > 0)
      : [];

    if (rawPaths.length < 2) {
      const fields =
        user.fieldsOfStudy && user.fieldsOfStudy.length > 0
          ? user.fieldsOfStudy
          : [user.fieldOfStudy];
      const goals = user.goals && user.goals.length > 0 ? user.goals : [user.goal];

      try {
        rawPaths = await this.curriculumProvider.generateLearningPaths({
          fieldsOfStudy: fields,
          level: user.level,
          goals,
        });
      } catch {
        rawPaths = buildFallbackLearningPaths(fields, user.level, goals);
      }

      // Normalize IDs & preserve existing legacy single path if needed
      rawPaths = rawPaths.map((p, idx) => ({
        ...p,
        id: p.id || toSlug(p.title) || `track-${idx + 1}`,
        recommended: idx === 0,
      }));

      const currentActiveId = user.activeLearningPathId;
      const nextActiveId =
        rawPaths.find((p) => p.id === currentActiveId)?.id ?? rawPaths[0].id;
      const nextActivePath = rawPaths.find((p) => p.id === nextActiveId) ?? rawPaths[0];

      const updatedUser = await this.userRepo.updateById(user.id, {
        learningPaths: rawPaths,
        activeLearningPathId: nextActiveId,
        learningPath: nextActivePath,
      });
      if (updatedUser) user = updatedUser;
    }

    const learningPaths = rawPaths.map((p) => computeLearningPathState(p, progress));
    const activeLearningPathId =
      learningPaths.find((p) => p.id === user.activeLearningPathId)?.id ?? learningPaths[0].id;
    const learningPath =
      learningPaths.find((p) => p.id === activeLearningPathId) ?? learningPaths[0];

    // Independent Daily Spark (completing Today's Daily Spark is what grows the Daily Streak!)
    const dailySpark = await this.topicService.getOrGenerateDailySpark({
      userId: user.id,
      shuffle: false,
      excludeTitles: [],
    });

    const mastered = progress.filter((p) => p.status === 'mastered');
    const scored = progress.filter((p) => p.mcqScore !== null && p.mcqTotal > 0);
    const quizAccuracy = scored.length
      ? Math.round(
          (scored.reduce((acc, p) => acc + (p.mcqScore ?? 0) / p.mcqTotal, 0) / scored.length) * 100
        )
      : 0;

    const nodes: ISkillMapNode[] = learningPath.modules.map((m) => ({
      slug: m.slug,
      title: m.title,
      status: m.status,
      ...(m.xpEarned !== undefined ? { xpEarned: m.xpEarned } : {}),
    }));

    const edges: ISkillMapEdge[] = [];
    for (let i = 0; i < nodes.length - 1; i++) {
      edges.push({ from: nodes[i].slug, to: nodes[i + 1].slug });
    }

    return {
      user,
      dailySpark,
      learningPath,
      learningPaths,
      activeLearningPathId,
      progress,
      skillMap: { nodes, edges },
      stats: {
        masteredCount: mastered.length,
        quizAccuracy,
        streakCount: user.streakCount,
        totalXp: user.totalXp,
      },
    };
  }
}
