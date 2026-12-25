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
  | 'kn-IN';

export type LearningStyle = 'eli12' | 'practical' | 'interview';
export type ProgressStatus = 'brief_viewed' | 'deep_dive_viewed' | 'mastered';

export interface User {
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

export interface DiagramNode {
  id: string;
  label: string;
  detail: string;
  role: 'start' | 'process' | 'highlight' | 'outcome';
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface ConceptDiagram {
  layout: 'flow' | 'cycle' | 'compare';
  caption: string;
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
}

export interface TopicDeepDive {
  steps: DeepDiveStep[];
  commonPitfalls: string[];
  cheatSheet: string[];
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
  updatedAt: string;
}

export interface DailySpark {
  title: string;
  slug: string;
  teaser: string;
  estimatedSeconds: number;
  tags: string[];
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

export interface MasteryCompletionResult {
  passed: boolean;
  xpEarned: number;
  streakIncremented: boolean;
  user: User;
  progress: UserProgress;
}
