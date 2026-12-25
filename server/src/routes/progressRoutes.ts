import { Router } from 'express';
import type { ProgressController } from '../controllers/ProgressController.js';
import { requireAuth, requireBodyUserOwnership } from '../middleware/sessionAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  completeProgressSchema,
  gameCompleteSchema,
  zineCollectSchema,
} from '../validators/progressValidators.js';

export function createProgressRoutes(controller: ProgressController): Router {
  const router = Router();
  router.post(
    '/complete',
    requireAuth,
    validateBody(completeProgressSchema),
    requireBodyUserOwnership,
    asyncHandler(controller.complete)
  );
  router.post(
    '/game-complete',
    requireAuth,
    validateBody(gameCompleteSchema),
    requireBodyUserOwnership,
    asyncHandler(controller.completeGame)
  );
  router.post(
    '/zine-collect',
    requireAuth,
    validateBody(zineCollectSchema),
    requireBodyUserOwnership,
    asyncHandler(controller.collectZine)
  );
  return router;
}
