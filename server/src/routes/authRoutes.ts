import { Router, type RequestHandler } from 'express';
import type { AuthController } from '../controllers/AuthController.js';
import { requireAuth, requireParamOwnership } from '../middleware/sessionAuth.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  demoAuthSchema,
  loginByEmailSchema,
  onboardSchema,
  sarvamKeySchema,
  switchLearningPathSchema,
  updateProfileSchema,
} from '../validators/authValidators.js';

export function createAuthRoutes(
  controller: AuthController,
  authLimiter?: RequestHandler
): Router {
  const router = Router();
  const limit: RequestHandler = authLimiter ?? ((_req, _res, next) => next());

  router.post('/login', limit, validateBody(loginByEmailSchema), asyncHandler(controller.login));
  router.post('/onboard', limit, validateBody(onboardSchema), asyncHandler(controller.onboard));
  router.post('/demo', limit, validateBody(demoAuthSchema), asyncHandler(controller.demo));
  router.get('/me', requireAuth, asyncHandler(controller.me));
  router.post('/logout', asyncHandler(controller.logout));
  router.patch(
    '/profile/:userId',
    requireAuth,
    requireParamOwnership('userId'),
    validateBody(updateProfileSchema),
    asyncHandler(controller.updateProfile)
  );
  router.patch(
    '/learning-path',
    requireAuth,
    validateBody(switchLearningPathSchema),
    asyncHandler(controller.switchLearningPath)
  );
  router.get('/sarvam-key', requireAuth, asyncHandler(controller.getSarvamKeyStatus));
  router.post(
    '/sarvam-key',
    limit,
    requireAuth,
    validateBody(sarvamKeySchema),
    asyncHandler(controller.saveSarvamKey)
  );
  router.delete('/sarvam-key', requireAuth, asyncHandler(controller.removeSarvamKey));
  return router;
}
