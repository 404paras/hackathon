/**
 * Pure domain types shared across services, repositories, and AI providers.
 * Decoupled from Mongoose / Express details (Dependency Inversion Principle).
 */

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export type SupportedLang =
  | 'en-IN'
  | 'hinglish'
  | 'hi-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'kn-IN'
  | 'gu-IN'
  | 'ml-IN'
  | 'pa-IN'
  | 'od-IN';

export type LearningStyle = 'eli12' | 'practical' | 'interview';

export type ProgressStatus = 'brief_viewed' | 'deep_dive_viewed' | 'mastered';

/** Single sequenced module in a learner's structured Learning Path. */
export interface ILearningPathModule {
  order: number;
  slug: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
}

/** Persisted structured curriculum track generated for a learner's Fields, Level & Goals. */
export interface ILearningPath {
  id: string;
  title: string;
  description: string;
  completionCriteria: string;
  estimatedMinutes: number;
  recommended?: boolean;
  focusTag?: string;
  modules: ILearningPathModule[];
  generatedAt: string;
}

/** Module enriched with server-computed sequential unlock status. */
export interface ILearningPathModuleState extends ILearningPathModule {
  status: 'mastered' | 'active' | 'locked';
  xpEarned?: number;
}

/** Full sequential Learning Path payload sent to the Home Hub. */
export interface IDashboardLearningPath {
  id: string;
  title: string;
  description: string;
  completionCriteria: string;
  estimatedMinutes: number;
  recommended: boolean;
  focusTag: string;
  completedCount: number;
  totalCount: number;
  isCompleted: boolean;
  activeModule: ILearningPathModuleState | null;
  modules: ILearningPathModuleState[];
}

/** Learner profile persisted in MongoDB or in-memory store. */
export interface IUser {
  id: string;
  name: string;
  email: string;
  isDemo: boolean;
  fieldOfStudy: string;
  fieldsOfStudy?: string[];
  level: SkillLevel;
  goal: string;
  goals?: string[];
  preferredLang: SupportedLang;
  streakCount: number;
  lastActiveDate: string | null;
  totalXp: number;
  learningPath?: ILearningPath | null;
  learningPaths?: ILearningPath[];
  activeLearningPathId?: string | null;
  dailySparkTitle?: string;
  dailySparkTeaser?: string;
  dailySparkDate?: string;
  createdAt: string;
}

/** Single interactive node inside a Concept Diagram. */
export interface IDiagramNode {
  id: string;
  label: string;
  detail: string;
  role: 'start' | 'process' | 'highlight' | 'outcome';
  /** Concrete snapshot of the running example at this stage. */
  sampleState?: string;
  /** What breaks in practice if this stage is removed or misconfigured. */
  whatIfBroken?: string;
}

/** Directed connection between two Concept Diagram nodes. */
export interface IDiagramEdge {
  from: string;
  to: string;
  label?: string;
}

/** Structured visual diagram spec rendered as an interactive Neo-Brutalist SVG/card flow. */
export interface IConceptDiagram {
  layout: 'flow' | 'cycle' | 'compare';
  caption: string;
  /** Concrete real-world input traced step-by-step through the nodes. */
  exampleInput?: string;
  nodes: IDiagramNode[];
  edges: IDiagramEdge[];
}

/** 60-Second Visual Brief ("Curiosity Taste Test"). */
export interface ITopicBrief {
  subtitle: string;
  estimatedSeconds: number;
  analogyTitle: string;
  analogy: string;
  diagram: IConceptDiagram;
  realWorldHook: string;
  audioScript: string;
  relatedTopics: string[];
}

/** Single interactive step in the Full Deep Dive. v2 fields are optional so v1 data still renders. */
export interface IDeepDiveStep {
  stepNumber: number;
  title: string;
  explanation: string;
  example: string;
  keyTakeaway: string;
  /** Ordered sub-steps with concrete values the learner can follow by hand. */
  workedExample?: { label: string; detail: string }[];
  /** Only for code-like topics. Never translated. */
  code?: { language: string; snippet: string };
  /** Unscored self-check shown before moving on. */
  checkpoint?: { question: string; options: string[]; correctIndex: number; explanation: string };
}

/** Full Deep Dive learning payload. */
export interface ITopicDeepDive {
  version?: number;
  primer?: {
    whyItMatters: string;
    prerequisites: { term: string; meaning: string }[];
    objectives: string[];
  };
  steps: IDeepDiveStep[];
  /** v1 field; v2 uses `misconceptions` but keeps a flat list for old renderers and audio. */
  commonPitfalls: string[];
  misconceptions?: { myth: string; truth: string }[];
  tradeoffs?: { useWhen: string[]; avoidWhen: string[] };
  cheatSheet: string[];
  /** One-line prompt asking the learner to explain the topic in their own words. */
  explainItBack?: string;
}

/** Adaptive scenario-based multiple choice question. */
export interface IQuizQuestion {
  id: string;
  scenario: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

/** Mastery Quiz + Voice "Teach It Back" (Feynman Mode) payload. */
export interface ITopicQuiz {
  questions: IQuizQuestion[];
  feynmanPrompt: string;
  expectedConcepts: string[];
}

/** Playable mini-game ("arcade cabinet") format generated per topic by sarvam-105b. */
export type GameFormat = 'sort-rush' | 'pipeline-builder' | 'myth-buster' | 'cloze-blitz' | 'memory-pairs';

/** Sort Rush: tap terms into the correct concept buckets against the clock. */
export interface ISortRushPayload {
  instructions: string;
  buckets: { name: string; hint: string }[];
  items: { term: string; bucket: string; explanation: string }[];
}

/** Pipeline Builder: rebuild a shuffled process into the correct step order. */
export interface IPipelineBuilderPayload {
  instructions: string;
  steps: { id: string; text: string; hint: string }[];
  correctOrder: string[];
}

/** Myth Buster: rapid-fire fact-or-cap swipeable statements. */
export interface IMythBusterPayload {
  instructions: string;
  statements: { claim: string; isTrue: boolean; explanation: string }[];
}

/** Cloze Blitz: fill paragraph blanks from a word bank before the timer ends. */
export interface IClozeBlitzPayload {
  instructions: string;
  segments: string[];
  blanks: { answer: string; options: string[]; explanation: string }[];
}

/** Memory Pairs: flip-card matching of term ↔ definition. */
export interface IMemoryPairsPayload {
  instructions: string;
  pairs: { term: string; definition: string }[];
}

/** Discriminated union of all playable BrainArcade cabinets (format is the discriminant). */
export type ITopicGame =
  | { format: 'sort-rush'; title: string; timeLimitSec: number; payload: ISortRushPayload }
  | { format: 'pipeline-builder'; title: string; timeLimitSec: number; payload: IPipelineBuilderPayload }
  | { format: 'myth-buster'; title: string; timeLimitSec: number; payload: IMythBusterPayload }
  | { format: 'cloze-blitz'; title: string; timeLimitSec: number; payload: IClozeBlitzPayload }
  | { format: 'memory-pairs'; title: string; timeLimitSec: number; payload: IMemoryPairsPayload };

/** Single comic panel inside a Study Zine page. */
export interface IZinePanel {
  panelNumber: number;
  panelTitle: string;
  visualDirection: string;
  speechBubble: string;
  takeawayLine: string;
}

/** AI-generated 4-panel comic recap page minted when a topic is mastered. */
export interface IZinePage {
  zineTitle: string;
  stripSummary: string;
  panels: IZinePanel[];
}

/** Cached AI-generated Topic document keyed by (slug, level, style). */
export interface ITopic {
  id: string;
  slug: string;
  title: string;
  field: string;
  level: SkillLevel;
  style: LearningStyle;
  brief?: ITopicBrief;
  deepDive?: ITopicDeepDive;
  quiz?: ITopicQuiz;
  /** Mini-game cabinets cached per format (lazily generated on first play). */
  games?: Partial<Record<GameFormat, ITopicGame>>;
  /** Comic-strip Study Zine page generated on mastery. */
  zine?: IZinePage;
  createdAt: string;
}

/** Per-user mastery & quiz progress record for a topic. */
export interface IUserProgress {
  id: string;
  userId: string;
  topicSlug: string;
  topicTitle: string;
  status: ProgressStatus;
  mcqScore: number | null;
  mcqTotal: number;
  voiceScore: number | null;
  voiceTranscript: string | null;
  voiceFeedback: string | null;
  xpEarned: number;
  masteredAt: string | null;
  /** Arcade cabinet formats cleared (XP claimed once per format). */
  gamesPlayed?: GameFormat[];
  /** Whether the learner collected this topic's comic page into their Study Zine. */
  zineCollected?: boolean;
  updatedAt: string;
}

/** Personalized Daily Spark summary shown on the Home Hub. */
export interface IDailySpark {
  title: string;
  slug: string;
  teaser: string;
  estimatedSeconds: number;
  tags: string[];
  completedToday?: boolean;
  streakEligible?: boolean;
}

/** Interactive Skill Map node & edge contracts. */
export interface ISkillMapNode {
  slug: string;
  title: string;
  status: 'mastered' | 'active' | 'locked';
  xpEarned?: number;
}

export interface ISkillMapEdge {
  from: string;
  to: string;
}

export interface IDashboardData {
  user: IUser;
  dailySpark: IDailySpark;
  learningPath: IDashboardLearningPath;
  learningPaths: IDashboardLearningPath[];
  activeLearningPathId: string;
  progress: IUserProgress[];
  skillMap: {
    nodes: ISkillMapNode[];
    edges: ISkillMapEdge[];
  };
  stats: {
    masteredCount: number;
    quizAccuracy: number;
    streakCount: number;
    totalXp: number;
  };
}

/** Supported live-verified Sarvam v2 chat models selectable inside the Tutor Drawer. */
export type TutorModelId =
  | 'sarvam-105b'
  | 'sarvam-105b-think'
  | 'sarvam-105b-conversations'
  | 'deepseekv4.1-flash-1214'
  | 'gemma4'
  | 'qwen38-27b';

/** Contextual message exchanged with the inline "Wait, why?" tutor. */
export interface ITutorMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Structured response from the inline Tutor including clickable follow-up options. */
export interface ITutorReply {
  reply: string;
  followUpQuestion?: string;
  options: string[];
  modelUsed: TutorModelId;
}

/** Voice Feynman transcription + conceptual grading output. */
export interface IVoiceGradeResult {
  transcript: string;
  detectedLanguage: string;
  score: number;
  feedback: string;
  strength: string;
  missingPoint: string;
}

/** Multilingual topic query resolution output (Language ID + Transliterate + Mayura + 105B). */
export interface IQueryUnderstandingResult {
  canonicalTitle: string;
  detectedLang: string;
  script: string;
  nativeText: string;
  rawQuery: string;
  wasTransformed: boolean;
}
