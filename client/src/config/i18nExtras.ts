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
  // Concept Map (Trace & Break)
  cmTitle: string;
  cmFollowThis: string;
  cmTrace: (step: number, total: number) => string;
  cmStep: (step: number, label: string) => string;
  cmWhatHappensTo: (thing: string) => string;
  cmWhatHappensHere: string;
  cmThinkFirst: string;
  cmBack: string;
  cmNext: string;
  cmBreakIt: string;
  cmBreakRound: (round: number, total: number) => string;
  cmWhichMissing: string;
  cmTapInMap: string;
  cmLockedIn: string;
  cmNiceTry: string;
  cmRecap: string;
  cmTraceAgain: string;
  cmAskWhy: string;
  cmAskWhyPrefill: (topic: string, step: string) => string;
  // Home: next-action hero, track trail, memory check
  nhKickerSpark: string;
  nhKickerModule: string;
  nhWhyStreak: (days: number) => string;
  nhWhyModule: (order: number, total: number) => string;
  nhWhySpark: string;
  nhWhyResume: string;
  nhResume: (tab: string) => string;
  nhStartModule: (order: number) => string;
  nhToday: string;
  nhMinutesLabel: string;
  nhStepBrief: string;
  nhStepStudy: string;
  nhStepPlay: string;
  nhStepQuiz: string;
  nhAltSpark: string;
  nhAltTrack: string;
  nhDifferentSpark: string;
  nhAllDoneTitle: string;
  nhAllDoneSub: string;
  nhAllDoneCta: string;
  ptYourTrack: string;
  ptHere: string;
  ptProgress: (done: number, total: number, minutes: number) => string;
  ptUnlocksNext: string;
  ptLockedHint: (title: string) => string;
  mcTitle: string;
  mcAgo: (days: number) => string;
  mcCta: string;
  shelfOtherPaths: string;
  // Deep Dive v2
  ddBeforeStart: string;
  ddWhyMatters: string;
  ddPrereqs: string;
  ddObjectives: string;
  ddStartSteps: string;
  ddWorkedExample: string;
  ddCheckpoint: string;
  ddCheckpointHint: string;
  ddRight: string;
  ddNotQuite: string;
  ddAskWhy: string;
  ddWrapUp: string;
  vfTryAgain: (point: string) => string;
  ddMisconceptions: string;
  ddMyth: string;
  ddTruth: string;
  ddUseWhen: string;
  ddAvoidWhen: string;
  ddExplainBack: string;
  ddExplainWithTutor: string;
  ddPageLabel: (kind: 'primer' | 'wrap') => string;
  ddCheckpointPrefill: (topic: string, question: string) => string;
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
  cmTitle: 'Concept Map',
  cmFollowThis: 'Follow this',
  cmTrace: (n, total) => `Trace · step ${n}/${total}`,
  cmStep: (n, label) => `Step ${n} · ${label}`,
  cmWhatHappensTo: (thing) => `What happens to ${thing} here?`,
  cmWhatHappensHere: 'What happens at this step?',
  cmThinkFirst: 'Think first, then tap to reveal',
  cmBack: 'Back',
  cmNext: 'Next step',
  cmBreakIt: 'Break it',
  cmBreakRound: (r, total) => `Break it · round ${r}/${total}`,
  cmWhichMissing: 'Which step went missing?',
  cmTapInMap: 'Tap it in the map above.',
  cmLockedIn: '🧠 Mental model locked in',
  cmNiceTry: 'Nice try!',
  cmRecap: 'You traced it through every step and know why each one exists.',
  cmTraceAgain: 'Trace again',
  cmAskWhy: 'Ask “why?”',
  cmAskWhyPrefill: (topic, step) => `In ${topic}, why do we need "${step}"?`,
  nhKickerSpark: 'Your next few minutes',
  nhKickerModule: 'Keep the track moving',
  nhWhyStreak: (d) => `🔥 keeps your ${d}-day streak`,
  nhWhyModule: (o, t) => `🧭 module ${o} of ${t} on your track`,
  nhWhySpark: '⭐ today’s spark',
  nhWhyResume: '↺ you were here',
  nhResume: (tab) => `Resume ${tab}`,
  nhStartModule: (o) => `Start module ${o}`,
  nhToday: 'Today',
  nhMinutesLabel: 'min to your next stamp',
  nhStepBrief: 'Brief',
  nhStepStudy: 'Study',
  nhStepPlay: 'Play',
  nhStepQuiz: 'Quiz',
  nhAltSpark: 'Today’s spark instead',
  nhAltTrack: 'Continue track',
  nhDifferentSpark: 'Different spark',
  nhAllDoneTitle: 'You’re all caught up',
  nhAllDoneSub: 'Search any topic above, or explore a new learning path.',
  nhAllDoneCta: 'Explore paths',
  ptYourTrack: '★ Your track',
  ptHere: 'YOU ARE HERE',
  ptProgress: (d, t, m) => `${d}/${t}${m > 0 ? ` · ~${m} min to finish` : ''}`,
  ptUnlocksNext: 'unlocks next',
  ptLockedHint: (t) => `Master “${t}” to unlock`,
  mcTitle: '🧠 Memory check',
  mcAgo: (d) => `Mastered ${d} days ago — memories fade fastest in week one.`,
  mcCta: '⚡ 2-minute recall',
  shelfOtherPaths: 'Other paths',
  ddBeforeStart: 'Before you start',
  ddWhyMatters: 'Why it matters',
  ddPrereqs: 'You should know',
  ddObjectives: 'By the end you can',
  ddStartSteps: 'Start the steps',
  ddWorkedExample: 'Worked example',
  ddCheckpoint: 'Quick check',
  ddCheckpointHint: 'Pick an answer — it isn’t graded.',
  ddRight: 'Right!',
  ddNotQuite: 'Not quite.',
  ddAskWhy: 'Ask the tutor why',
  ddWrapUp: 'Wrap-up',
  vfTryAgain: (point) => `Not quite there yet. Try again and cover: ${point}`,
  ddMisconceptions: 'Common misconceptions',
  ddMyth: 'Myth',
  ddTruth: 'Truth',
  ddUseWhen: 'Use it when',
  ddAvoidWhen: 'Avoid it when',
  ddExplainBack: 'Explain it back',
  ddExplainWithTutor: 'Try it with the tutor',
  ddPageLabel: (k) => (k === 'primer' ? 'Intro' : 'Wrap'),
  ddCheckpointPrefill: (topic, q) => `In ${topic}: ${q} Can you explain the answer?`,
};

/** Per-language overrides for any subset of `UiExtras`; empty = everyone falls back to English. */
export const EXTRA_OVERRIDES: Partial<Record<SupportedLang, Partial<UiExtras>>> = {};
