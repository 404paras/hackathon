import type { LearningStyle, SkillLevel, SupportedLang } from '../types';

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
