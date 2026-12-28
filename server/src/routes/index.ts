import { Router, type RequestHandler } from 'express';
import type { AppContainer } from '../container.js';
import { createAuthRoutes } from './authRoutes.js';
import { createDashboardRoutes } from './dashboardRoutes.js';
import { createNotesRoutes } from './notesRoutes.js';
import { createProgressRoutes } from './progressRoutes.js';
import { createSarvamRoutes } from './sarvamRoutes.js';
import { createTopicRoutes } from './topicRoutes.js';
import { createTutorRoutes } from './tutorRoutes.js';

export interface ApiLimiters {
  general: RequestHandler;
  auth: RequestHandler;
  ai: RequestHandler;
}

export function createApiRouter(container: AppContainer, limiters?: ApiLimiters): Router {
  const router = Router();
  const noop: RequestHandler = (_req, _res, next) => next();
  const authLimiter = limiters?.auth ?? noop;
  const aiLimiter = limiters?.ai ?? noop;

  router.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  router.use('/auth', createAuthRoutes(container.controllers.auth, authLimiter));
  router.use('/dashboard', createDashboardRoutes(container.controllers.dashboard, aiLimiter));
  router.use('/topics', aiLimiter, createTopicRoutes(container.controllers.topic));
  router.use('/tutor', aiLimiter, createTutorRoutes(container.controllers.tutor));
  router.use('/sarvam', aiLimiter, createSarvamRoutes(container.controllers.sarvam));
  router.use('/notes', aiLimiter, createNotesRoutes(container.controllers.notes));
  router.use('/progress', createProgressRoutes(container.controllers.progress));

  return router;
}
