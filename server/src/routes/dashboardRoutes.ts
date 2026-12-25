import { Router } from 'express';
import type { DashboardController } from '../controllers/DashboardController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createDashboardRoutes(controller: DashboardController): Router {
  const router = Router();
  router.get('/:userId', asyncHandler(controller.getDashboard));
  return router;
}
