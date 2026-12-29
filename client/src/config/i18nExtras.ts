import type { SupportedLang } from '../types';

/**
 * Newer UI strings. Unlike the strict per-language `UiStrings`, every language inherits these in
 * English and may override any subset via `EXTRA_OVERRIDES` — so a new string never blocks on
 * translating into all 12 comfort languages. `getUi()` merges: language strings → English extras → overrides.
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
  // Navigation, Notes, Translation state & Confirm dialogs
  navBack: string;
  navSettings: string;
  navLanguage: string;
  notesBtn: string;
  translatingWorkspace: (langLabel: string) => string;
  signOutTitle: string;
  signOutDesc: (name: string) => string;
  signOutSavedNote: string;
  signOutDemoNote: string;
  staySignedIn: string;
  signOutConfirm: string;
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
  navBack: 'Back',
  navSettings: 'Settings',
  navLanguage: 'Language',
  notesBtn: 'Notes',
  translatingWorkspace: (langLabel) => `Translating your workspace to ${langLabel}…`,
  signOutTitle: 'Sign out of BrainArcade?',
  signOutDesc: (name) => `You’re currently signed in as ${name}. Ready to end this study session?`,
  signOutSavedNote: 'Your XP, streak, stamps, and learning paths stay safely saved.',
  signOutDemoNote: 'You’re in the shared Aarav demo — jump right back in anytime.',
  staySignedIn: 'Stay Signed In',
  signOutConfirm: 'Sign Out',
};

/** Per-language overrides for visible Home Hub, Navbar, translation status & Sign-Out modal strings. */
export const EXTRA_OVERRIDES: Partial<Record<SupportedLang, Partial<UiExtras>>> = {
  hinglish: {
    navBack: 'Wapas',
    navSettings: 'Settings',
    navLanguage: 'Bhasha',
    notesBtn: 'Notes',
    translatingWorkspace: (l) => `Aapka study screen ${l} mein translate ho raha hai…`,
    signOutTitle: 'BrainArcade se sign out karein?',
    signOutDesc: (name) => `Aap abhi ${name} ke naam se signed in hain. Session band karna hai?`,
    signOutSavedNote: 'Aapka XP, streak, stamps aur learning paths bilkul safe rahenge.',
    signOutDemoNote: 'Yeh shared Aarav demo hai — aap kabhi bhi wapas aa sakte hain.',
    staySignedIn: 'Signed In Raho',
    signOutConfirm: 'Sign Out Karo',
    exploreAllPaths: 'Saare Paths Dekho',
    modulesCount: (n) => `${n} modules`,
    nhKickerSpark: 'Agle kuch minutes',
    nhKickerModule: 'Track aage badhao',
    nhWhyStreak: (d) => `🔥 ${d}-day streak zinda rakhta hai`,
    nhWhyModule: (o, t) => `🧭 track ka module ${o} / ${t}`,
    nhWhySpark: '⭐ aaj ka spark',
    nhWhyResume: '↺ yahin chhoda tha',
    nhResume: (tab) => `${tab} jaari rakho`,
    nhStartModule: (o) => `Module ${o} shuru karo`,
    nhToday: 'Aaj',
    nhMinutesLabel: 'min agle stamp tak',
    nhStepBrief: 'Brief',
    nhStepStudy: 'Study',
    nhStepPlay: 'Play',
    nhStepQuiz: 'Quiz',
    nhAltSpark: 'Aaj ka spark try karo',
    nhAltTrack: 'Track continue karo',
    nhDifferentSpark: 'Naya spark',
    nhAllDoneTitle: 'Sab complete ho gaya!',
    nhAllDoneSub: 'Upar koi bhi topic search karo ya naya path explore karo.',
    nhAllDoneCta: 'Paths dekho',
    ptYourTrack: '★ Aapka track',
    ptHere: 'AAP YAHAN HAIN',
    ptProgress: (d, t, m) => `${d}/${t}${m > 0 ? ` · ~${m} min baaki` : ''}`,
    ptUnlocksNext: 'agla unlock hoga',
    ptLockedHint: (t) => `Unlock karne ke liye “${t}” master karo`,
    mcTitle: '🧠 Memory check',
    mcAgo: (d) => `${d} din pehle master kiya — pehle hafte mein yaad jaldi dhundhli hoti hai.`,
    mcCta: '⚡ 2-min recall',
    shelfOtherPaths: 'Doosre paths',
  },
  'hi-IN': {
    navBack: 'वापस',
    navSettings: 'सेटिंग्स',
    navLanguage: 'भाषा',
    notesBtn: 'नोट्स',
    translatingWorkspace: (l) => `आपका स्क्रीन ${l} में अनुवाद हो रहा है…`,
    signOutTitle: 'BrainArcade से साइन आउट करें?',
    signOutDesc: (name) => `आप अभी ${name} के रूप में साइन इन हैं। क्या आप सत्र समाप्त करना चाहते हैं?`,
    signOutSavedNote: 'आपका XP, स्ट्रीक, स्टैम्प और लर्निंग पाथ सुरक्षित रहेंगे।',
    signOutDemoNote: 'यह साझा आरव डेमो है — आप कभी भी वापस आ सकते हैं।',
    staySignedIn: 'साइन इन रहें',
    signOutConfirm: 'साइन आउट',
    exploreAllPaths: 'सभी पाथ देखें',
    modulesCount: (n) => `${n} मॉड्यूल`,
    nhKickerSpark: 'आपके अगले कुछ मिनट',
    nhKickerModule: 'ट्रैक आगे बढ़ाएँ',
    nhWhyStreak: (d) => `🔥 ${d}-दिन की स्ट्रीक बनाए रखता है`,
    nhWhyModule: (o, t) => `🧭 आपके ट्रैक का मॉड्यूल ${o}/${t}`,
    nhWhySpark: '⭐ आज का स्पार्क',
    nhWhyResume: '↺ आप यहीं थे',
    nhResume: (tab) => `${tab} जारी रखें`,
    nhStartModule: (o) => `मॉड्यूल ${o} शुरू करें`,
    nhToday: 'आज',
    nhMinutesLabel: 'मिनट अगले स्टैम्प तक',
    nhStepBrief: 'संक्षेप',
    nhStepStudy: 'अध्ययन',
    nhStepPlay: 'खेल',
    nhStepQuiz: 'क्विज़',
    nhAltSpark: 'आज का स्पार्क देखें',
    nhAltTrack: 'ट्रैक जारी रखें',
    nhDifferentSpark: 'नया स्पार्क',
    nhAllDoneTitle: 'आज का सब पूरा हो गया',
    nhAllDoneSub: 'ऊपर कोई भी विषय खोजें या नया लर्निंग पाथ चुनें।',
    nhAllDoneCta: 'पाथ देखें',
    ptYourTrack: '★ आपका ट्रैक',
    ptHere: 'आप यहाँ हैं',
    ptProgress: (d, t, m) => `${d}/${t}${m > 0 ? ` · ~${m} मिनट शेष` : ''}`,
    ptUnlocksNext: 'अगला खुलेगा',
    ptLockedHint: (t) => `खोलने के लिए “${t}” पूरा करें`,
    mcTitle: '🧠 मेमोरी चेक',
    mcAgo: (d) => `${d} दिन पहले सीखा — पहले हफ्ते में याद जल्दी धुंधली होती है।`,
    mcCta: '⚡ 2-मिनट रिवीज़न',
    shelfOtherPaths: 'अन्य पाथ',
  },
  'bn-IN': {
    navBack: 'ফিরুন',
    navSettings: 'সেটিংস',
    navLanguage: 'ভাষা',
    notesBtn: 'নোটস',
    translatingWorkspace: (l) => `আপনার স্ক্রিন ${l}-এ অনুবাদ হচ্ছে…`,
    signOutTitle: 'BrainArcade থেকে সাইন আউট করবেন?',
    signOutDesc: (name) => `আপনি বর্তমানে ${name} হিসেবে সাইন ইন আছেন। সেশন শেষ করতে চান?`,
    signOutSavedNote: 'আপনার XP, স্ট্রিক, স্ট্যাম্প এবং লার্নিং পাথ নিরাপদ থাকবে।',
    signOutDemoNote: 'এটি শেয়ার্ড ডেমো অ্যাকাউন্ট — যেকোনো সময় আবার ঢুকতে পারবেন।',
    staySignedIn: 'সাইন ইন থাকুন',
    signOutConfirm: 'সাইন আউট',
    exploreAllPaths: 'সব পাথ দেখুন',
    modulesCount: (n) => `${n}টি মডিউল`,
    nhKickerSpark: 'আপনার পরের কয়েক মিনিট',
    nhKickerModule: 'ট্র্যাক এগিয়ে নিন',
    nhWhyStreak: (d) => `🔥 আপনার ${d}-দিনের স্ট্রিক ধরে রাখে`,
    nhWhyModule: (o, t) => `🧭 ট্র্যাকের মডিউল ${o}/${t}`,
    nhWhySpark: '⭐ আজকের স্পার্ক',
    nhWhyResume: '↺ আপনি এখানে ছিলেন',
    nhToday: 'আজ',
    nhMinutesLabel: 'মিনিট পরের স্ট্যাম্পে',
    nhAltSpark: 'আজকের স্পার্ক দেখুন',
    nhAltTrack: 'ট্র্যাক চালিয়ে যান',
    nhDifferentSpark: 'নতুন স্পার্ক',
    ptYourTrack: '★ আপনার ট্র্যাক',
    ptHere: 'আপনি এখানে',
    ptUnlocksNext: 'পরে খুলবে',
    mcTitle: '🧠 মেমরি চেক',
    mcCta: '⚡ ২-মিনিট রিভিশন',
    shelfOtherPaths: 'অন্যান্য পাথ',
  },
  'ta-IN': {
    navBack: 'பின்',
    navSettings: 'அமைப்புகள்',
    navLanguage: 'மொழி',
    notesBtn: 'குறிப்புகள்',
    translatingWorkspace: (l) => `உங்கள் திரை ${l}-க்கு மொழிபெயர்க்கப்படுகிறது…`,
    signOutTitle: 'BrainArcade-இலிருந்து வெளியேறவா?',
    signOutDesc: (name) => `நீங்கள் தற்போது ${name} ஆக உள்நுழைந்துள்ளீர்கள். வெளியேற வேண்டுமா?`,
    signOutSavedNote: 'உங்கள் XP, ஸ்ட்ரீக், முத்திரைகள் மற்றும் பாதைகள் பாதுகாப்பாக இருக்கும்.',
    signOutDemoNote: 'இது பகிரப்பட்ட டெமோ கணக்கு — எப்போது வேண்டுமானாலும் மீண்டும் வரலாம்.',
    staySignedIn: 'தொடர்ந்து இரு',
    signOutConfirm: 'வெளியேறு',
    exploreAllPaths: 'அனைத்து பாதைகள்',
    modulesCount: (n) => `${n} தொகுதிகள்`,
    nhKickerSpark: 'அடுத்த சில நிமிடங்கள்',
    nhKickerModule: 'பாதையைத் தொடரவும்',
    nhWhyStreak: (d) => `🔥 ${d}-நாள் ஸ்ட்ரீக்கை காக்கும்`,
    nhWhyModule: (o, t) => `🧭 தொகுதி ${o}/${t}`,
    nhWhySpark: '⭐ இன்றைய ஸ்பார்க்',
    nhWhyResume: '↺ இங்கே நிறுத்தினீர்கள்',
    nhToday: 'இன்று',
    nhMinutesLabel: 'நிமிடங்கள் அடுத்த முத்திரைக்கு',
    nhAltSpark: 'இன்றைய ஸ்பார்க்',
    nhAltTrack: 'பாதையைத் தொடர்',
    nhDifferentSpark: 'வேறு ஸ்பார்க்',
    ptYourTrack: '★ உங்கள் பாதை',
    ptHere: 'நீங்கள் இங்கே',
    ptUnlocksNext: 'அடுத்து திறக்கும்',
    mcTitle: '🧠 நினைவு சோதனை',
    mcCta: '⚡ 2-நிமிட மீள்பார்வை',
    shelfOtherPaths: 'மற்ற பாதைகள்',
  },
  'te-IN': {
    navBack: 'వెనక్కి',
    navSettings: 'సెట్టింగ్స్',
    navLanguage: 'భాష',
    notesBtn: 'నోట్స్',
    translatingWorkspace: (l) => `మీ స్క్రీన్ ${l} లోకి అనువదించబడుతోంది…`,
    signOutTitle: 'BrainArcade నుండి సైన్ అవుట్ చేయాలా?',
    signOutDesc: (name) => `మీరు ప్రస్తుతం ${name} గా సైన్ ఇన్ అయ్యారు. సెషన్ ముగించాలా?`,
    signOutSavedNote: 'మీ XP, స్ట్రీక్, స్టాంపులు మరియు పాత్‌లు సురక్షితంగా ఉంటాయి.',
    signOutDemoNote: 'ఇది షేర్డ్ డెమో ఖాతా — ఎప్పుడైనా తిరిగి రావచ్చు.',
    staySignedIn: 'సైన్ ఇన్ లో ఉండు',
    signOutConfirm: 'సైన్ అవుట్',
    exploreAllPaths: 'అన్ని పాత్‌లు చూడండి',
    modulesCount: (n) => `${n} మాడ్యూల్స్`,
    nhKickerSpark: 'మీ తదుపరి నిమిషాలు',
    nhKickerModule: 'ట్రాక్ కొనసాగించండి',
    nhWhyStreak: (d) => `🔥 ${d}-రోజుల స్ట్రీక్ నిలుపుతుంది`,
    nhWhyModule: (o, t) => `🧭 మాడ్యూల్ ${o}/${t}`,
    nhWhySpark: '⭐ నేటి స్పార్క్',
    nhWhyResume: '↺ ఇక్కడే ఆపారు',
    nhToday: 'ఈరోజు',
    nhMinutesLabel: 'నిమిషాలు తదుపరి స్టాంపుకు',
    nhAltSpark: 'నేటి స్పార్క్',
    nhAltTrack: 'ట్రాక్ కొనసాగించు',
    nhDifferentSpark: 'మరో స్పార్క్',
    ptYourTrack: '★ మీ ట్రాక్',
    ptHere: 'మీరు ఇక్కడ ఉన్నారు',
    ptUnlocksNext: 'తర్వాత తెరుచుకుంటుంది',
    mcTitle: '🧠 మెమరీ చెక్',
    mcCta: '⚡ 2-నిమిషాల రివిజన్',
    shelfOtherPaths: 'ఇతర పాత్‌లు',
  },
  'mr-IN': {
    navBack: 'मागे',
    navSettings: 'सेटिंग्ज',
    navLanguage: 'भाषा',
    notesBtn: 'नोट्स',
    translatingWorkspace: (l) => `तुमची स्क्रीन ${l} मध्ये भाषांतरित होत आहे…`,
    signOutTitle: 'BrainArcade मधून साइन आउट करायचे?',
    signOutDesc: (name) => `तुम्ही सध्या ${name} म्हणून साइन इन आहात. सत्र बंद करायचे का?`,
    signOutSavedNote: 'तुमचा XP, स्ट्रीक, स्टॅम्प्स आणि लर्निंग पाथ सुरक्षित राहतील.',
    signOutDemoNote: 'हा शेअर केलेला डेमो आहे — तुम्ही कधीही परत येऊ शकता.',
    staySignedIn: 'साइन इन राहा',
    signOutConfirm: 'साइन आउट',
    exploreAllPaths: 'सर्व पाथ पहा',
    modulesCount: (n) => `${n} मॉड्यूल्स`,
    nhKickerSpark: 'तुमची पुढील काही मिनिटे',
    nhKickerModule: 'ट्रॅक पुढे न्या',
    nhWhyStreak: (d) => `🔥 ${d}-दिवसांची स्ट्रीक टिकवते`,
    nhWhyModule: (o, t) => `🧭 मॉड्यूल ${o}/${t}`,
    nhWhySpark: '⭐ आजचा स्पार्क',
    nhWhyResume: '↺ तुम्ही इथे होता',
    nhToday: 'आज',
    nhMinutesLabel: 'मिनिटे पुढच्या स्टॅम्पपर्यंत',
    nhAltSpark: 'आजचा स्पार्क पहा',
    nhAltTrack: 'ट्रॅक सुरू ठेवा',
    nhDifferentSpark: 'वेगळा स्पार्क',
    ptYourTrack: '★ तुमचा ट्रॅक',
    ptHere: 'तुम्ही इथे आहात',
    ptUnlocksNext: 'पुढे उघडेल',
    mcTitle: '🧠 मेमरी चेक',
    mcCta: '⚡ २-मिनिट रिव्हिजन',
    shelfOtherPaths: 'इतर पाथ',
  },
  'kn-IN': {
    navBack: 'ಹಿಂದೆ',
    navSettings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    navLanguage: 'ಭಾಷೆ',
    notesBtn: 'ನೋಟ್ಸ್',
    translatingWorkspace: (l) => `ನಿಮ್ಮ ಪರದೆ ${l} ಗೆ ಅನುವಾದವಾಗುತ್ತಿದೆ…`,
    signOutTitle: 'BrainArcade ನಿಂದ ಸೈನ್ ಔಟ್ ಮಾಡಬೇಕೆ?',
    signOutDesc: (name) => `ನೀವು ಈಗ ${name} ಆಗಿ ಸೈನ್ ಇನ್ ಆಗಿದ್ದೀರಿ. ಸೆಷನ್ ಮುಗಿಸಬೇಕೆ?`,
    signOutSavedNote: 'ನಿಮ್ಮ XP, ಸ್ಟ್ರೀಕ್, ಸ್ಟ್ಯಾಂಪ್‌ಗಳು ಮತ್ತು ಪಾತ್‌ಗಳು ಸುರಕ್ಷಿತವಾಗಿರುತ್ತವೆ.',
    signOutDemoNote: 'ಇದು ಹಂಚಿದ ಡೆಮೊ ಖಾತೆ — ಯಾವಾಗ ಬೇಕಾದರೂ ಮರಳಬಹುದು.',
    staySignedIn: 'ಸೈನ್ ಇನ್ ಇರಿ',
    signOutConfirm: 'ಸೈನ್ ಔಟ್',
    exploreAllPaths: 'ಎಲ್ಲಾ ಪಾತ್‌ಗಳು',
    modulesCount: (n) => `${n} ಮಾಡ್ಯೂಲ್‌ಗಳು`,
    nhKickerSpark: 'ಮುಂದಿನ ಕೆಲವು ನಿಮಿಷಗಳು',
    nhKickerModule: 'ಟ್ರ್ಯಾಕ್ ಮುಂದುವರಿಸಿ',
    nhWhyStreak: (d) => `🔥 ${d}-ದಿನದ ಸ್ಟ್ರೀಕ್ ಉಳಿಸುತ್ತದೆ`,
    nhWhyModule: (o, t) => `🧭 ಮಾಡ್ಯೂಲ್ ${o}/${t}`,
    nhWhySpark: '⭐ ಇಂದಿನ ಸ್ಪಾರ್ಕ್',
    nhWhyResume: '↺ ನೀವಿಲ್ಲಿ ನಿಲ್ಲಿಸಿದ್ದೀರಿ',
    nhToday: 'ಇಂದು',
    nhMinutesLabel: 'ನಿಮಿಷ ಮುಂದಿನ ಸ್ಟ್ಯಾಂಪ್‌ಗೆ',
    nhAltSpark: 'ಇಂದಿನ ಸ್ಪಾರ್ಕ್',
    nhAltTrack: 'ಟ್ರ್ಯಾಕ್ ಮುಂದುವರಿಸಿ',
    nhDifferentSpark: 'ಬೇರೆ ಸ್ಪಾರ್ಕ್',
    ptYourTrack: '★ ನಿಮ್ಮ ಟ್ರ್ಯಾಕ್',
    ptHere: 'ನೀವಿಲ್ಲಿ ಇದ್ದೀರಿ',
    ptUnlocksNext: 'ಮುಂದೆ ತೆರೆಯುತ್ತದೆ',
    mcTitle: '🧠 ಮೆಮರಿ ಚೆಕ್',
    mcCta: '⚡ 2-ನಿಮಿಷ ಪುನರಾವರ್ತನೆ',
    shelfOtherPaths: 'ಇತರ ಪಾತ್‌ಗಳು',
  },
  'gu-IN': {
    navBack: 'પાછા',
    navSettings: 'સેટિંગ્સ',
    navLanguage: 'ભાષા',
    notesBtn: 'નોટ્સ',
    translatingWorkspace: (l) => `તમારી સ્ક્રીન ${l} માં અનુવાદ થઈ રહી છે…`,
    signOutTitle: 'BrainArcade માંથી સાઇન આઉટ કરવું છે?',
    signOutDesc: (name) => `તમે હાલમાં ${name} તરીકે સાઇન ઇન છો. સત્ર સમાપ્ત કરવું છે?`,
    signOutSavedNote: 'તમારો XP, સ્ટ્રીક, સ્ટેમ્પ અને લર્નિંગ પાથ સુરક્ષિત રહેશે.',
    signOutDemoNote: 'આ શેર કરેલ ડેમો છે — તમે ગમે ત્યારે પાછા આવી શકો છો.',
    staySignedIn: 'સાઇન ઇન રહો',
    signOutConfirm: 'સાઇન આઉટ',
    exploreAllPaths: 'બધા પાથ જુઓ',
    modulesCount: (n) => `${n} મોડ્યુલ`,
    nhKickerSpark: 'તમારી આગળની થોડી મિનિટો',
    nhKickerModule: 'ટ્રેક આગળ વધારો',
    nhWhyStreak: (d) => `🔥 ${d}-દિવસની સ્ટ્રીક જાળવે છે`,
    nhWhyModule: (o, t) => `🧭 મોડ્યુલ ${o}/${t}`,
    nhWhySpark: '⭐ આજનો સ્પાર્ક',
    nhWhyResume: '↺ તમે અહીં હતા',
    nhToday: 'આજે',
    nhMinutesLabel: 'મિનિટ આગલા સ્ટેમ્પ સુધી',
    nhAltSpark: 'આજનો સ્પાર્ક',
    nhAltTrack: 'ટ્રેક ચાલુ રાખો',
    nhDifferentSpark: 'નવો સ્પાર્ક',
    ptYourTrack: '★ તમારો ટ્રેક',
    ptHere: 'તમે અહીં છો',
    ptUnlocksNext: 'આગળ ખુલશે',
    mcTitle: '🧠 મેમરી ચેક',
    mcCta: '⚡ 2-મિનિટ રિવિઝન',
    shelfOtherPaths: 'અન્ય પાથ',
  },
  'ml-IN': {
    navBack: 'തിരികെ',
    navSettings: 'സെറ്റിംഗുകൾ',
    navLanguage: 'ഭാഷ',
    notesBtn: 'നോട്ട്സ്',
    translatingWorkspace: (l) => `നിങ്ങളുടെ സ്ക്രീൻ ${l}-ലേക്ക് വിവർത്തനം ചെയ്യുന്നു…`,
    signOutTitle: 'BrainArcade-ൽ നിന്ന് സൈൻ ഔട്ട് ചെയ്യണോ?',
    signOutDesc: (name) => `നിങ്ങൾ ഇപ്പോൾ ${name} ആയി സൈൻ ഇൻ ചെയ്തിട്ടുണ്ട്. സെഷൻ അവസാനിപ്പിക്കണോ?`,
    signOutSavedNote: 'നിങ്ങളുടെ XP, സ്ട്രീക്ക്, സ്റ്റാമ്പുകൾ, പാതകൾ എന്നിവ സുരക്ഷിതമാണ്.',
    signOutDemoNote: 'ഇത് പങ്കിട്ട ഡെമോ അക്കൗണ്ടാണ് — എപ്പോൾ വേണമെങ്കിലും തിരികെ വരാം.',
    staySignedIn: 'സൈൻ ഇൻ തുടരുക',
    signOutConfirm: 'സൈൻ ഔട്ട്',
    exploreAllPaths: 'എല്ലാ പാതകളും',
    modulesCount: (n) => `${n} മൊഡ്യൂളുകൾ`,
    nhKickerSpark: 'അടുത്ത കുറച്ച് മിനിറ്റ്',
    nhKickerModule: 'ട്രാക്ക് തുടരുക',
    nhWhyStreak: (d) => `🔥 ${d}-ദിവസത്തെ സ്ട്രീക്ക് നിലനിർത്തുന്നു`,
    nhWhyModule: (o, t) => `🧭 മൊഡ്യൂൾ ${o}/${t}`,
    nhWhySpark: '⭐ ഇന്നത്തെ സ്പാർക്ക്',
    nhWhyResume: '↺ നിങ്ങൾ ഇവിടെയായിരുന്നു',
    nhToday: 'ഇന്ന്',
    nhMinutesLabel: 'മിനിറ്റ് അടുത്ത സ്റ്റാമ്പിലേക്ക്',
    nhAltSpark: 'ഇന്നത്തെ സ്പാർക്ക്',
    nhAltTrack: 'ട്രാക്ക് തുടരുക',
    nhDifferentSpark: 'മറ്റൊരു സ്പാർക്ക്',
    ptYourTrack: '★ നിങ്ങളുടെ ട്രാക്ക്',
    ptHere: 'നിങ്ങൾ ഇവിടെയാണ്',
    ptUnlocksNext: 'അടുത്തത് തുറക്കും',
    mcTitle: '🧠 മെമ്മറി ചെക്ക്',
    mcCta: '⚡ 2-മിനിറ്റ് റിവിഷൻ',
    shelfOtherPaths: 'മറ്റ് പാതകൾ',
  },
  'pa-IN': {
    navBack: 'ਪਿੱਛੇ',
    navSettings: 'ਸੈਟਿੰਗਾਂ',
    navLanguage: 'ਭਾਸ਼ਾ',
    notesBtn: 'ਨੋਟਸ',
    translatingWorkspace: (l) => `ਤੁਹਾਡੀ ਸਕ੍ਰੀਨ ${l} ਵਿੱਚ ਅਨੁਵਾਦ ਹੋ ਰਹੀ ਹੈ…`,
    signOutTitle: 'BrainArcade ਤੋਂ ਸਾਈਨ ਆਊਟ ਕਰਨਾ ਹੈ?',
    signOutDesc: (name) => `ਤੁਸੀਂ ਇਸ ਵੇਲੇ ${name} ਵਜੋਂ ਸਾਈਨ ਇਨ ਹੋ। ਕੀ ਸੈਸ਼ਨ ਬੰਦ ਕਰਨਾ ਹੈ?`,
    signOutSavedNote: 'ਤੁਹਾਡਾ XP, ਸਟ੍ਰੀਕ, ਸਟੈਂਪ ਅਤੇ ਲਰਨਿੰਗ ਪਾਥ ਸੁਰੱਖਿਅਤ ਰਹਿਣਗੇ।',
    signOutDemoNote: 'ਇਹ ਸਾਂਝਾ ਡੈਮੋ ਖਾਤਾ ਹੈ — ਤੁਸੀਂ ਕਦੇ ਵੀ ਵਾਪਸ ਆ ਸਕਦੇ ਹੋ।',
    staySignedIn: 'ਸਾਈਨ ਇਨ ਰਹੋ',
    signOutConfirm: 'ਸਾਈਨ ਆਊਟ',
    exploreAllPaths: 'ਸਾਰੇ ਪਾਥ ਵੇਖੋ',
    modulesCount: (n) => `${n} ਮਾਡਿਊਲ`,
    nhKickerSpark: 'ਤੁਹਾਡੇ ਅਗਲੇ ਕੁਝ ਮਿੰਟ',
    nhKickerModule: 'ਟਰੈਕ ਅੱਗੇ ਵਧਾਓ',
    nhWhyStreak: (d) => `🔥 ${d}-ਦਿਨ ਦੀ ਸਟ੍ਰੀਕ ਕਾਇਮ ਰੱਖਦਾ ਹੈ`,
    nhWhyModule: (o, t) => `🧭 ਮਾਡਿਊਲ ${o}/${t}`,
    nhWhySpark: '⭐ ਅੱਜ ਦਾ ਸਪਾਰਕ',
    nhWhyResume: '↺ ਤੁਸੀਂ ਇੱਥੇ ਸੀ',
    nhToday: 'ਅੱਜ',
    nhMinutesLabel: 'ਮਿੰਟ ਅਗਲੇ ਸਟੈਂਪ ਤੱਕ',
    nhAltSpark: 'ਅੱਜ ਦਾ ਸਪਾਰਕ',
    nhAltTrack: 'ਟਰੈਕ ਜਾਰੀ ਰੱਖੋ',
    nhDifferentSpark: 'ਨਵਾਂ ਸਪਾਰਕ',
    ptYourTrack: '★ ਤੁਹਾਡਾ ਟਰੈਕ',
    ptHere: 'ਤੁਸੀਂ ਇੱਥੇ ਹੋ',
    ptUnlocksNext: 'ਅਗਲਾ ਖੁੱਲ੍ਹੇਗਾ',
    mcTitle: '🧠 ਮੈਮਰੀ ਚੈੱਕ',
    mcCta: '⚡ 2-ਮਿੰਟ ਰਿਵੀਜ਼ਨ',
    shelfOtherPaths: 'ਹੋਰ ਪਾਥ',
  },
  'od-IN': {
    navBack: 'ପଛକୁ',
    navSettings: 'ସେଟିଂସ୍',
    navLanguage: 'ଭାଷା',
    notesBtn: 'ନୋଟ୍ସ',
    translatingWorkspace: (l) => `ଆପଣଙ୍କ ସ୍କ୍ରିନ୍ ${l} ରେ ଅନୁବାଦ ହେଉଛି…`,
    signOutTitle: 'BrainArcade ରୁ ସାଇନ୍ ଆଉଟ୍ କରିବେ?',
    signOutDesc: (name) => `ଆପଣ ବର୍ତ୍ତମାନ ${name} ଭାବେ ସାଇନ୍ ଇନ୍ ଅଛନ୍ତି। ସେସନ୍ ବନ୍ଦ କରିବେ କି?`,
    signOutSavedNote: 'ଆପଣଙ୍କ XP, ଷ୍ଟ୍ରିକ୍, ଷ୍ଟାମ୍ପ ଓ ଲର୍ଣ୍ଣିଂ ପାଥ୍ ସୁରକ୍ଷିତ ରହିବ।',
    signOutDemoNote: 'ଏହା ଶେୟାର ଡେମୋ ଆକାଉଣ୍ଟ୍ — ଆପଣ ଯେକୌଣସି ସମୟରେ ଫେରିପାରିବେ।',
    staySignedIn: 'ସାଇନ୍ ଇନ୍ ରୁହନ୍ତୁ',
    signOutConfirm: 'ସାଇନ୍ ଆଉଟ୍',
    exploreAllPaths: 'ସବୁ ପାଥ୍ ଦେଖନ୍ତୁ',
    modulesCount: (n) => `${n} ମଡ୍ୟୁଲ୍`,
    nhKickerSpark: 'ଆପଣଙ୍କ ପରବର୍ତ୍ତୀ କିଛି ମିନିଟ୍',
    nhKickerModule: 'ଟ୍ରାକ୍ ଆଗକୁ ନିଅନ୍ତୁ',
    nhWhyStreak: (d) => `🔥 ${d}-ଦିନର ଷ୍ଟ୍ରିକ୍ ବଜାୟ ରଖେ`,
    nhWhyModule: (o, t) => `🧭 ମଡ୍ୟୁଲ୍ ${o}/${t}`,
    nhWhySpark: '⭐ ଆଜିର ସ୍ପାର୍କ',
    nhWhyResume: '↺ ଆପଣ ଏଠାରେ ଥିଲେ',
    nhToday: 'ଆଜି',
    nhMinutesLabel: 'ମିନିଟ୍ ପରବର୍ତ୍ତୀ ଷ୍ଟାମ୍ପକୁ',
    nhAltSpark: 'ଆଜିର ସ୍ପାର୍କ',
    nhAltTrack: 'ଟ୍ରାକ୍ ଜାରି ରଖନ୍ତୁ',
    nhDifferentSpark: 'ଅନ୍ୟ ସ୍ପାର୍କ',
    ptYourTrack: '★ ଆପଣଙ୍କ ଟ୍ରାକ୍',
    ptHere: 'ଆପଣ ଏଠାରେ',
    ptUnlocksNext: 'ପରେ ଖୋଲିବ',
    mcTitle: '🧠 ମେମୋରୀ ଚେକ୍',
    mcCta: '⚡ 2-ମିନିଟ୍ ରିଭିଜନ୍',
    shelfOtherPaths: 'ଅନ୍ୟ ପାଥ୍',
  },
};
