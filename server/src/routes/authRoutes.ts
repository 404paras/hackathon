import { Router } from 'express';
import type { AuthController } from '../controllers/AuthController.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { demoAuthSchema, onboardSchema, updateProfileSchema } from '../validators/authValidators.js';

export function createAuthRoutes(controller: AuthController): Router {
  const router = Router();
  router.post('/onboard', validateBody(onboardSchema), asyncHandler(controller.onboard));
  router.post('/demo', validateBody(demoAuthSchema), asyncHandler(controller.demo));
  router.patch('/profile/:userId', validateBody(updateProfileSchema), asyncHandler(controller.updateProfile));
  return router;
}
