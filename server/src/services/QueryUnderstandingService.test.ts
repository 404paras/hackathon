import { describe, expect, it, vi } from 'vitest';
import type {
  ICurriculumProvider,
  ITranslationProvider,
} from '../integrations/sarvam/interfaces.js';
import { QueryUnderstandingService } from './QueryUnderstandingService.js';

function createMocks() {
  const translationAI: ITranslationProvider = {
    translateTexts: vi.fn(),
    identifyLanguage: vi.fn(),
    transliterate: vi.fn(),
  };
  const curriculumAI = {
    canonicalizeTopicTitle: vi.fn(),
  } as unknown as ICurriculumProvider;

  return {
    translationAI,
    curriculumAI,
    service: new QueryUnderstandingService(translationAI, curriculumAI),
  };
}

describe('QueryUnderstandingService', () => {
  it('uses the fast path for English Latin queries without extra calls', async () => {
    const { translationAI, curriculumAI, service } = createMocks();
    vi.mocked(translationAI.identifyLanguage).mockResolvedValue({
      languageCode: 'en-IN',
      scriptCode: 'Latn',
    });

    const result = await service.resolve('Consistent Hashing');

    expect(result).toEqual({
      canonicalTitle: 'Consistent Hashing',
      detectedLang: 'en-IN',
      script: 'Latn',
      nativeText: 'Consistent Hashing',
      rawQuery: 'Consistent Hashing',
      wasTransformed: false,
    });
    expect(translationAI.transliterate).not.toHaveBeenCalled();
    expect(translationAI.translateTexts).not.toHaveBeenCalled();
    expect(curriculumAI.canonicalizeTopicTitle).not.toHaveBeenCalled();
  });

  it('transliterates, translates, and canonicalizes Romanized Hindi queries', async () => {
    const { translationAI, curriculumAI, service } = createMocks();
    vi.mocked(translationAI.identifyLanguage).mockResolvedValue({
      languageCode: 'hi-IN',
      scriptCode: 'Latn',
    });
    vi.mocked(translationAI.transliterate).mockResolvedValue('रिकर्शन क्या होता है');
    vi.mocked(translationAI.translateTexts).mockResolvedValue(['What is recursion']);
    vi.mocked(curriculumAI.canonicalizeTopicTitle).mockResolvedValue('Recursion');

    const result = await service.resolve('recursion kya hota hai');

    expect(result.canonicalTitle).toBe('Recursion');
    expect(result.detectedLang).toBe('hi-IN');
    expect(result.script).toBe('Latn');
    expect(result.nativeText).toBe('रिकर्शन क्या होता है');
    expect(result.wasTransformed).toBe(true);
    expect(translationAI.transliterate).toHaveBeenCalledWith(
      'recursion kya hota hai',
      'en-IN',
      'hi-IN'
    );
    expect(translationAI.translateTexts).toHaveBeenCalledWith(['रिकर्शन क्या होता है'], 'en-IN', {
      sourceLang: 'hi-IN',
      purpose: 'reading',
    });

    // Second call hits BoundedCache without invoking providers again
    const cached = await service.resolve('recursion kya hota hai');
    expect(cached).toEqual(result);
    expect(translationAI.identifyLanguage).toHaveBeenCalledTimes(1);
  });

  it('translates and canonicalizes native Tamil queries without transliterating', async () => {
    const { translationAI, curriculumAI, service } = createMocks();
    vi.mocked(translationAI.identifyLanguage).mockResolvedValue({
      languageCode: 'ta-IN',
      scriptCode: 'Taml',
    });
    vi.mocked(translationAI.translateTexts).mockResolvedValue(['Recursion']);
    vi.mocked(curriculumAI.canonicalizeTopicTitle).mockResolvedValue('Recursion');

    const result = await service.resolve('ரிகர்ஷன்');

    expect(result.canonicalTitle).toBe('Recursion');
    expect(result.detectedLang).toBe('ta-IN');
    expect(result.script).toBe('Taml');
    expect(result.nativeText).toBe('ரிகர்ஷன்');
    expect(translationAI.transliterate).not.toHaveBeenCalled();
  });

  it('skips identifyLanguage when hintLang is provided from Saaras voice search', async () => {
    const { translationAI, curriculumAI, service } = createMocks();
    vi.mocked(translationAI.translateTexts).mockResolvedValue(['What is consistent hashing']);
    vi.mocked(curriculumAI.canonicalizeTopicTitle).mockResolvedValue('Consistent Hashing');

    const result = await service.resolve('कंसिस्टेंट हैशिंग क्या है', { hintLang: 'hi-IN' });

    expect(translationAI.identifyLanguage).not.toHaveBeenCalled();
    expect(result.detectedLang).toBe('hi-IN');
    expect(result.script).toBe('Deva');
    expect(result.canonicalTitle).toBe('Consistent Hashing');
  });

  it('falls back gracefully to the raw query if upstream resolution fails', async () => {
    const { translationAI, service } = createMocks();
    vi.mocked(translationAI.identifyLanguage).mockRejectedValue(new Error('Upstream down'));

    const result = await service.resolve('recursion kya hota hai');

    expect(result.canonicalTitle).toBe('recursion kya hota hai');
    expect(result.rawQuery).toBe('recursion kya hota hai');
    expect(result.wasTransformed).toBe(false);
  });
});
