import { Router } from 'express';
import type { ProgressController } from '../controllers/ProgressController.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { completeProgressSchema } from '../validators/progressValidators.js';

export function createProgressRoutes(controller: ProgressController): Router {
  const router = Router();
  router.post('/complete', validateBody(completeProgressSchema), asyncHandler(controller.complete));
  return router;
}
