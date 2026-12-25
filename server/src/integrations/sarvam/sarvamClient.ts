import { SarvamAIClient } from 'sarvamai';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';

let clientInstance: SarvamAIClient | null = null;

/**
 * Returns the lazily initialized singleton official `SarvamAIClient`.
 */
export function getSarvamClient(): SarvamAIClient {
  if (!env.SARVAM_API_KEY) {
    throw new AppError(
      'SARVAM_API_KEY is not configured in .env.',
      500,
      'SARVAM_KEY_MISSING'
    );
  }
  if (!clientInstance) {
    clientInstance = new SarvamAIClient({
      apiSubscriptionKey: env.SARVAM_API_KEY,
      timeoutInSeconds: 50,
      maxRetries: 2,
    });
  }
  return clientInstance;
}

/**
 * Maps Sarvam API HTTP error codes (401/402/403/429) to clean operational AppErrors.
 */
export function mapSarvamError(err: unknown, context: string): AppError {
  if (err instanceof AppError) return err;

  const statusCode =
    typeof err === 'object' && err !== null && 'statusCode' in err
      ? Number((err as { statusCode?: number }).statusCode)
      : undefined;

  const message = err instanceof Error ? err.message : String(err);

  if (statusCode === 402) {
    return new AppError(
      'Sarvam AI credits are exhausted. Please top up your Sarvam dashboard.',
      402,
      'SARVAM_CREDITS_EXHAUSTED'
    );
  }
  if (statusCode === 401 || statusCode === 403) {
    return new AppError(
      'Sarvam AI rejected the API key. Check SARVAM_API_KEY in .env.',
      403,
      'SARVAM_AUTH_FAILED'
    );
  }
  if (statusCode === 429) {
    return new AppError(
      'Sarvam AI rate limit reached. Please retry in a few seconds.',
      429,
      'SARVAM_RATE_LIMITED'
    );
  }

  console.error(`[Sarvam Error:${context}]`, message);
  return new AppError(
    `Sarvam AI failed during ${context}. Please try again.`,
    502,
    'SARVAM_UPSTREAM_ERROR'
  );
}
