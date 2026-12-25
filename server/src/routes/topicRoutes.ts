import { Router } from 'express';
import type { TopicController } from '../controllers/TopicController.js';
import { requireAuth, requireBodyUserOwnership } from '../middleware/sessionAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  dailySparkSchema,
  gameRequestSchema,
  quizRequestSchema,
  topicRequestSchema,
} from '../validators/topicValidators.js';

export function createTopicRoutes(controller: TopicController): Router {
  const router = Router();
  router.post(
    '/daily',
    requireAuth,
    validateBody(dailySparkSchema),
    requireBodyUserOwnership,
    asyncHandler(controller.dailySpark)
  );
  router.post(
    '/brief',
    requireAuth,
    validateBody(topicRequestSchema),
    requireBodyUserOwnership,
    asyncHandler(controller.brief)
  );
  router.post(
    '/deep-dive',
    requireAuth,
    validateBody(topicRequestSchema),
    requireBodyUserOwnership,
    asyncHandler(controller.deepDive)
  );
  router.post(
    '/quiz',
    requireAuth,
    validateBody(quizRequestSchema),
    requireBodyUserOwnership,
    asyncHandler(controller.quiz)
  );
  router.post(
    '/game',
    requireAuth,
    validateBody(gameRequestSchema),
    requireBodyUserOwnership,
    asyncHandler(controller.game)
  );
  router.post(
    '/zine',
    requireAuth,
    validateBody(topicRequestSchema),
    requireBodyUserOwnership,
    asyncHandler(controller.zine)
  );
  return router;
}
