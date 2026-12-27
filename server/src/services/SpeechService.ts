import type {
  ICurriculumProvider,
  ISpeechProvider,
  ITranslationProvider,
} from '../integrations/sarvam/interfaces.js';
import { createHash } from 'node:crypto';
import { BoundedCache } from '../utils/boundedCache.js';
import type { IVoiceGradeResult, SupportedLang } from '../types/domain.js';

/**
 * Coordinates Sarvam speech synthesis (Bulbul), speech recognition (Saaras),
 * conceptual voice grading, and multilingual translation (Mayura) (SRP + DIP).
 */
export class SpeechService {
  constructor(
    private readonly speechAI: ISpeechProvider,
    private readonly translationAI: ITranslationProvider,
    private readonly curriculumAI: ICurriculumProvider
  ) {}

  // Narration is identical for every learner of a topic. Base64 mp3s are big, so keep this small.
  private readonly audioCache = new BoundedCache<{ audioBase64: string; mimeType: string }>(60);

  async generateAudioSpark(text: string, languageCode: SupportedLang) {
    const key = `${languageCode}:${createHash('sha1').update(text).digest('hex')}`;
    const hit = this.audioCache.get(key);
    if (hit) return hit;
    const audio = await this.speechAI.synthesizeAudioSpark(text, languageCode);
    if (audio.audioBase64) this.audioCache.set(key, audio);
    return audio;
  }

  async transcribeTopicSearch(audioBuffer: Buffer, filename: string, mimeType: string) {
    return this.speechAI.transcribeAudio(audioBuffer, filename, mimeType);
  }

  async transcribeAndGradeFeynman(params: {
    audioBuffer: Buffer;
    filename: string;
    mimeType: string;
    topicTitle: string;
    feynmanPrompt: string;
    expectedConcepts: string[];
  }): Promise<IVoiceGradeResult> {
    const { transcript, languageCode } = await this.speechAI.transcribeAudio(
      params.audioBuffer,
      params.filename,
      params.mimeType
    );

    return this.curriculumAI.gradeVoiceExplanation({
      topicTitle: params.topicTitle,
      feynmanPrompt: params.feynmanPrompt,
      expectedConcepts: params.expectedConcepts,
      transcript,
      detectedLanguage: languageCode,
    });
  }

  async translateTexts(
    texts: string[],
    targetLang: SupportedLang,
    options?: { sourceLang?: SupportedLang; purpose?: 'reading' | 'audio' }
  ): Promise<{ translatedTexts: string[] }> {
    const translatedTexts = await this.translationAI.translateTexts(texts, targetLang, options);
    return { translatedTexts };
  }
}
