const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const AI_FALLBACK_CODES = new Set([
  'AI_SERVICE_UNAVAILABLE',
  'AI_RATE_LIMITED',
  'AI_UPSTREAM_ERROR',
]);

const PUBLIC_AUTH_PATH = /^\/api\/auth\/(me|login|onboard|demo|logout)$/;

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Shared typed JSON HTTP request helper.
 */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = init.body instanceof FormData;
  const headers: Record<string, string> = isFormData
    ? {}
    : { 'Content-Type': 'application/json' };

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...headers,
      ...(init.headers as Record<string, string> | undefined),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (
      typeof window !== 'undefined' &&
      (AI_FALLBACK_CODES.has(payload?.code) || response.status === 503)
    ) {
      window.dispatchEvent(
        new CustomEvent('brainarcade:ai-unavailable', {
          detail: {
            code: payload?.code || 'AI_SERVICE_UNAVAILABLE',
            message: payload?.error || 'AI service is temporarily unavailable.',
          },
        })
      );
    }
    // Login/signup/me legitimately return 401; anything else means the session expired.
    if (response.status === 401 && typeof window !== 'undefined' && !PUBLIC_AUTH_PATH.test(path)) {
      window.dispatchEvent(new CustomEvent('brainarcade:session-expired'));
    }
    throw new ApiError(
      payload?.error || `Request failed (${response.status})`,
      response.status,
      payload?.code
    );
  }
  return payload as T;
}
