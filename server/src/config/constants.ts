import type { GameFormat, LearningStyle, SupportedLang, TutorModelId } from '../types/domain.js';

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

export interface TutorModelMeta {
  id: TutorModelId;
  sdkModel:
    | 'sarvam-105b'
    | 'sarvam-105b-conversations'
    | 'deepseekv4.1-flash-1214'
    | 'gemma4'
    | 'qwen38-27b';
  reasoningEffort?: 'none' | 'low';
  label: string;
  tag: string;
}

/**
 * Declarative registry of live-verified Sarvam v2 chat models available in the Tutor Drawer (OCP).
 */
export const TUTOR_MODEL_CONFIG: Record<TutorModelId, TutorModelMeta> = {
  'sarvam-105b': {
    id: 'sarvam-105b',
    sdkModel: 'sarvam-105b',
    reasoningEffort: 'none',
    label: 'Sarvam 105B',
    tag: 'Accurate · Default',
  },
  'sarvam-105b-think': {
    id: 'sarvam-105b-think',
    sdkModel: 'sarvam-105b',
    reasoningEffort: 'low',
    label: 'Sarvam 105B Think',
    tag: 'Deep Reasoning',
  },
  'sarvam-105b-conversations': {
    id: 'sarvam-105b-conversations',
    sdkModel: 'sarvam-105b-conversations',
    label: 'Sarvam 105B Chat',
    tag: 'Conversational Indic',
  },
  'deepseekv4.1-flash-1214': {
    id: 'deepseekv4.1-flash-1214',
    sdkModel: 'deepseekv4.1-flash-1214',
    reasoningEffort: 'none',
    label: 'DeepSeek v4.1 Flash',
    tag: 'CS & Math Sharp',
  },
  gemma4: {
    id: 'gemma4',
    sdkModel: 'gemma4',
    label: 'Gemma 4',
    tag: 'Ultra Fast',
  },
  'qwen38-27b': {
    id: 'qwen38-27b',
    sdkModel: 'qwen38-27b',
    reasoningEffort: 'none',
    label: 'Qwen 3.8 27B',
    tag: 'Fast Technical',
  },
};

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
  'gu-IN': {
    code: 'gu-IN',
    label: 'Gujarati',
    nativeLabel: 'ગુજરાતી',
    ttsLanguageCode: 'gu-IN',
    translateStrategy: 'mayura',
  },
  'ml-IN': {
    code: 'ml-IN',
    label: 'Malayalam',
    nativeLabel: 'മലയാളം',
    ttsLanguageCode: 'ml-IN',
    translateStrategy: 'mayura',
  },
  'pa-IN': {
    code: 'pa-IN',
    label: 'Punjabi',
    nativeLabel: 'ਪੰਜਾਬੀ',
    ttsLanguageCode: 'pa-IN',
    translateStrategy: 'mayura',
  },
  'od-IN': {
    code: 'od-IN',
    label: 'Odia',
    nativeLabel: 'ଓଡ଼ିଆ',
    ttsLanguageCode: 'od-IN',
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
  XP_VOICE_MAX: 40,
  XP_GAME_COMPLETE: 15, // one-time bonus per (user, topic, game format)
} as const;

/**
 * Proportional MCQ mastery pass threshold for dynamic quiz sizes (3..10):
 * 3 -> 2, 5 -> 4, 7 -> 5, 10 -> 7.
 */
export function getMinMcqToPass(totalQuestions: number): number {
  const safeTotal = Math.max(1, Math.min(10, Math.round(totalQuestions)));
  if (safeTotal <= 3) return Math.min(safeTotal, GAMIFICATION_CONFIG.MIN_MCQ_TO_PASS);
  return Math.max(2, Math.ceil(safeTotal * 0.65));
}

export interface GameFormatMeta {
  format: GameFormat;
  label: string;
  timeLimitSec: number;
}

/**
 * Declarative registry of playable arcade cabinets (Open/Closed Principle).
 * Add a new cabinet by adding one entry here plus a prompt + sanitizer.
 */
export const GAME_FORMAT_CONFIG: Record<GameFormat, GameFormatMeta> = {
  'sort-rush': { format: 'sort-rush', label: 'Sort Rush', timeLimitSec: 75 },
  'pipeline-builder': { format: 'pipeline-builder', label: 'Pipeline Builder', timeLimitSec: 120 },
  'myth-buster': { format: 'myth-buster', label: 'Myth Buster', timeLimitSec: 100 },
  'cloze-blitz': { format: 'cloze-blitz', label: 'Cloze Blitz', timeLimitSec: 100 },
  'memory-pairs': { format: 'memory-pairs', label: 'Memory Pairs', timeLimitSec: 150 },
};

/** Ordered list of every supported cabinet format. */
export const GAME_FORMATS = Object.keys(GAME_FORMAT_CONFIG) as GameFormat[];
