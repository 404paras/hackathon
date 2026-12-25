import { Router } from 'express';
import type { TopicController } from '../controllers/TopicController.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { dailySparkSchema, topicRequestSchema } from '../validators/topicValidators.js';

export function createTopicRoutes(controller: TopicController): Router {
  const router = Router();
  router.post('/daily', validateBody(dailySparkSchema), asyncHandler(controller.dailySpark));
  router.post('/brief', validateBody(topicRequestSchema), asyncHandler(controller.brief));
  router.post('/deep-dive', validateBody(topicRequestSchema), asyncHandler(controller.deepDive));
  router.post('/quiz', validateBody(topicRequestSchema), asyncHandler(controller.quiz));
  return router;
}
