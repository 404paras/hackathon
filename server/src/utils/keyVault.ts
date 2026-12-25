import crypto from 'node:crypto';
import { env } from '../config/env.js';

const ALGO = 'aes-256-gcm';
const IV_BYTES = 12;

function deriveEncryptionKey(): Buffer {
  return crypto
    .createHash('sha256')
    .update(`brainarcade:byok:v1:${env.SESSION_SECRET}`)
    .digest();
}

/**
 * Produces a non-reversible SHA-256 hex digest of an API key.
 */
export function hashApiKey(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey.trim()).digest('hex');
}

/**
 * Produces a safe display hint (e.g., "sk_••••a9f2") without exposing the secret.
 */
export function maskApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (trimmed.length <= 8) return '••••';
  const prefix = trimmed.startsWith('sk_') ? 'sk_' : trimmed.slice(0, 2);
  const tail = trimmed.slice(-4);
  return `${prefix}••••${tail}`;
}

interface SealedEnvelope {
  v: 1;
  iv: string;
  tag: string;
  ct: string;
  fp: string;
  hint: string;
}

export interface DecryptedByokRecord {
  apiKey: string;
  fingerprint: string;
  hint: string;
}

/**
 * Encrypts a user-supplied Sarvam API key with AES-256-GCM bound to `userId` via AAD,
 * alongside its SHA-256 fingerprint and masked UI hint. Plaintext is never persisted.
 */
export function sealUserApiKey(userId: string, apiKey: string): {
  sealed: string;
  fingerprint: string;
  hint: string;
} {
  const cleanKey = apiKey.trim();
  const key = deriveEncryptionKey();
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  cipher.setAAD(Buffer.from(`uid:${userId}`, 'utf8'));

  const ct = Buffer.concat([cipher.update(cleanKey, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  const fingerprint = hashApiKey(cleanKey);
  const hint = maskApiKey(cleanKey);

  const envelope: SealedEnvelope = {
    v: 1,
    iv: iv.toString('base64url'),
    tag: tag.toString('base64url'),
    ct: ct.toString('base64url'),
    fp: fingerprint,
    hint,
  };

  return {
    sealed: Buffer.from(JSON.stringify(envelope), 'utf8').toString('base64url'),
    fingerprint,
    hint,
  };
}

/**
 * Decrypts and authenticates an AES-256-GCM sealed key bound to `userId`.
 * Returns `null` if tampered, malformed, or owned by a different user.
 */
export function unsealUserApiKey(
  userId: string,
  sealed: string | undefined
): DecryptedByokRecord | null {
  if (!sealed || typeof sealed !== 'string') return null;
  try {
    const rawBuf = Buffer.from(sealed, 'base64url');
    if (rawBuf.toString('base64url') !== sealed) return null;
    const parsed = JSON.parse(rawBuf.toString('utf8')) as SealedEnvelope;

    if (parsed?.v !== 1 || !parsed.iv || !parsed.tag || !parsed.ct) return null;

    const key = deriveEncryptionKey();
    const iv = Buffer.from(parsed.iv, 'base64url');
    const tag = Buffer.from(parsed.tag, 'base64url');
    const ct = Buffer.from(parsed.ct, 'base64url');

    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    decipher.setAAD(Buffer.from(`uid:${userId}`, 'utf8'));
    decipher.setAuthTag(tag);

    const plaintext = Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
    if (!plaintext) return null;

    return {
      apiKey: plaintext,
      fingerprint: parsed.fp || hashApiKey(plaintext),
      hint: parsed.hint || maskApiKey(plaintext),
    };
  } catch {
    return null;
  }
}
