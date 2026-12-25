import type { IProgressRepository, IUserRepository } from '../repositories/interfaces.js';
import type { IDashboardData, ISkillMapEdge, ISkillMapNode } from '../types/domain.js';
import { AppError } from '../utils/AppError.js';
import { toSlug } from '../utils/slug.js';
import type { TopicService } from './TopicService.js';

/**
 * Builds the Home Hub dashboard payload: Daily Spark, Skill Map graph, and mastery stats (SRP).
 */
export class DashboardService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly progressRepo: IProgressRepository,
    private readonly topicService: TopicService
  ) {}

  async getDashboard(userId: string): Promise<IDashboardData> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');

    const [dailySpark, progress] = await Promise.all([
      this.topicService.getOrGenerateDailySpark({
        userId: user.id,
        shuffle: false,
        excludeTitles: [],
      }),
      this.progressRepo.listByUser(user.id),
    ]);

    const mastered = progress.filter((p) => p.status === 'mastered');
    const scored = progress.filter((p) => p.mcqScore !== null && p.mcqTotal > 0);
    const quizAccuracy = scored.length
      ? Math.round(
          (scored.reduce((acc, p) => acc + (p.mcqScore ?? 0) / p.mcqTotal, 0) / scored.length) * 100
        )
      : 0;

    const nodes: ISkillMapNode[] = [];
    const edges: ISkillMapEdge[] = [];
    const seen = new Set<string>();

    // Add up to 4 most recent mastered nodes
    for (const item of mastered.slice(0, 4)) {
      seen.add(item.topicSlug);
      nodes.push({
        slug: item.topicSlug,
        title: item.topicTitle,
        status: 'mastered',
        xpEarned: item.xpEarned,
      });
    }

    // Add Active Daily Spark node if not already mastered
    if (!seen.has(dailySpark.slug)) {
      seen.add(dailySpark.slug);
      nodes.push({
        slug: dailySpark.slug,
        title: dailySpark.title,
        status: 'active',
      });
    }

    // Add 1 upcoming suggested node based on field
    const nextTitle = user.isDemo
      ? 'Database Sharding'
      : `Applied ${user.fieldOfStudy.split('—')[0].trim()} Mastery`;
    const nextSlug = toSlug(nextTitle);
    if (!seen.has(nextSlug)) {
      nodes.push({
        slug: nextSlug,
        title: nextTitle,
        status: 'locked',
      });
    }

    // Chain edges sequentially across the Skill Map
    for (let i = 0; i < nodes.length - 1; i++) {
      edges.push({ from: nodes[i].slug, to: nodes[i + 1].slug });
    }

    return {
      user,
      dailySpark,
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
