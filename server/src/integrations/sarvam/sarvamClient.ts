import { AsyncLocalStorage } from 'node:async_hooks';
import { SarvamAIClient } from 'sarvamai';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { summarizeSafeError } from '../../utils/logRedactor.js';

let defaultClientInstance: SarvamAIClient | null = null;
const requestApiKeyContext = new AsyncLocalStorage<string>();

/**
 * Executes a request handler with a per-request user-provided Sarvam API key
 * (decrypted from the user's HttpOnly AES-256-GCM cookie).
 */
export function runWithSarvamApiKey<T>(apiKey: string | undefined, fn: () => T): T {
  if (!apiKey) return fn();
  return requestApiKeyContext.run(apiKey, fn);
}

/**
 * Returns the active `SarvamAIClient` — preferring a verified per-request user key
 * when present, otherwise falling back to the server's configured singleton client.
 * Never discloses internal configuration variable names or `.env` details to clients.
 */
export function getSarvamClient(): SarvamAIClient {
  const userKey = requestApiKeyContext.getStore();
  if (userKey) {
    return new SarvamAIClient({
      apiSubscriptionKey: userKey,
      // Long generations (Deep Dive) need headroom, but 50s x 3 attempts left learners waiting ~2.5 min.
      timeoutInSeconds: 45,
      maxRetries: 1,
    });
  }

  if (!env.SARVAM_API_KEY) {
    console.error('[AI Config] Upstream AI credentials are not configured on this server.');
    throw new AppError(
      'AI service is temporarily unavailable. You can add your own Sarvam API key in Preferences.',
      503,
      'AI_SERVICE_UNAVAILABLE'
    );
  }
  if (!defaultClientInstance) {
    defaultClientInstance = new SarvamAIClient({
      apiSubscriptionKey: env.SARVAM_API_KEY,
      // Long generations (Deep Dive) need headroom, but 50s x 3 attempts left learners waiting ~2.5 min.
      timeoutInSeconds: 45,
      maxRetries: 1,
    });
  }
  return defaultClientInstance;
}

/**
 * Sends a lightweight live verification request to Sarvam AI to confirm a user-supplied
 * API key is genuinely valid before accepting and encrypting it.
 */
export async function verifySarvamApiKey(candidateKey: string): Promise<boolean> {
  const cleanKey = candidateKey.trim();
  if (!cleanKey || cleanKey.length < 12) return false;

  const testClient = new SarvamAIClient({
    apiSubscriptionKey: cleanKey,
    timeoutInSeconds: 15,
    maxRetries: 0,
  });

  try {
    const res = await testClient.chat.completionsV2({
      model: 'sarvam-105b',
      reasoning_effort: 'none',
      messages: [{ role: 'user', content: 'Reply with OK.' }],
      max_tokens: 5,
      temperature: 0,
    });
    return Boolean(res?.choices && res.choices.length > 0);
  } catch (err) {
    console.warn(`[BYOK Verify] Candidate key rejected: ${summarizeSafeError(err)}`);
    return false;
  }
}

/**
 * Maps upstream AI HTTP error codes (401/402/403/429) to safe, non-leaky operational AppErrors.
 * Detailed sanitized diagnostics remain strictly in server logs.
 */
export function mapSarvamError(err: unknown, context: string): AppError {
  if (err instanceof AppError) return err;

  const statusCode =
    typeof err === 'object' && err !== null && 'statusCode' in err
      ? Number((err as { statusCode?: number }).statusCode)
      : undefined;

  console.error(
    `[AI Upstream Error:${context}] status=${statusCode ?? 'unknown'} ${summarizeSafeError(err)}`
  );

  if (statusCode === 401 || statusCode === 402 || statusCode === 403) {
    return new AppError(
      'AI service is temporarily unavailable. You can add your own Sarvam API key in Preferences.',
      503,
      'AI_SERVICE_UNAVAILABLE'
    );
  }
  if (statusCode === 429) {
    return new AppError(
      'Too many AI requests right now. Retry shortly or add your own Sarvam API key in Preferences.',
      429,
      'AI_RATE_LIMITED'
    );
  }

  return new AppError(
    'AI service encountered a temporary error. Please try again.',
    502,
    'AI_UPSTREAM_ERROR'
  );
}
