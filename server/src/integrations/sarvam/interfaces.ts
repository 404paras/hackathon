import type {
  IDailySpark,
  ITopicBrief,
  ITopicDeepDive,
  ITopicQuiz,
  ITutorMessage,
  ITutorReply,
  IVoiceGradeResult,
  LearningStyle,
  SkillLevel,
  SupportedLang,
  TutorModelId,
} from '../../types/domain.js';

/**
 * AI contract for personalized curriculum, quizzes, grading, and tutoring (ISP).
 */
export interface ICurriculumProvider {
  generateDailySpark(params: {
    fieldOfStudy: string;
    level: SkillLevel;
    goal: string;
    excludeTitles: string[];
  }): Promise<IDailySpark>;

  generateTopicBrief(params: {
    topicTitle: string;
    fieldOfStudy: string;
    level: SkillLevel;
    style: LearningStyle;
  }): Promise<ITopicBrief>;

  generateTopicDeepDive(params: {
    topicTitle: string;
    fieldOfStudy: string;
    level: SkillLevel;
    style: LearningStyle;
  }): Promise<ITopicDeepDive>;

  generateTopicQuiz(params: {
    topicTitle: string;
    level: SkillLevel;
    style: LearningStyle;
  }): Promise<ITopicQuiz>;

  chatWithTutor(params: {
    topicTitle: string;
    level: SkillLevel;
    language: SupportedLang;
    history: ITutorMessage[];
    question: string;
    modelId?: TutorModelId;
  }): Promise<ITutorReply>;

  gradeVoiceExplanation(params: {
    topicTitle: string;
    feynmanPrompt: string;
    expectedConcepts: string[];
    transcript: string;
    detectedLanguage: string;
  }): Promise<IVoiceGradeResult>;
}

/**
 * AI contract for Speech Synthesis (TTS) and Speech Recognition (STT) (ISP).
 */
export interface ISpeechProvider {
  synthesizeAudioSpark(text: string, languageCode: SupportedLang): Promise<{
    audioBase64: string;
    mimeType: string;
  }>;

  transcribeAudio(audioBuffer: Buffer, filename: string, mimeType: string): Promise<{
    transcript: string;
    languageCode: string;
  }>;
}

/**
 * AI contract for Indian language & Hinglish translation (ISP).
 */
export interface ITranslationProvider {
  translateTexts(
    texts: string[],
    targetLang: SupportedLang,
    options?: {
      sourceLang?: SupportedLang;
      purpose?: 'reading' | 'audio';
    }
  ): Promise<string[]>;
}
