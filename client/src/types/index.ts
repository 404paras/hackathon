/**
 * Shared frontend TypeScript domain contracts mirroring the BrainArcade backend API.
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

export interface LearningPathModule {
  order: number;
  slug: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  completionCriteria: string;
  estimatedMinutes: number;
  recommended?: boolean;
  focusTag?: string;
  modules: LearningPathModule[];
  generatedAt: string;
}

export interface LearningPathModuleState extends LearningPathModule {
  status: 'mastered' | 'active' | 'locked';
  xpEarned?: number;
}

export interface DashboardLearningPath {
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
  activeModule: LearningPathModuleState | null;
  modules: LearningPathModuleState[];
}

export interface User {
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
  learningPath?: LearningPath | null;
  learningPaths?: LearningPath[];
  activeLearningPathId?: string | null;
  dailySparkTitle?: string;
  dailySparkTeaser?: string;
  dailySparkDate?: string;
  createdAt: string;
}

export interface DiagramNode {
  id: string;
  label: string;
  detail: string;
  role: 'start' | 'process' | 'highlight' | 'outcome';
  sampleState?: string;
  whatIfBroken?: string;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface ConceptDiagram {
  layout: 'flow' | 'cycle' | 'compare';
  caption: string;
  exampleInput?: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export interface TopicBrief {
  subtitle: string;
  estimatedSeconds: number;
  analogyTitle: string;
  analogy: string;
  diagram: ConceptDiagram;
  realWorldHook: string;
  audioScript: string;
  relatedTopics: string[];
}

export interface DeepDiveStep {
  stepNumber: number;
  title: string;
  explanation: string;
  example: string;
  keyTakeaway: string;
  /** v2: ordered sub-steps with concrete values. */
  workedExample?: { label: string; detail: string }[];
  /** v2: only for code-like topics; never translated. */
  code?: { language: string; snippet: string };
  /** v2: unscored self-check. */
  checkpoint?: { question: string; options: string[]; correctIndex: number; explanation: string };
}

export interface TopicDeepDive {
  /** 2 = primer / worked examples / checkpoints / wrap-up; absent = original format. */
  version?: number;
  primer?: {
    whyItMatters: string;
    prerequisites: { term: string; meaning: string }[];
    objectives: string[];
  };
  steps: DeepDiveStep[];
  commonPitfalls: string[];
  misconceptions?: { myth: string; truth: string }[];
  tradeoffs?: { useWhen: string[]; avoidWhen: string[] };
  cheatSheet: string[];
  explainItBack?: string;
}

export interface QuizQuestion {
  id: string;
  scenario: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface TopicQuiz {
  questions: QuizQuestion[];
  feynmanPrompt: string;
  expectedConcepts: string[];
}

/** Playable mini-game ("arcade cabinet") format generated per topic by Sarvam 105B. */
export type GameFormat = 'sort-rush' | 'pipeline-builder' | 'myth-buster' | 'cloze-blitz' | 'memory-pairs';

/** Sort Rush: tap terms into the correct concept buckets against the clock. */
export interface SortRushPayload {
  instructions: string;
  buckets: { name: string; hint: string }[];
  items: { term: string; bucket: string; explanation: string }[];
}

/** Pipeline Builder: rebuild a shuffled process into the correct step order. */
export interface PipelineBuilderPayload {
  instructions: string;
  steps: { id: string; text: string; hint: string }[];
  correctOrder: string[];
}

/** Myth Buster: rapid-fire fact-or-cap swipeable statements. */
export interface MythBusterPayload {
  instructions: string;
  statements: { claim: string; isTrue: boolean; explanation: string }[];
}

/** Cloze Blitz: fill paragraph blanks from a word bank before the timer ends. */
export interface ClozeBlitzPayload {
  instructions: string;
  segments: string[];
  blanks: { answer: string; options: string[]; explanation: string }[];
}

/** Memory Pairs: flip-card matching of term ↔ definition. */
export interface MemoryPairsPayload {
  instructions: string;
  pairs: { term: string; definition: string }[];
}

/** Discriminated union of all playable BrainArcade cabinets (format is the discriminant). */
export type TopicGame =
  | { format: 'sort-rush'; title: string; timeLimitSec: number; payload: SortRushPayload }
  | { format: 'pipeline-builder'; title: string; timeLimitSec: number; payload: PipelineBuilderPayload }
  | { format: 'myth-buster'; title: string; timeLimitSec: number; payload: MythBusterPayload }
  | { format: 'cloze-blitz'; title: string; timeLimitSec: number; payload: ClozeBlitzPayload }
  | { format: 'memory-pairs'; title: string; timeLimitSec: number; payload: MemoryPairsPayload };

/** Single comic panel inside a Study Zine page. */
export interface ZinePanel {
  panelNumber: number;
  panelTitle: string;
  visualDirection: string;
  speechBubble: string;
  takeawayLine: string;
}

/** AI-generated 4-panel comic recap page minted when a topic is mastered. */
export interface ZinePage {
  zineTitle: string;
  stripSummary: string;
  panels: ZinePanel[];
}

export interface Topic {
  id: string;
  slug: string;
  title: string;
  field: string;
  level: SkillLevel;
  style: LearningStyle;
  brief?: TopicBrief;
  deepDive?: TopicDeepDive;
  quiz?: TopicQuiz;
  /** Mini-game cabinets cached per format (server cache indicator). */
  games?: Partial<Record<GameFormat, TopicGame>>;
  /** Comic-strip Study Zine page generated on mastery. */
  zine?: ZinePage;
  createdAt: string;
}

export interface UserProgress {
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
  /** Arcade cabinet formats already cleared (XP claimed once per format). */
  gamesPlayed?: GameFormat[];
  /** Whether the learner collected this topic's comic page into their Study Zine. */
  zineCollected?: boolean;
  updatedAt: string;
}

export interface DailySpark {
  title: string;
  slug: string;
  teaser: string;
  estimatedSeconds: number;
  tags: string[];
  completedToday?: boolean;
  streakEligible?: boolean;
}

export interface SkillMapNode {
  slug: string;
  title: string;
  status: 'mastered' | 'active' | 'locked';
  xpEarned?: number;
}

export interface SkillMapEdge {
  from: string;
  to: string;
}

export interface DashboardData {
  user: User;
  dailySpark: DailySpark;
  learningPath: DashboardLearningPath;
  learningPaths: DashboardLearningPath[];
  activeLearningPathId: string;
  progress: UserProgress[];
  skillMap: {
    nodes: SkillMapNode[];
    edges: SkillMapEdge[];
  };
  stats: {
    masteredCount: number;
    quizAccuracy: number;
    streakCount: number;
    totalXp: number;
  };
}

export type TutorModelId =
  | 'sarvam-105b'
  | 'sarvam-105b-think'
  | 'sarvam-105b-conversations'
  | 'deepseekv4.1-flash-1214'
  | 'gemma4'
  | 'qwen38-27b';

export interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
  followUpQuestion?: string;
  options?: string[];
  modelUsed?: TutorModelId;
}

export interface TutorReply {
  reply: string;
  followUpQuestion?: string;
  options: string[];
  modelUsed: TutorModelId;
}

export interface VoiceGradeResult {
  transcript: string;
  detectedLanguage: string;
  score: number;
  feedback: string;
  strength: string;
  missingPoint: string;
}

export interface QueryUnderstandingResult {
  canonicalTitle: string;
  detectedLang: string;
  script: string;
  nativeText: string;
  rawQuery: string;
  wasTransformed: boolean;
}

export interface MasteryCompletionResult {
  passed: boolean;
  xpEarned: number;
  streakIncremented: boolean;
  isDailySpark?: boolean;
  user: User;
  progress: UserProgress;
}

/** Result of completing an arcade cabinet (one-time XP per format). */
export interface GameCompletionResult {
  xpEarned: number;
  alreadyCleared: boolean;
  user: User;
  progress: UserProgress;
}
