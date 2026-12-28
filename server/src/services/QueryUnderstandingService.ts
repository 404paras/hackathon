import { LANGUAGE_CONFIG } from '../config/constants.js';
import type {
  ICurriculumProvider,
  ITranslationProvider,
} from '../integrations/sarvam/interfaces.js';
import type { IQueryUnderstandingResult, SupportedLang } from '../types/domain.js';
import { BoundedCache } from '../utils/boundedCache.js';

const TRANSLITERABLE_LANGS = new Set([
  'hi-IN',
  'bn-IN',
  'gu-IN',
  'kn-IN',
  'ml-IN',
  'mr-IN',
  'od-IN',
  'pa-IN',
  'ta-IN',
  'te-IN',
]);

function inferScriptFromText(text: string): string {
  if (/[\u0900-\u097F]/.test(text)) return 'Deva';
  if (/[\u0980-\u09FF]/.test(text)) return 'Beng';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'Guru';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'Gujr';
  if (/[\u0B00-\u0B7F]/.test(text)) return 'Orya';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'Taml';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'Telu';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'Knda';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'Mlym';
  return 'Latn';
}

function isSupportedMayuraLang(code: string): code is SupportedLang {
  return code !== 'en-IN' && code !== 'hinglish' && code in LANGUAGE_CONFIG;
}

/**
 * Resolves any learner topic query (native Indic script, Romanized Indic like
 * "recursion kya hota hai", or English) into a concise canonical English lesson title
 * while preserving the detected language & native display text (SRP + DIP).
 *
 * Pipeline:
 * 1. `identifyLanguage(query)` (skipped when `hintLang` is already known from Saaras STT)
 * 2. Fast path: `en-IN` + `Latn` → return as-is (zero extra latency)
 * 3. Romanized Indic (`!== en-IN` + `Latn`) → `transliterate` into native script
 * 4. Native Indic → Mayura `translateTexts(..., 'en-IN')` → English
 * 5. Concise `sarvam-105b` JSON canonicalizer → clean shared-cache lesson title
 * Any failure falls back cleanly to the raw query so search never breaks.
 */
export class QueryUnderstandingService {
  private readonly cache = new BoundedCache<IQueryUnderstandingResult>(1000);

  constructor(
    private readonly translationAI: ITranslationProvider,
    private readonly curriculumAI: ICurriculumProvider
  ) {}

  async resolve(
    rawQuery: string,
    options?: { hintLang?: string }
  ): Promise<IQueryUnderstandingResult> {
    const cleaned = rawQuery.replace(/\s+/g, ' ').trim().slice(0, 200);
    const fallback: IQueryUnderstandingResult = {
      canonicalTitle: cleaned,
      detectedLang:
        options?.hintLang && options.hintLang !== 'unknown' ? options.hintLang : 'en-IN',
      script: inferScriptFromText(cleaned),
      nativeText: cleaned,
      rawQuery: cleaned,
      wasTransformed: false,
    };

    if (!cleaned) return fallback;

    const hintLang =
      options?.hintLang && options.hintLang !== 'unknown' ? options.hintLang : undefined;
    const cacheKey = `${hintLang ?? 'auto'}:${cleaned.toLowerCase()}`;
    const hit = this.cache.get(cacheKey);
    if (hit) return hit;

    try {
      // Step 1: Language & script identification (skip when Saaras already detected it)
      let detectedLang: string;
      let script: string;
      if (hintLang) {
        detectedLang = hintLang;
        script = inferScriptFromText(cleaned);
      } else {
        const id = await this.translationAI.identifyLanguage(cleaned);
        detectedLang = id.languageCode || 'en-IN';
        script = id.scriptCode || inferScriptFromText(cleaned);
      }

      // Fast path: English in Latin script → use directly
      if (detectedLang === 'en-IN' && script === 'Latn') {
        const fastResult: IQueryUnderstandingResult = {
          canonicalTitle: cleaned,
          detectedLang: 'en-IN',
          script: 'Latn',
          nativeText: cleaned,
          rawQuery: cleaned,
          wasTransformed: false,
        };
        this.cache.set(cacheKey, fastResult);
        return fastResult;
      }

      // Step 2: Romanized Indic → transliterate to native script for display & clean translation
      let nativeText = cleaned;
      if (script === 'Latn' && TRANSLITERABLE_LANGS.has(detectedLang)) {
        try {
          nativeText = await this.translationAI.transliterate(cleaned, 'en-IN', detectedLang);
        } catch {
          nativeText = cleaned;
        }
      }

      // Step 3: Native Indic → translate to English via Mayura
      let englishQuery = nativeText;
      if (isSupportedMayuraLang(detectedLang)) {
        try {
          const [translated] = await this.translationAI.translateTexts([nativeText], 'en-IN', {
            sourceLang: detectedLang,
            purpose: 'reading',
          });
          if (translated && translated.trim()) {
            englishQuery = translated.trim();
          }
        } catch {
          englishQuery = nativeText;
        }
      }

      // Step 4: Turn translated query into a crisp canonical lesson title
      const canonicalTitle =
        (await this.curriculumAI.canonicalizeTopicTitle(englishQuery, {
          rawQuery: cleaned,
          nativeText,
          detectedLang,
        })) ||
        englishQuery ||
        cleaned;

      const result: IQueryUnderstandingResult = {
        canonicalTitle,
        detectedLang,
        script,
        nativeText,
        rawQuery: cleaned,
        wasTransformed:
          canonicalTitle.toLowerCase() !== cleaned.toLowerCase() || detectedLang !== 'en-IN',
      };
      this.cache.set(cacheKey, result);
      return result;
    } catch {
      return fallback;
    }
  }
}
