/**
 * Redacts credentials, API keys, and connection-string secrets from error messages
 * before writing anything to server logs.
 */
export function redactSensitiveText(input: string): string {
  return input
    // MongoDB / generic URI credentials: scheme://user:pass@host
    .replace(/([a-zA-Z][a-zA-Z0-9+.-]*:\/\/)([^:@\s]+):([^@\s]+)@/g, '$1[REDACTED]:[REDACTED]@')
    // Bearer / API keys / Sarvam keys (`sk_...`, `ghp_...`, etc.)
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[REDACTED]')
    .replace(/\b(sk_[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9]{10,})\b/g, '[REDACTED]')
    // Header key-value patterns
    .replace(/(api[-_]?subscription[-_]?key|authorization|x-api-key)\s*[:=]\s*['"]?[^\s'",}]+/gi, '$1=[REDACTED]');
}

/**
 * Extracts a safe, credential-redacted summary string from an unknown thrown value.
 */
export function summarizeSafeError(err: unknown): string {
  if (err instanceof Error) {
    const code =
      'code' in err && typeof (err as { code?: unknown }).code === 'string'
        ? ` (${(err as { code: string }).code})`
        : '';
    return `${err.name}${code}: ${redactSensitiveText(err.message)}`;
  }
  return redactSensitiveText(String(err));
}
