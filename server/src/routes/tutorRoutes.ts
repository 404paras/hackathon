import { Router } from 'express';
import type { TutorController } from '../controllers/TutorController.js';
import { requireAuth } from '../middleware/sessionAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { tutorChatSchema } from '../validators/topicValidators.js';

export function createTutorRoutes(controller: TutorController): Router {
  const router = Router();
  router.post('/chat', requireAuth, validateBody(tutorChatSchema), asyncHandler(controller.chat));
  return router;
}
