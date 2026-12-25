import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import type { AppContainer } from './container.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createRateLimiters } from './middleware/rateLimiters.js';
import { createApiRouter } from './routes/index.js';
import { AppError } from './utils/AppError.js';

/**
 * Creates a configured Express application instance (separated from `.listen()` for testability).
 * Hardened with Helmet security headers, strict CORS allowlisting, tiered rate limits,
 * and tight JSON body caps.
 */
export function createApp(container: AppContainer) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = env.CLIENT_URL.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow non-browser / same-origin requests with no Origin header (e.g., server health checks, Vite proxy)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new AppError('Origin not allowed by CORS policy.', 403, 'CORS_FORBIDDEN'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    })
  );

  app.use(express.json({ limit: '100kb' }));

  const limiters = createRateLimiters();
  app.use('/api', limiters.general, createApiRouter(container, limiters));

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);
  return app;
}
