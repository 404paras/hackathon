import { LANGUAGE_CONFIG, SARVAM_MODELS } from '../../config/constants.js';
import type { SupportedLang } from '../../types/domain.js';
import { extractJson } from '../../utils/jsonExtractor.js';
import type { ITranslationProvider } from './interfaces.js';
import { getSarvamClient, mapSarvamError } from './sarvamClient.js';

/**
 * Sarvam Translation adapter implementing `ITranslationProvider` (SRP + OCP).
 * - Uses `mayura:v1` (`modern-colloquial`) for Indian languages (Hindi, Tamil, Telugu, Bengali, Marathi, Kannada).
 * - Uses `sarvam-105b-conversations` for crisp Romanized Hinglish preserving technical terms.
 */
export class SarvamTranslationProvider implements ITranslationProvider {
  async translateTexts(texts: string[], targetLang: SupportedLang): Promise<string[]> {
    const langMeta = LANGUAGE_CONFIG[targetLang];
    if (!langMeta || langMeta.translateStrategy === 'none') {
      return texts;
    }

    if (langMeta.translateStrategy === 'hinglish-llm') {
      return this.translateToHinglish(texts);
    }

    try {
      const client = getSarvamClient();
      const results = await Promise.all(
        texts.map(async (text) => {
          const trimmed = text.trim();
          if (!trimmed) return text;
          const resp = await client.text.translate({
            input: trimmed.slice(0, 950),
            source_language_code: 'en-IN',
            target_language_code: targetLang as never,
            model: SARVAM_MODELS.TRANSLATE,
            mode: 'modern-colloquial',
          });
          return resp.translated_text || text;
        })
      );
      return results;
    } catch (err) {
      throw mapSarvamError(err, `Mayura translation (${targetLang})`);
    }
  }

  private async translateToHinglish(texts: string[]): Promise<string[]> {
    try {
      const client = getSarvamClient();
      const response = await client.chat.completionsV2({
        model: SARVAM_MODELS.CONVERSATIONS,
        messages: [
          {
            role: 'system',
            content:
              'Translate each English string into natural, friendly conversational Hinglish (Roman script, keeping technical terms in English). Return ONLY valid JSON: { "translations": ["...", "..."] } with the EXACT same array length.',
          },
          {
            role: 'user',
            content: JSON.stringify({ texts }),
          },
        ],
        temperature: 0.3,
        max_tokens: 1800,
        response_format: { type: 'json_object' },
      });

      const content = response.choices?.[0]?.message?.content ?? '';
      const parsed = extractJson<{ translations?: string[] }>(content);
      if (Array.isArray(parsed.translations) && parsed.translations.length === texts.length) {
        return parsed.translations.map((t, i) => (typeof t === 'string' && t.trim() ? t : texts[i]));
      }
      return texts;
    } catch (err) {
      throw mapSarvamError(err, 'Hinglish translation');
    }
  }
}
