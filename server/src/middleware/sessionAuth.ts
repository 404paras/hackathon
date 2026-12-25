import crypto from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { env } from '../config/env.js';
import { runWithSarvamApiKey } from '../integrations/sarvam/sarvamClient.js';
import { AppError } from '../utils/AppError.js';
import { sealUserApiKey, unsealUserApiKey } from '../utils/keyVault.js';

export const SESSION_COOKIE_NAME = 'ba_session';
export const BYOK_COOKIE_NAME = 'ba_byok';
const SESSION_TTL_SECONDS = 14 * 24 * 60 * 60; // 14 days

interface SessionPayload {
  uid: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  authUserId?: string;
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', env.SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
}

export function createSessionToken(userId: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    uid: userId,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed?.uid || typeof parsed.uid !== 'string') return null;
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function setSessionCookie(res: Response, userId: string): void {
  const token = createSessionToken(userId);
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
}

export function setByokCookie(
  res: Response,
  userId: string,
  apiKey: string
): { fingerprint: string; hint: string } {
  const { sealed, fingerprint, hint } = sealUserApiKey(userId, apiKey);
  res.cookie(BYOK_COOKIE_NAME, sealed, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
  return { fingerprint, hint };
}

export function clearByokCookie(res: Response): void {
  res.clearCookie(BYOK_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
}

export function readByokStatus(
  req: Request,
  userId: string
): { configured: boolean; hint: string | null; keyHashPrefix: string | null } {
  const cookies = parseCookieHeader(req.headers.cookie);
  const record = unsealUserApiKey(userId, cookies[BYOK_COOKIE_NAME]);
  if (!record) {
    return { configured: false, hint: null, keyHashPrefix: null };
  }
  return {
    configured: true,
    hint: record.hint,
    keyHashPrefix: record.fingerprint.slice(0, 16),
  };
}

/**
 * Middleware requiring a valid signed HttpOnly session cookie.
 * When the user also has a verified AES-256-GCM encrypted BYOK cookie,
 * automatically binds it to the request's AsyncLocalStorage AI context.
 */
export const requireAuth: RequestHandler = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) => {
  const cookies = parseCookieHeader(req.headers.cookie);
  const uid = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  if (!uid) {
    return next(new AppError('Authentication required. Please sign in.', 401, 'AUTH_REQUIRED'));
  }
  req.authUserId = uid;

  const byok = unsealUserApiKey(uid, cookies[BYOK_COOKIE_NAME]);
  if (byok?.apiKey) {
    return runWithSarvamApiKey(byok.apiKey, () => next());
  }
  return next();
};

/**
 * Middleware enforcing that `:userId` route parameter belongs to the signed-in session user (prevents IDOR).
 */
export function requireParamOwnership(paramName = 'userId'): RequestHandler {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    const targetId = String(req.params[paramName] || '');
    if (!req.authUserId || targetId !== req.authUserId) {
      return next(new AppError('You do not have permission to access this resource.', 403, 'FORBIDDEN'));
    }
    return next();
  };
}

/**
 * Middleware enforcing that `req.body.userId` (if supplied) matches the authenticated session user,
 * and binding `req.body.userId` to `req.authUserId` so spoofed user IDs are rejected (prevents IDOR).
 */
export const requireBodyUserOwnership: RequestHandler = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) => {
  if (!req.authUserId) {
    return next(new AppError('Authentication required. Please sign in.', 401, 'AUTH_REQUIRED'));
  }
  if (req.body && typeof req.body === 'object') {
    const bodyUserId = (req.body as { userId?: unknown }).userId;
    if (bodyUserId !== undefined && String(bodyUserId) !== req.authUserId) {
      return next(
        new AppError('You do not have permission to act on another user account.', 403, 'FORBIDDEN')
      );
    }
    (req.body as { userId: string }).userId = req.authUserId;
  }
  return next();
};
