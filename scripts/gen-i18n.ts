/**
 * Dev helper script: translates the English UI strings into target Indian languages
 * using Sarvam Mayura v1 (`classic-colloquial` + `fully-native`), outputting reviewable
 * TypeScript dictionaries for `client/src/config/i18n.ts`.
 *
 * Usage:
 *   npx --prefix server tsx scripts/gen-i18n.ts gu-IN ml-IN pa-IN od-IN
 */
import '../server/src/config/env.js';
import { SarvamTranslationProvider } from '../server/src/integrations/sarvam/TranslationProvider.js';
import type { SupportedLang } from '../server/src/types/domain.js';

const EN_STRINGS: Record<string, string> = {
  prefs: 'Prefs',
  days: 'days',
  tabArcade: 'Arcade',
  playQuickGame: 'Or play a quick arcade game →',
  profile: 'Profile',
  learnerProfile: 'Learner Profile',
  shareableCard: 'Shareable Learner Card',
  downloadCard: 'Download PNG Card',
  shareCard: 'Share Card',
  copyStats: 'Copy Stats',
  formatPost: 'Post (16:9)',
  formatStory: 'Story (4:5)',
  editPreferences: 'Edit Preferences',
  earnedStamps: 'Earned Stamps',
  noStampsYet: 'Complete a Mastery Quiz to earn your first ★ MASTERED ★ stamp!',
  welcomeBack: 'Welcome back',
  readyForStamp: 'Ready to earn a new stamp?',
  resetDemo: 'Reset Demo State',
  streak: 'Streak',
  totalXp: 'Total XP',
  mastered: 'Mastered',
  accuracy: 'Accuracy',
  todaysDailySpark: 'Today’s Daily Spark',
  briefShort: '60s Brief',
  start60sBrief: 'Start 60-Second Brief',
  shuffleTopic: 'Shuffle Topic',
  sparking: 'Sparking...',
  exploreAnything: 'Explore Anything',
  voiceSearchHint: 'Type or speak in your comfort language (Saaras v4)',
  searchPlaceholder: 'Ask any topic — e.g., How does Raft Consensus work?',
  speak: 'Speak',
  listening: 'Listening...',
  learnIt: 'Learn It →',
  skillConstellation: 'Skill Constellation',
  yourLearningPath: 'Your Learning Path',
  todayBadge: 'TODAY',
  nextUpBadge: 'NEXT UP',
  masteredBadge: 'MASTERED',
  tapToSpark: 'Tap to spark now',
  unlockEarly: 'Unlock early →',
  stampBook: 'Stamp Book',
  masteredTopics: 'Mastered Topics',
  firstStampAway: 'Your first stamp is 60 seconds away!',
  firstStampHint: 'Complete today’s Daily Spark quiz to earn your first ★ MASTERED ★ stamp.',
  stamped: '★ STAMPED',
  homeHub: 'Home Hub',
  askWaitWhy: 'Ask “Wait, why?”',
  tabBrief: '60s Brief',
  tabDeepDive: 'Deep Dive',
  tabQuiz: 'Mastery Quiz',
  visualBriefBadge: '60-Second Visual Brief',
  translating: 'Translating via Sarvam...',
  listenAudioSpark: 'Listen to 45s Audio Spark',
  preparingAudio: 'Preparing audio in your language...',
  coreAnalogy: 'Core Analogy',
  waitWhy: 'Wait, why?',
  interactiveDiagram: 'Interactive Concept Diagram',
  tapNodeInspect: 'Tap any node to inspect',
  inspecting: 'Inspecting',
  realWorldTitle: 'Why It Matters in the Real World',
  connectedTopics: 'Connected Rabbit Holes',
  readyNextMove: 'Ready for the next move?',
  readyNextMoveDesc:
    'Go deeper with a step-by-step walkthrough, or jump straight into the Mastery Quiz for your stamp.',
  decisionPoint: 'Decision Point',
  studyInFull: 'Study in Full',
  masteryQuiz: 'Mastery Quiz',
  completePct: 'Complete',
  concreteExample: 'Concrete Example',
  keyTakeaway: 'Key Takeaway',
  prev: 'Prev',
  nextStep: 'Next Step',
  takeMasteryQuiz: 'Take Mastery Quiz →',
  commonPitfalls: 'Common Pitfalls to Avoid',
  quickCheatSheet: 'Quick Revision Cheat-Sheet',
  masteryChallenge: 'Mastery Challenge',
  proveYouKnow: 'Prove You Know',
  answered: 'Answered',
  scenarioLabel: 'Scenario',
  correctXp: 'Correct! +20 XP',
  notQuite: 'Not quite',
  whyLabel: 'Why:',
  voiceBonusBadge: 'Voice Teach-Back · Bonus +40 XP',
  teachItBackTitle: 'Teach It Back Like Feynman (15–25 sec)',
  recordVoice: 'Record Voice Explanation',
  reRecordVoice: 'Re-Record Voice Answer',
  stopRecording: 'Stop Recording',
  transcribingGrading: 'Transcribing & Grading...',
  listeningLive: 'Listening live... speak naturally!',
  conceptualScore: 'Conceptual Score',
  whatYouNailed: 'What You Nailed',
  levelUpTip: 'Level-Up Tip',
  claimStamp: 'Claim ★ MASTERED ★ Stamp',
  submitQuiz: 'Submit Quiz Attempt',
  stamping: 'Stamping...',
  retry: 'Retry',
  earnedStampPrompt: '🎉 You earned your ★ MASTERED ★ stamp!',
  rescueStampPrompt: 'Record a 7+/10 Voice Teach-Back to rescue your stamp!',
  tutorTitle: '“Wait, why?” Tutor',
  pickNextStep: 'Pick a next step — or type your own below:',
  typeOwnQuestion: 'Type your own question...',
  tutorThinking: 'is thinking...',
  translatingChat: 'Switching chat to your selected language...',
  stampedPermanently: 'Stamped permanently into your BrainArcade Stamp Book.',
  keepSparkingHint: 'Review the 60s Brief or try the Voice Teach-Back to claim your stamp!',
  keepMomentum: 'Keep the momentum going →',
  backToHomeHub: 'Back to Home Hub & Skill Map',
};

const EN_STARTERS = [
  'Give me a simpler everyday analogy',
  'What is the #1 interview trap here?',
  'Show me a real engineering trade-off',
];

const EN_TEMPLATES = [
  'Step {c} of {t}',
  'Score 2/{t} on scenario MCQs or 7+/10 on Voice Teach-Back to earn your stamp!',
  'Answer all {t} scenarios to claim your stamp',
  'Ask anything about {topic}. Switch models above, tap an option below, or type your own question!',
];

const VAR_NAMES: Record<string, string> = {
  'gu-IN': 'GU',
  'ml-IN': 'ML',
  'pa-IN': 'PA',
  'od-IN': 'OD',
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function translateItems(
  provider: SarvamTranslationProvider,
  items: string[],
  targetLang: SupportedLang
): Promise<string[]> {
  const out = new Array<string>(items.length);
  let cursor = 0;
  const concurrency = 2;

  const worker = async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      const text = items[idx];
      let attempt = 0;
      while (attempt < 4) {
        try {
          const [res] = await provider.translateTexts([text], targetLang, {
            sourceLang: 'en-IN',
            purpose: 'reading',
          });
          out[idx] = res;
          await sleep(180);
          break;
        } catch (err: unknown) {
          const status = (err as { statusCode?: number })?.statusCode;
          if (status === 401 || status === 402 || status === 403 || status === 503) {
            throw err;
          }
          attempt++;
          await sleep(1200 * attempt);
          if (attempt >= 4) out[idx] = text;
        }
      }
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return out;
}

async function main() {
  const langs = (process.argv.slice(2) as SupportedLang[]).filter(Boolean);
  const targets: SupportedLang[] = langs.length > 0 ? langs : ['gu-IN', 'ml-IN', 'pa-IN', 'od-IN'];
  const provider = new SarvamTranslationProvider();

  const keys = Object.keys(EN_STRINGS);
  const values = keys.map((k) => EN_STRINGS[k]);

  for (const lang of targets) {
    process.stderr.write(`Translating ${lang} (${values.length} strings)...\n`);
    const translatedVals = await translateItems(provider, values, lang);
    const translatedStarters = await translateItems(provider, EN_STARTERS, lang);
    const translatedTemplates = await translateItems(provider, EN_TEMPLATES, lang);

    const varName = VAR_NAMES[lang] || lang.replace(/[^a-zA-Z]/g, '').toUpperCase();
    console.log(`const ${varName}: UiStrings = {`);
    console.log('  ...EN,');
    keys.forEach((k, idx) => {
      console.log(`  ${k}: ${JSON.stringify(translatedVals[idx])},`);
    });
    const stepTpl = translatedTemplates[0].replace(/\{c\}/g, '${c}').replace(/\{t\}/g, '${t}');
    const quizTpl = translatedTemplates[1].replace(/\{t\}/g, '${t}');
    const ansTpl = translatedTemplates[2].replace(/\{t\}/g, '${t}');
    const tutorTpl = translatedTemplates[3].replace(/\{topic\}/g, '${topic}');
    console.log(`  stepOf: (c, t) => \`${stepTpl.replace(/`/g, '\\`')}\`,`);
    console.log(`  quizPassHint: (t) => \`${quizTpl.replace(/`/g, '\\`')}\`,`);
    console.log(`  answerAllPrompt: (t) => \`${ansTpl.replace(/`/g, '\\`')}\`,`);
    console.log(`  tutorEmptyPrompt: (topic) => \`${tutorTpl.replace(/`/g, '\\`')}\`,`);
    console.log(`  tutorStarters: [`);
    translatedStarters.forEach((s) => console.log(`    ${JSON.stringify(s)},`));
    console.log(`  ],`);
    console.log('};\n');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
