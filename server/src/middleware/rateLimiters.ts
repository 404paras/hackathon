import { rateLimit } from 'express-rate-limit';

function buildLimiter(windowMs: number, limit: number, message: string) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: message, code: 'RATE_LIMITED' },
  });
}

export function createRateLimiters() {
  return {
    /** Baseline protection across all API routes. */
    general: buildLimiter(
      15 * 60 * 1000,
      240,
      'Too many requests. Please slow down and try again shortly.'
    ),
    /** Stricter protection on sign-in, onboarding, and demo entry. */
    auth: buildLimiter(
      15 * 60 * 1000,
      40,
      'Too many authentication attempts. Please wait a few minutes.'
    ),
    /** Protects paid AI/speech endpoints from quota abuse. */
    ai: buildLimiter(
      15 * 60 * 1000,
      90,
      'Too many AI requests in a short period. Please wait a moment.'
    ),
  };
}
