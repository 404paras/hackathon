import { Router } from 'express';
import { getDatabaseMode } from '../config/db.js';
import { env } from '../config/env.js';
import type { AppContainer } from '../container.js';
import { createAuthRoutes } from './authRoutes.js';
import { createDashboardRoutes } from './dashboardRoutes.js';
import { createProgressRoutes } from './progressRoutes.js';
import { createSarvamRoutes } from './sarvamRoutes.js';
import { createTopicRoutes } from './topicRoutes.js';
import { createTutorRoutes } from './tutorRoutes.js';

export function createApiRouter(container: AppContainer): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'brainarcade-server',
      sarvamConfigured: Boolean(env.SARVAM_API_KEY),
      dbMode: getDatabaseMode(),
      timestamp: new Date().toISOString(),
    });
  });

  router.use('/auth', createAuthRoutes(container.controllers.auth));
  router.use('/dashboard', createDashboardRoutes(container.controllers.dashboard));
  router.use('/topics', createTopicRoutes(container.controllers.topic));
  router.use('/tutor', createTutorRoutes(container.controllers.tutor));
  router.use('/sarvam', createSarvamRoutes(container.controllers.sarvam));
  router.use('/progress', createProgressRoutes(container.controllers.progress));

  return router;
}
