import { Router, type RequestHandler } from 'express';
import type { DashboardController } from '../controllers/DashboardController.js';
import { requireAuth, requireParamOwnership } from '../middleware/sessionAuth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createDashboardRoutes(
  controller: DashboardController,
  aiLimiter?: RequestHandler
): Router {
  const router = Router();
  const limit: RequestHandler = aiLimiter ?? ((_req, _res, next) => next());

  router.get(
    '/:userId',
    requireAuth,
    requireParamOwnership('userId'),
    asyncHandler(controller.getDashboard)
  );
  router.post(
    '/:userId/regenerate-paths',
    limit,
    requireAuth,
    requireParamOwnership('userId'),
    asyncHandler(controller.regeneratePaths)
  );
  return router;
}
