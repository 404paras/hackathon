import { createHash } from 'node:crypto';

/**
 * Converts any topic title into a clean, deterministic URL/cache slug.
 * Safety net: if a non-empty native-script title strips down to empty, `'topic'`,
 * or has no ASCII letters at all, append a deterministic short SHA-1 hash so
 * distinct native-script topics never collide on the same cache key.
 */
export function toSlug(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return 'topic';

  const normalized = trimmed.toLowerCase();
  const asciiSlug = normalized
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  const hasAsciiLetters = /[a-z]/.test(asciiSlug);
  const hasNonAsciiLetters = /[^\x00-\x7F]/.test(trimmed);

  if (!asciiSlug || (asciiSlug === 'topic' && normalized !== 'topic') || (hasNonAsciiLetters && !hasAsciiLetters)) {
    const hash = createHash('sha1').update(trimmed).digest('hex').slice(0, 10);
    return asciiSlug && asciiSlug !== 'topic' ? `${asciiSlug}-${hash}` : `topic-${hash}`;
  }

  return asciiSlug;
}
