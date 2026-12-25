import type { LearningStyle, SupportedLang } from '../types/domain.js';

/**
 * Verified current Sarvam AI model IDs (all tested live against sarvamai@1.1.25).
 */
export const SARVAM_MODELS = {
  CURRICULUM: 'sarvam-105b',
  CONVERSATIONS: 'sarvam-105b-conversations',
  TTS: 'bulbul:v4-flash',
  STT: 'saaras:v4',
  TRANSLATE: 'mayura:v1',
} as const;

export interface LanguageMeta {
  code: SupportedLang;
  label: string;
  nativeLabel: string;
  ttsLanguageCode: string;
  ttsSpeaker?: string;
  translateStrategy: 'none' | 'hinglish-llm' | 'mayura';
}

/**
 * Declarative Comfort Language registry (Open/Closed Principle).
 * Add a new Indian language here without modifying core translation or speech logic.
 */
export const LANGUAGE_CONFIG: Record<SupportedLang, LanguageMeta> = {
  'en-IN': {
    code: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
    ttsLanguageCode: 'en-IN',
    ttsSpeaker: 'simran_en_customer',
    translateStrategy: 'none',
  },
  hinglish: {
    code: 'hinglish',
    label: 'Hinglish',
    nativeLabel: 'Hinglish',
    ttsLanguageCode: 'hi-IN',
    translateStrategy: 'hinglish-llm',
  },
  'hi-IN': {
    code: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    ttsLanguageCode: 'hi-IN',
    translateStrategy: 'mayura',
  },
  'ta-IN': {
    code: 'ta-IN',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    ttsLanguageCode: 'ta-IN',
    translateStrategy: 'mayura',
  },
  'te-IN': {
    code: 'te-IN',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    ttsLanguageCode: 'te-IN',
    translateStrategy: 'mayura',
  },
  'bn-IN': {
    code: 'bn-IN',
    label: 'Bengali',
    nativeLabel: 'বাংলা',
    ttsLanguageCode: 'bn-IN',
    translateStrategy: 'mayura',
  },
  'mr-IN': {
    code: 'mr-IN',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    ttsLanguageCode: 'mr-IN',
    translateStrategy: 'mayura',
  },
  'kn-IN': {
    code: 'kn-IN',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    ttsLanguageCode: 'kn-IN',
    translateStrategy: 'mayura',
  },
};

/**
 * Learning style prompt instructions (Open/Closed Principle).
 */
export const STYLE_CONFIG: Record<LearningStyle, { label: string; promptInstruction: string }> = {
  eli12: {
    label: 'ELI12',
    promptInstruction:
      'Explain as if teaching a super-curious 12-year-old: playful everyday metaphors, zero jargon without immediate explanation, vivid mental pictures.',
  },
  practical: {
    label: 'Practical',
    promptInstruction:
      'Focus on practical builder intuition: how engineers/practitioners actually use it in real projects, concrete trade-offs, and actionable examples.',
  },
  interview: {
    label: 'Interview / Exam',
    promptInstruction:
      'Crisp, high-signal, interview-ready precision: key mental models, failure modes, complexity/trade-offs, and what senior evaluators listen for.',
  },
};

/**
 * Gamification & mastery thresholds (Open/Closed Principle).
 */
export const GAMIFICATION_CONFIG = {
  MIN_MCQ_TO_PASS: 2,
  MIN_VOICE_SCORE_TO_PASS: 7,
  XP_PER_CORRECT_MCQ: 20,
  XP_MASTERY_BONUS: 30,
  XP_VOICE_MULTIPLIER: 4, // up to +40 XP for 10/10 clarity
} as const;
