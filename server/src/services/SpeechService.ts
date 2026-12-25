import type {
  ICurriculumProvider,
  ISpeechProvider,
  ITranslationProvider,
} from '../integrations/sarvam/interfaces.js';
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

  async generateAudioSpark(text: string, languageCode: SupportedLang) {
    return this.speechAI.synthesizeAudioSpark(text, languageCode);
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
