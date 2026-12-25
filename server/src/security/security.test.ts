import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { buildContainer } from '../container.js';
import { mapSarvamError } from '../integrations/sarvam/sarvamClient.js';
import { hashApiKey, maskApiKey, sealUserApiKey, unsealUserApiKey } from '../utils/keyVault.js';
import { redactSensitiveText } from '../utils/logRedactor.js';

describe('Application Security Hardening', () => {
  describe('Error sanitization & log redaction', () => {
    it('never leaks env variable names, .env references, or vendor billing details in mapped AI errors', () => {
      for (const statusCode of [401, 402, 403, 429, 500]) {
        const mapped = mapSarvamError(
          { statusCode, message: 'Invalid api-subscription-key sk_secret_123456789' },
          'unit-test'
        );
        expect(mapped.message).not.toMatch(/SARVAM_API_KEY|\.env|sk_secret|credits|dashboard/i);
      }
    });

    it('redacts MongoDB URI credentials, Bearer tokens, and API keys from server logs', () => {
      const raw =
        'Failed connecting to mongodb+srv://admin:SuperSecret99@cluster0.example.net/db with Bearer eyJhbGciOi.abc.xyz and api-subscription-key: sk_live_abcd123456';
      const cleaned = redactSensitiveText(raw);
      expect(cleaned).not.toContain('SuperSecret99');
      expect(cleaned).not.toContain('eyJhbGciOi');
      expect(cleaned).not.toContain('sk_live_abcd123456');
      expect(cleaned).toContain('[REDACTED]');
    });

    it('encrypts BYOK Sarvam keys with AES-256-GCM + SHA-256 fingerprint bound to userId', () => {
      const sampleKey = 'sk_test_user_secret_9876543210abcdef';
      const { sealed, fingerprint, hint } = sealUserApiKey('user-A', sampleKey);

      expect(sealed).not.toContain(sampleKey);
      expect(fingerprint).toBe(hashApiKey(sampleKey));
      expect(fingerprint).toMatch(/^[a-f0-9]{64}$/);
      expect(hint).toBe(maskApiKey(sampleKey));
      expect(hint).toBe('sk_••••cdef');

      // Same user decrypts cleanly
      const decrypted = unsealUserApiKey('user-A', sealed);
      expect(decrypted?.apiKey).toBe(sampleKey);
      expect(decrypted?.fingerprint).toBe(fingerprint);

      // Different user CANNOT decrypt (AAD mismatch)
      expect(unsealUserApiKey('user-B', sealed)).toBeNull();
      // Tampered ciphertext rejected
      expect(unsealUserApiKey('user-A', `${sealed}x`)).toBeNull();
    });
  });

  describe('HTTP security headers, strict CORS, HttpOnly sessions, IDOR & upload filtering', () => {
    let baseUrl = '';
    let closeServer: () => Promise<void>;

    beforeAll(async () => {
      const container = buildContainer('memory');
      const app = createApp(container);
      await new Promise<void>((resolve) => {
        const server = app.listen(0, '127.0.0.1', () => {
          const { port } = server.address() as AddressInfo;
          baseUrl = `http://127.0.0.1:${port}`;
          closeServer = () => new Promise<void>((res) => server.close(() => res()));
          resolve();
        });
      });
    });

    afterAll(async () => {
      await closeServer?.();
    });

    it('sets Helmet security headers, hides X-Powered-By, and keeps /api/health minimal', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      expect(res.status).toBe(200);
      expect(res.headers.get('x-powered-by')).toBeNull();
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('x-frame-options')).toBe('SAMEORIGIN');

      const body = (await res.json()) as Record<string, unknown>;
      expect(body.status).toBe('ok');
      expect(body).not.toHaveProperty('sarvamConfigured');
      expect(body).not.toHaveProperty('dbMode');
    });

    it('strictly rejects untrusted CORS origins with 403 instead of reflecting them', async () => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil-attacker.example' },
      });
      expect(res.status).toBe(403);
      expect(res.headers.get('access-control-allow-origin')).toBeNull();
    });

    it('blocks unauthenticated requests to dashboard, progress, tutor, and sarvam endpoints with 401', async () => {
      const dashRes = await fetch(`${baseUrl}/api/dashboard/some-user-id`);
      expect(dashRes.status).toBe(401);

      const ttsRes = await fetch(`${baseUrl}/api/sarvam/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Hello', languageCode: 'en-IN' }),
      });
      expect(ttsRes.status).toBe(401);

      const tutorRes = await fetch(`${baseUrl}/api/tutor/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicTitle: 'Caching', question: 'Why?' }),
      });
      expect(tutorRes.status).toBe(401);
    });

    it('issues HttpOnly signed session cookie and prevents cross-user IDOR access', async () => {
      // Onboard User A
      const resA = await fetch(`${baseUrl}/api/auth/onboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alice',
          email: 'alice.sec@test.dev',
          fieldOfStudy: 'MATH',
          level: 'beginner',
          goal: 'Ace exams',
          preferredLang: 'en-IN',
        }),
      });
      expect(resA.status).toBe(200);
      const setCookieA = resA.headers.get('set-cookie') || '';
      expect(setCookieA).toContain('ba_session=');
      expect(setCookieA.toLowerCase()).toContain('httponly');
      expect(setCookieA.toLowerCase()).toContain('samesite=lax');
      const cookieA = setCookieA.split(';')[0];
      const { user: userA } = (await resA.json()) as { user: { id: string } };

      // Onboard User B
      const resB = await fetch(`${baseUrl}/api/auth/onboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Bob',
          email: 'bob.sec@test.dev',
          fieldOfStudy: 'AI',
          level: 'beginner',
          goal: 'Build projects',
          preferredLang: 'en-IN',
        }),
      });
      expect(resB.status).toBe(200);
      const { user: userB } = (await resB.json()) as { user: { id: string } };

      // User A CAN read their own /api/auth/me
      const meRes = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: cookieA },
      });
      expect(meRes.status).toBe(200);

      // User A CANNOT read User B's dashboard (IDOR blocked -> 403)
      const idorDash = await fetch(`${baseUrl}/api/dashboard/${userB.id}`, {
        headers: { Cookie: cookieA },
      });
      expect(idorDash.status).toBe(403);

      // User A CANNOT regenerate User B's learning paths (IDOR blocked -> 403)
      const idorRegen = await fetch(`${baseUrl}/api/dashboard/${userB.id}/regenerate-paths`, {
        method: 'POST',
        headers: { Cookie: cookieA },
      });
      expect(idorRegen.status).toBe(403);

      // User A CANNOT mutate User B's profile (IDOR blocked -> 403)
      const idorProfile = await fetch(`${baseUrl}/api/auth/profile/${userB.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ preferredLang: 'hi-IN' }),
      });
      expect(idorProfile.status).toBe(403);

      // User A CANNOT submit quiz progress for User B (IDOR blocked -> 403)
      const idorProgress = await fetch(`${baseUrl}/api/progress/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          userId: userB.id,
          topicSlug: 'vectors',
          topicTitle: 'Vectors',
          mcqScore: 3,
          mcqTotal: 3,
        }),
      });
      expect(idorProgress.status).toBe(403);

      // Tampered cookie is rejected with 401
      const tampered = await fetch(`${baseUrl}/api/dashboard/${userA.id}`, {
        headers: { Cookie: `${cookieA}tampered` },
      });
      expect(tampered.status).toBe(401);
    });

    it('rejects non-audio uploads on /api/sarvam/stt-topic with 400 INVALID_AUDIO_TYPE', async () => {
      const demoRes = await fetch(`${baseUrl}/api/auth/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: false }),
      });
      const cookie = (demoRes.headers.get('set-cookie') || '').split(';')[0];

      const form = new FormData();
      form.append(
        'audio',
        new Blob(['<script>alert(1)</script>'], { type: 'text/html' }),
        'payload.html'
      );

      const uploadRes = await fetch(`${baseUrl}/api/sarvam/stt-topic`, {
        method: 'POST',
        headers: { Cookie: cookie },
        body: form,
      });
      expect(uploadRes.status).toBe(400);
      const body = (await uploadRes.json()) as { code?: string };
      expect(body.code).toBe('INVALID_AUDIO_TYPE');
    });

    it('protects /api/auth/sarvam-key endpoints and rejects malformed keys', async () => {
      const unauth = await fetch(`${baseUrl}/api/auth/sarvam-key`);
      expect(unauth.status).toBe(401);

      const demoRes = await fetch(`${baseUrl}/api/auth/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: false }),
      });
      const cookie = (demoRes.headers.get('set-cookie') || '').split(';')[0];

      const statusRes = await fetch(`${baseUrl}/api/auth/sarvam-key`, {
        headers: { Cookie: cookie },
      });
      expect(statusRes.status).toBe(200);
      const statusBody = (await statusRes.json()) as { configured: boolean };
      expect(statusBody.configured).toBe(false);

      const badKeyRes = await fetch(`${baseUrl}/api/auth/sarvam-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ apiKey: 'short' }),
      });
      expect(badKeyRes.status).toBe(400);

      const delRes = await fetch(`${baseUrl}/api/auth/sarvam-key`, {
        method: 'DELETE',
        headers: { Cookie: cookie },
      });
      expect(delRes.status).toBe(200);
    });
  });
});
