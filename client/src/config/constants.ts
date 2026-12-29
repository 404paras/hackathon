import type { GameFormat, LearningStyle, SkillLevel, SupportedLang, TutorModelId } from '../types';

/**
 * Gamification rules mirrored from `server/src/config/constants.ts`
 * (`GAMIFICATION_CONFIG`) so UI copy and pass thresholds can never drift
 * from what the server actually awards.
 */
export const GAMIFICATION_RULES = {
  MIN_MCQ_TO_PASS: 2,
  MIN_VOICE_SCORE_TO_PASS: 7,
  XP_PER_CORRECT_MCQ: 20,
  XP_MASTERY_BONUS: 30,
  XP_VOICE_MULTIPLIER: 4,
  XP_VOICE_MAX: 40,
  XP_GAME_WIN: 15,
} as const;

export const MCQ_COUNT_OPTIONS = [3, 5, 7, 10] as const;
export type McqCountOption = (typeof MCQ_COUNT_OPTIONS)[number];

/**
 * Mirrors server `getMinMcqToPass` so pass thresholds match across dynamic quiz sizes.
 */
export function getMinMcqToPass(totalQuestions: number): number {
  const safeTotal = Math.max(1, Math.min(10, Math.round(totalQuestions)));
  if (safeTotal <= 3) return Math.min(safeTotal, GAMIFICATION_RULES.MIN_MCQ_TO_PASS);
  return Math.max(2, Math.ceil(safeTotal * 0.65));
}

export interface GameFormatMeta {
  id: GameFormat;
  label: string;
  emoji: string;
  tagline: string;
  /** ArcadeCard tone used for the cabinet card on the Arcade floor. */
  tone: 'white' | 'yellow' | 'mint' | 'lavender' | 'coral';
}

/**
 * The BrainArcade cabinet registry (Open/Closed Principle).
 * Each entry is a different playable arcade machine generated per topic.
 */
export const GAME_FORMATS: GameFormatMeta[] = [
  {
    id: 'sort-rush',
    label: 'Sort Rush',
    emoji: '🗂',
    tagline: 'Tap terms into the right buckets before the clock hits zero',
    tone: 'yellow',
  },
  {
    id: 'pipeline-builder',
    label: 'Pipeline Builder',
    emoji: '🔗',
    tagline: 'Rebuild the shuffled process into its true order',
    tone: 'mint',
  },
  {
    id: 'myth-buster',
    label: 'Myth Buster',
    emoji: '⚡',
    tagline: 'Rapid-fire FACT or CAP — watch the combo grow',
    tone: 'coral',
  },
  {
    id: 'cloze-blitz',
    label: 'Cloze Blitz',
    emoji: '✏️',
    tagline: 'Fill the blanks from the word bank in time',
    tone: 'lavender',
  },
  {
    id: 'memory-pairs',
    label: 'Memory Pairs',
    emoji: '🃏',
    tagline: 'Flip, remember, and match term ↔ definition',
    tone: 'white',
  },
];

export interface TutorModelOption {
  id: TutorModelId;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
}

/**
 * Live-verified Sarvam v2 chat models selectable inside the Tutor Drawer (OCP).
 */
export const TUTOR_MODELS: TutorModelOption[] = [
  {
    id: 'sarvam-105b',
    label: 'Sarvam 105B',
    shortLabel: 'Sarvam 105B',
    badge: 'Default',
    description: 'Sharp, technically accurate Indic & English tutor',
  },
  {
    id: 'sarvam-105b-think',
    label: 'Sarvam 105B Think',
    shortLabel: '105B Think',
    badge: 'Deep Reason',
    description: 'Step-by-step reasoning for tough CS & math doubts',
  },
  {
    id: 'sarvam-105b-conversations',
    label: 'Sarvam 105B Chat',
    shortLabel: '105B Chat',
    badge: 'Colloquial',
    description: 'Natural, conversational Hinglish & regional tone',
  },
  {
    id: 'deepseekv4.1-flash-1214',
    label: 'DeepSeek v4.1 Flash',
    shortLabel: 'DeepSeek v4.1',
    badge: 'CS & Math',
    description: 'High-precision code, algorithms & math explanations',
  },
  {
    id: 'gemma4',
    label: 'Gemma 4',
    shortLabel: 'Gemma 4',
    badge: 'Ultra Fast',
    description: 'Blazing-fast concise explanations via Sarvam Token Factory',
  },
  {
    id: 'qwen38-27b',
    label: 'Qwen 3.8 27B',
    shortLabel: 'Qwen 27B',
    badge: 'Fast Tech',
    description: 'Snappy technical breakdowns via Sarvam Token Factory',
  },
];

export interface LanguageOption {
  code: SupportedLang;
  label: string;
  shortLabel: string;
  poweredBy: string;
}

/**
 * Supported Comfort Languages (Open/Closed Principle).
 */
export const LANGUAGES: LanguageOption[] = [
  { code: 'en-IN', label: 'English', shortLabel: 'EN', poweredBy: 'Default' },
  { code: 'hinglish', label: 'Hinglish', shortLabel: 'Hinglish', poweredBy: 'Sarvam 105B' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)', shortLabel: 'हिन्दी', poweredBy: 'Sarvam Mayura' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)', shortLabel: 'தமிழ்', poweredBy: 'Sarvam Mayura' },
  { code: 'te-IN', label: 'తెలుగు (Telugu)', shortLabel: 'తెలుగు', poweredBy: 'Sarvam Mayura' },
  { code: 'bn-IN', label: 'বাংলা (Bengali)', shortLabel: 'বাংলা', poweredBy: 'Sarvam Mayura' },
  { code: 'mr-IN', label: 'मराठी (Marathi)', shortLabel: 'मराठी', poweredBy: 'Sarvam Mayura' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)', shortLabel: 'ಕನ್ನಡ', poweredBy: 'Sarvam Mayura' },
  { code: 'gu-IN', label: 'ગુજરાતી (Gujarati)', shortLabel: 'ગુજરાતી', poweredBy: 'Sarvam Mayura' },
  { code: 'ml-IN', label: 'മലയാളം (Malayalam)', shortLabel: 'മലയാളം', poweredBy: 'Sarvam Mayura' },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ (Punjabi)', shortLabel: 'ਪੰਜਾਬੀ', poweredBy: 'Sarvam Mayura' },
  { code: 'od-IN', label: 'ଓଡ଼ିଆ (Odia)', shortLabel: 'ଓଡ଼ିଆ', poweredBy: 'Sarvam Mayura' },
];

export const FIELD_PRESETS = [
  'Computer Science & System Design',
  'AI & Machine Learning',
  'Finance & Investing',
  'Product & UX Design',
  'Data Science & Analytics',
  'Biology & Medicine',
  'Business & Startups',
];

export const GOAL_PRESETS = [
  'Crack technical interviews',
  'Build real-world projects',
  'Ace university exams',
  'Daily 5-minute curiosity habit',
];

export const SKILL_LEVELS: { value: SkillLevel; label: string; desc: string }[] = [
  { value: 'beginner', label: 'Beginner', desc: 'Start from intuitive first principles' },
  { value: 'intermediate', label: 'Intermediate', desc: 'Connect concepts & real trade-offs' },
  { value: 'advanced', label: 'Advanced', desc: 'Deep internals & edge cases' },
];

export const LEARNING_STYLES: { value: LearningStyle; label: string; emoji: string }[] = [
  { value: 'eli12', label: 'ELI12', emoji: '🎈' },
  { value: 'practical', label: 'Practical', emoji: '🛠️' },
  { value: 'interview', label: 'Interview', emoji: '🎯' },
];

export const QUICK_TOPIC_SUGGESTIONS = [
  'How does Raft Consensus work?',
  'Transformer Attention Mechanism',
  'Options Trading Greeks',
  'How HTTPS & TLS Handshake works',
  'Database B-Tree Indexing',
];
