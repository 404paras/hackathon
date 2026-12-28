import { describe, expect, it } from 'vitest';
import { LANGUAGE_CONFIG } from '../config/constants.js';
import type { SupportedLang } from '../types/domain.js';
import { onboardSchema, supportedLangEnum, updateProfileSchema } from './authValidators.js';
import { translateRequestSchema, ttsRequestSchema } from './sarvamValidators.js';

const NEW_INDIC_LANGS: SupportedLang[] = ['gu-IN', 'ml-IN', 'pa-IN', 'od-IN'];

describe('10 Indic Comfort Languages validation & registry', () => {
  it('accepts gu-IN, ml-IN, pa-IN, and od-IN across auth and sarvam validators', () => {
    for (const lang of NEW_INDIC_LANGS) {
      expect(supportedLangEnum.safeParse(lang).success).toBe(true);
      expect(updateProfileSchema.safeParse({ preferredLang: lang }).success).toBe(true);
      expect(
        onboardSchema.safeParse({
          name: 'Test Learner',
          email: 'learner@example.com',
          fieldOfStudy: 'System Design',
          preferredLang: lang,
        }).success
      ).toBe(true);
      expect(ttsRequestSchema.safeParse({ text: 'Hello learner', languageCode: lang }).success).toBe(true);
      expect(
        translateRequestSchema.safeParse({ texts: ['Hello'], targetLang: lang, sourceLang: 'en-IN' })
          .success
      ).toBe(true);
    }
  });

  it('registers all 4 new languages in LANGUAGE_CONFIG with Mayura & Bulbul codes', () => {
    for (const lang of NEW_INDIC_LANGS) {
      const meta = LANGUAGE_CONFIG[lang];
      expect(meta).toBeDefined();
      expect(meta.code).toBe(lang);
      expect(meta.ttsLanguageCode).toBe(lang);
      expect(meta.translateStrategy).toBe('mayura');
      expect(meta.ttsSpeaker).toBeUndefined();
      expect(meta.nativeLabel.length).toBeGreaterThan(0);
    }
  });

  it('rejects unsupported language codes', () => {
    expect(supportedLangEnum.safeParse('fr-FR').success).toBe(false);
    expect(ttsRequestSchema.safeParse({ text: 'Bonjour', languageCode: 'fr-FR' }).success).toBe(false);
  });
});
