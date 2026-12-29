import type {
  IDailySpark,
  ILearningPath,
  ITopicBrief,
  ITopicDeepDive,
  ITopicGame,
  ITopicQuiz,
  ITutorMessage,
  ITutorReply,
  IVoiceGradeResult,
  IZinePage,
  GameFormat,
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
    shuffle?: boolean;
  }): Promise<IDailySpark>;

  generateLearningPath(params: {
    fieldsOfStudy: string[];
    level: SkillLevel;
    goals: string[];
  }): Promise<ILearningPath>;

  generateLearningPaths(params: {
    fieldsOfStudy: string[];
    level: SkillLevel;
    goals: string[];
    excludeTitles?: string[];
  }): Promise<ILearningPath[]>;

  generateLearningPathFromNotes(params: {
    notesText: string;
    sourceFilename: string;
    level: SkillLevel;
    preferredLang: SupportedLang;
  }): Promise<ILearningPath>;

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
    questionCount?: number;
    excludeQuestions?: string[];
  }): Promise<ITopicQuiz>;

  generateTopicGame(params: {
    topicTitle: string;
    level: SkillLevel;
    style: LearningStyle;
    format: GameFormat;
  }): Promise<ITopicGame>;

  generateZinePage(params: {
    topicTitle: string;
    fieldOfStudy: string;
    level: SkillLevel;
  }): Promise<IZinePage>;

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

  canonicalizeTopicTitle(
    queryText: string,
    context?: { rawQuery?: string; nativeText?: string; detectedLang?: string }
  ): Promise<string>;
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
 * Extracted document text produced by Sarvam Vision / Document Intelligence.
 */
export interface IDocumentExtractResult {
  text: string;
  pageCount: number;
  jobId: string;
}

/**
 * AI contract for PDF/photo notes digitization via Sarvam Vision / DocAI (ISP).
 */
export interface IDocumentProvider {
  extractText(params: {
    buffer: Buffer;
    filename: string;
    mimeType: string;
    language?: SupportedLang;
    contentType?: 'handwritten' | 'mixed' | 'printed';
  }): Promise<IDocumentExtractResult>;
}
export interface ITranslationProvider {
  translateTexts(
    texts: string[],
    targetLang: SupportedLang,
    options?: {
      sourceLang?: SupportedLang;
      purpose?: 'reading' | 'audio';
    }
  ): Promise<string[]>;

  identifyLanguage(input: string): Promise<{
    languageCode: string;
    scriptCode: string;
  }>;

  transliterate(
    input: string,
    sourceLang: string,
    targetLang: string
  ): Promise<string>;
}
