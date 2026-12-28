import { describe, expect, it } from 'vitest';
import { toSlug } from './slug.js';

describe('toSlug', () => {
  it('produces clean ASCII slugs for English topics', () => {
    expect(toSlug('Consistent Hashing')).toBe('consistent-hashing');
    expect(toSlug('  How HTTPS & TLS Handshake works?  ')).toBe('how-https-tls-handshake-works');
    expect(toSlug('topic')).toBe('topic');
  });

  it('produces distinct deterministic non-colliding slugs for native-script topics', () => {
    const hindiRecursion = toSlug('रिकर्शन');
    const tamilRecursion = toSlug('ரிகர்ஷன்');
    const teluguRecursion = toSlug('పునరావృతం');

    expect(hindiRecursion).not.toBe('topic');
    expect(tamilRecursion).not.toBe('topic');
    expect(teluguRecursion).not.toBe('topic');

    expect(hindiRecursion).toBe(toSlug('रिकर्शन'));
    expect(new Set([hindiRecursion, tamilRecursion, teluguRecursion]).size).toBe(3);
  });

  it('avoids digit-only collisions between native topics containing numbers', () => {
    const tamil101 = toSlug('ரிகர்ஷன் 101');
    const hindi101 = toSlug('हैशिंग 101');
    expect(tamil101).not.toBe(hindi101);
  });
});
