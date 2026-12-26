import type { SupportedLang } from '../types';

/**
 * Newer UI strings. Unlike the strict per-language `UiStrings`, every language inherits these in
 * English and may override any subset via `EXTRA_OVERRIDES` — so a new string never blocks on
 * translating into all 8 languages. `getUi()` merges: language strings → English extras → overrides.
 */
export interface UiExtras {
  // Studio journey, loading & error states
  journeyLabel: string;
  nextHint: string;
  tryAgain: string;
  errBriefTitle: string;
  errArcadeTitle: string;
  errDeepDiveTitle: string;
  errTopicTitle: string;
  errQuizTitle: string;
  loadingBriefTitle: (topic: string) => string;
  loadingBriefSub: string;
  loadingArcadeTitle: string;
  loadingArcadeSub: string;
  loadingDeepDiveTitle: string;
  loadingDeepDiveSub: string;
  loadingQuizTitle: (count: number) => string;
  loadingQuizSub: (count: number) => string;
  freshQuestionsLoaded: (count: number) => string;
  // Home Hub
  continueWhereLeftOff: string;
  exploreLearningPaths: string;
  exploreLearningPathsDesc: string;
  exploreAllPaths: string;
  recommended: string;
  modulesCount: (count: number) => string;
  checkWhatsInside: string;
  // Mastery quiz
  quizLength: string;
  mcqsLabel: (count: number) => string;
  quizScoreHint: (minToPass: number, total: number, voiceScore: number) => string;
  quizLengthLocked: string;
  needScoreOrVoice: (score: number, total: number, minToPass: number) => string;
  retryExplainer: string;
  generatingNewQuestions: string;
  retryNewQuestions: string;
  nextQuestion: string;
  goToSubmit: string;
  reviewMissed: (count: number) => string;
  askTutor: string;
  reviewDeepDive: string;
  // Deep dive
  autoNext: (on: boolean) => string;
  autoNextHint: string;
  listenToStep: (stepNumber: number) => string;
  listenToSummary: string;
  partOf: (topic: string, stepNumber: number, total: number) => string;
  keyPoints: (count: number) => string;
}

export const EXTRAS_EN: UiExtras = {
  journeyLabel: 'Learning journey',
  nextHint: 'Next',
  tryAgain: 'Try again',
  errBriefTitle: "Couldn't build the brief",
  errArcadeTitle: "Couldn't load the arcade",
  errDeepDiveTitle: "Couldn't build the Deep Dive",
  errTopicTitle: "Couldn't load this topic",
  errQuizTitle: "Couldn't build the quiz",
  loadingBriefTitle: (topic) => `Crafting 60s Brief for “${topic}”...`,
  loadingBriefSub: 'Sarvam 105B is building an intuitive analogy, interactive diagram, and audio script.',
  loadingArcadeTitle: 'Loading BrainArcade Floor...',
  loadingArcadeSub: 'Warming up the 5 playable cabinets.',
  loadingDeepDiveTitle: 'Building Full Deep Dive...',
  loadingDeepDiveSub:
    'Crafting a tailored step-by-step walkthrough with worked examples, pitfalls, and a revision cheat-sheet.',
  loadingQuizTitle: (n) => `Generating ${n}-Question Mastery Quiz...`,
  loadingQuizSub: (n) => `Preparing ${n} practical scenarios + your Voice Feynman teach-back prompt.`,
  freshQuestionsLoaded: (n) => `Loaded ${n} brand-new scenario questions!`,
  continueWhereLeftOff: 'Continue where you left off',
  exploreLearningPaths: 'Explore Learning Paths',
  exploreLearningPathsDesc: 'Browse all tailored tracks or generate brand-new paths on the Explore page.',
  exploreAllPaths: 'Explore All Paths',
  recommended: 'Recommended',
  modulesCount: (n) => `${n} modules`,
  checkWhatsInside: "Check What's Inside",
  quizLength: 'Quiz Length:',
  mcqsLabel: (n) => `${n} MCQs`,
  quizScoreHint: (min, total, voice) =>
    `Score ${min}/${total} MCQs (or ${voice}+/10 Voice Teach-Back) to earn your Mastery Seal.`,
  quizLengthLocked: 'Finish or retry to change the quiz length',
  needScoreOrVoice: (score, total, min) => `${score}/${total} — Need ${min}/${total} or Voice Rescue`,
  retryExplainer: 'Retry generates a brand-new set of non-repeating questions on this topic.',
  generatingNewQuestions: 'Generating New Questions...',
  retryNewQuestions: 'Retry with New Questions',
  nextQuestion: 'Next question',
  goToSubmit: 'Go to submit',
  reviewMissed: (n) => `Review what you missed (${n})`,
  askTutor: 'Ask tutor',
  reviewDeepDive: 'Review the Deep Dive',
  autoNext: (on) => `Auto-Next ${on ? 'ON' : 'OFF'}`,
  autoNextHint: 'Automatically advance and narrate the next step when this step ends',
  listenToStep: (n) => `Listen to Step 0${n}`,
  listenToSummary: 'Listen to Pitfalls & Cheat-Sheet',
  partOf: (topic, n, total) => `${topic} · Part 0${n} of 0${total}`,
  keyPoints: (n) => `(${n} key points)`,
};

/** Per-language overrides for any subset of `UiExtras`; empty = everyone falls back to English. */
export const EXTRA_OVERRIDES: Partial<Record<SupportedLang, Partial<UiExtras>>> = {};
