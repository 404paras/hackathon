import mongoose from 'mongoose';
import { summarizeSafeError } from '../utils/logRedactor.js';
import { env } from './env.js';

export type DatabaseMode = 'mongodb' | 'memory';

let activeDbMode: DatabaseMode = 'memory';

/**
 * Connects to MongoDB via Mongoose when `MONGODB_URI` is configured.
 * Gracefully falls back to the in-memory store when `MONGODB_URI` is omitted in local dev.
 */
export async function connectDatabase(): Promise<DatabaseMode> {
  if (!env.MONGODB_URI) {
    console.warn('[DB] MONGODB_URI not set — running with pre-seeded in-memory store.');
    activeDbMode = 'memory';
    return activeDbMode;
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 6000,
    });
    activeDbMode = 'mongodb';
    const dbName = mongoose.connection.db?.databaseName ?? 'unknown';
    console.log(`[DB] Connected to MongoDB successfully (db: ${dbName}).`);
    return activeDbMode;
  } catch (err) {
    console.error(
      '[DB] Database connection failed — falling back to in-memory store:',
      summarizeSafeError(err)
    );
    activeDbMode = 'memory';
    return activeDbMode;
  }
}

export function getDatabaseMode(): DatabaseMode {
  return activeDbMode;
}
