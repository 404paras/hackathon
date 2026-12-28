import { LANGUAGE_CONFIG, SARVAM_MODELS } from '../../config/constants.js';
import type { SupportedLang } from '../../types/domain.js';
import { BoundedCache, mapLimit } from '../../utils/boundedCache.js';
import { extractJson } from '../../utils/jsonExtractor.js';
import type { ITranslationProvider } from './interfaces.js';
import { getSarvamClient, mapSarvamError } from './sarvamClient.js';

/**
 * Sarvam Translation adapter implementing `ITranslationProvider` (SRP + OCP).
 * - Uses `mayura:v1` with `classic-colloquial` + `fully-native` (for reading) or
 *   `spoken-form-in-native` (for TTS audio scripts) across all 10 native Indian languages
 *   (`hi-IN`, `bn-IN`, `ta-IN`, `te-IN`, `mr-IN`, `kn-IN`, `gu-IN`, `ml-IN`, `pa-IN`, `od-IN`)
 *   so output is 100% fluent native script instead of half-English code-mixed text.
 * - Uses `sarvam-105b` (`reasoning_effort: "none"`) whenever Hinglish is the source or target.
 */
export class SarvamTranslationProvider implements ITranslationProvider {
  // Per-string cache: briefs/deep dives repeat across learners and re-opens. Keyed by language pair + script style.
  private readonly cache = new BoundedCache<string>(4000);
  private readonly lidCache = new BoundedCache<{ languageCode: string; scriptCode: string }>(1000);
  private readonly translitCache = new BoundedCache<string>(1000);

  async identifyLanguage(input: string): Promise<{ languageCode: string; scriptCode: string }> {
    const trimmed = input.trim().slice(0, 500);
    if (!trimmed) return { languageCode: 'en-IN', scriptCode: 'Latn' };

    const key = trimmed.toLowerCase();
    const hit = this.lidCache.get(key);
    if (hit) return hit;

    try {
      const client = getSarvamClient();
      const resp = await client.text.identifyLanguage(
        { input: trimmed },
        { timeoutInSeconds: 12, maxRetries: 1 }
      );
      const result = {
        languageCode: resp.language_code || 'en-IN',
        scriptCode: resp.script_code || 'Latn',
      };
      this.lidCache.set(key, result);
      return result;
    } catch (err) {
      throw mapSarvamError(err, 'Sarvam language identification');
    }
  }

  async transliterate(
    input: string,
    sourceLang: string,
    targetLang: string
  ): Promise<string> {
    const trimmed = input.trim().slice(0, 500);
    if (!trimmed || sourceLang === targetLang) return trimmed;

    const key = `${sourceLang}>${targetLang}:${trimmed.toLowerCase()}`;
    const hit = this.translitCache.get(key);
    if (hit) return hit;

    try {
      const client = getSarvamClient();
      const resp = await client.text.transliterate(
        {
          input: trimmed,
          source_language_code: sourceLang as never,
          target_language_code: targetLang as never,
        },
        { timeoutInSeconds: 12, maxRetries: 1 }
      );
      const output = (resp.transliterated_text || trimmed).trim();
      if (resp.transliterated_text) this.translitCache.set(key, output);
      return output;
    } catch (err) {
      throw mapSarvamError(err, `Sarvam transliteration (${sourceLang} -> ${targetLang})`);
    }
  }

  async translateTexts(
    texts: string[],
    targetLang: SupportedLang,
    options?: {
      sourceLang?: SupportedLang;
      purpose?: 'reading' | 'audio';
    }
  ): Promise<string[]> {
    const sourceLang: SupportedLang = options?.sourceLang ?? 'en-IN';
    const purpose = options?.purpose ?? 'reading';

    if (sourceLang === targetLang) {
      return texts;
    }

    const targetMeta = LANGUAGE_CONFIG[targetLang];
    if (!targetMeta) {
      return texts;
    }

    // Hinglish is not a native Mayura code, so use Sarvam 105B cleanly
    if (sourceLang === 'hinglish' || targetLang === 'hinglish') {
      return this.translateViaLLM(texts, sourceLang, targetLang);
    }

    try {
      const client = getSarvamClient();
      const isNativeIndianTarget = targetLang !== 'en-IN';
      const outputScript =
        purpose === 'audio' ? ('spoken-form-in-native' as const) : ('fully-native' as const);

      // Cap parallel calls so a long Deep Dive doesn't fire dozens of requests at once.
      const results = await mapLimit(texts, 6, async (text) => {
        const trimmed = text.trim();
        if (!trimmed) return text;

        const key = `${sourceLang}>${targetLang}:${outputScript}:${trimmed}`;
        const hit = this.cache.get(key);
        if (hit) return hit;

        const resp = await client.text.translate(
          {
            input: trimmed.slice(0, 950),
            source_language_code: sourceLang as never,
            target_language_code: targetLang as never,
            model: SARVAM_MODELS.TRANSLATE,
            mode: 'classic-colloquial',
            ...(isNativeIndianTarget ? { output_script: outputScript } : {}),
          },
          { timeoutInSeconds: 15, maxRetries: 1 }
        );
        const translated = resp.translated_text || text;
        if (resp.translated_text) this.cache.set(key, translated);
        return translated;
      });
      return results;
    } catch (err) {
      throw mapSarvamError(err, `Mayura translation (${sourceLang} -> ${targetLang})`);
    }
  }

  private async translateViaLLM(
    texts: string[],
    sourceLang: SupportedLang,
    targetLang: SupportedLang
  ): Promise<string[]> {
    const targetMeta = LANGUAGE_CONFIG[targetLang];
    const instruction =
      targetLang === 'hinglish'
        ? 'Translate each string into natural, friendly conversational Hinglish (Roman script, keeping standard technical terms clear in English).'
        : targetLang === 'en-IN'
          ? 'Translate each string into clear, natural English.'
          : `Translate each string into pure, natural, fluent ${targetMeta.label} (${targetMeta.nativeLabel}) written in native script without mixing random English words.`;

    try {
      const client = getSarvamClient();
      const response = await client.chat.completionsV2({
        model: SARVAM_MODELS.CURRICULUM,
        reasoning_effort: 'none',
        messages: [
          {
            role: 'system',
            content: `${instruction} Source language is ${sourceLang}. Return ONLY valid JSON: { "translations": ["...", "..."] } with the EXACT same array length.`,
          },
          {
            role: 'user',
            content: JSON.stringify({ texts }),
          },
        ],
        temperature: 0.2,
        max_tokens: 2200,
        response_format: { type: 'json_object' },
      });

      const content = response.choices?.[0]?.message?.content ?? '';
      const parsed = extractJson<{ translations?: string[] }>(content);
      if (Array.isArray(parsed.translations) && parsed.translations.length === texts.length) {
        return parsed.translations.map((t, i) => (typeof t === 'string' && t.trim() ? t : texts[i]));
      }
      return texts;
    } catch (err) {
      throw mapSarvamError(err, `LLM translation (${sourceLang} -> ${targetLang})`);
    }
  }
}
