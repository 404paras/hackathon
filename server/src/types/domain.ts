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
  | 'kn-IN';

export type LearningStyle = 'eli12' | 'practical' | 'interview';

export type ProgressStatus = 'brief_viewed' | 'deep_dive_viewed' | 'mastered';

/** Learner profile persisted in MongoDB or in-memory store. */
export interface IUser {
  id: string;
  name: string;
  email: string;
  isDemo: boolean;
  fieldOfStudy: string;
  level: SkillLevel;
  goal: string;
  preferredLang: SupportedLang;
  streakCount: number;
  lastActiveDate: string | null;
  totalXp: number;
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

/** Single interactive step in the 4-Step Full Deep Dive. */
export interface IDeepDiveStep {
  stepNumber: number;
  title: string;
  explanation: string;
  example: string;
  keyTakeaway: string;
}

/** Full Deep Dive learning payload. */
export interface ITopicDeepDive {
  steps: IDeepDiveStep[];
  commonPitfalls: string[];
  cheatSheet: string[];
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
  updatedAt: string;
}

/** Personalized Daily Spark summary shown on the Home Hub. */
export interface IDailySpark {
  title: string;
  slug: string;
  teaser: string;
  estimatedSeconds: number;
  tags: string[];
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
