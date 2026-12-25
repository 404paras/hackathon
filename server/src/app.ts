import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import type { AppContainer } from './container.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/index.js';

/**
 * Creates a configured Express application instance (separated from `.listen()` for testability).
 */
export function createApp(container: AppContainer) {
  const app = express();

  const allowedOrigins = env.CLIENT_URL.split(',').map((s) => s.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, true); // Permissive in hackathon dev; tighten via CLIENT_URL in prod
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use('/api', createApiRouter(container));

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);
  return app;
}
