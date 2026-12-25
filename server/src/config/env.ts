import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root `.env` first, then optional `server/.env` override
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const configuredSessionSecret = (process.env.SESSION_SECRET || '').trim();
const fallbackSessionSecret = crypto.randomBytes(32).toString('hex');

if (!configuredSessionSecret && process.env.NODE_ENV === 'production') {
  console.warn(
    '[Security] SESSION_SECRET is not set in production; using an ephemeral per-process secret.'
  );
}

/**
 * Validated runtime environment configuration.
 * All secrets remain strictly on the server and are never exposed in HTTP responses.
 */
export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 4000,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  SARVAM_API_KEY: (process.env.SARVAM_API_KEY || '').trim(),
  MONGODB_URI: (process.env.MONGODB_URI || '').trim(),
  SESSION_SECRET: configuredSessionSecret || fallbackSessionSecret,
} as const;
