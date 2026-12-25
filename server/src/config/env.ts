import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root `.env` first, then optional `server/.env` override
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Validated runtime environment configuration.
 * Secrets such as SARVAM_API_KEY remain strictly on the server.
 */
export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 4000,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  SARVAM_API_KEY: (process.env.SARVAM_API_KEY || '').trim(),
  MONGODB_URI: (process.env.MONGODB_URI || '').trim(),
} as const;
