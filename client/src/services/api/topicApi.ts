import type {
  DailySpark,
  GameFormat,
  LearningStyle,
  SkillLevel,
  SupportedLang,
  Topic,
  TopicDeepDive,
  TopicGame,
  TopicQuiz,
  TutorMessage,
  TutorModelId,
  TutorReply,
  UserProgress,
  ZinePage,
} from '../../types';
import { apiRequest } from './httpClient';

export const topicApi = {
  generateDailySpark(body: { userId: string; shuffle?: boolean; excludeTitles?: string[] }) {
    return apiRequest<{ dailySpark: DailySpark }>('/api/topics/daily', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getBrief(body: {
    userId: string;
    topicTitle: string;
    style: LearningStyle;
    forceRegenerate?: boolean;
  }) {
    return apiRequest<{ topic: Topic; progress: UserProgress }>('/api/topics/brief', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getDeepDive(body: { userId: string; topicTitle: string; style: LearningStyle }) {
    return apiRequest<{ deepDive: TopicDeepDive }>('/api/topics/deep-dive', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getQuiz(body: {
    userId: string;
    topicTitle: string;
    style: LearningStyle;
    questionCount?: number;
    excludeQuestions?: string[];
    forceFresh?: boolean;
  }) {
    return apiRequest<{ quiz: TopicQuiz }>('/api/topics/quiz', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getGame(body: { userId: string; topicTitle: string; style: LearningStyle; format: GameFormat }) {
    return apiRequest<{ game: TopicGame }>('/api/topics/game', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getZine(body: { userId: string; topicTitle: string; style: LearningStyle }) {
    return apiRequest<{ zine: ZinePage }>('/api/topics/zine', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  chatWithTutor(body: {
    topicTitle: string;
    level: SkillLevel;
    language: SupportedLang;
    history: Pick<TutorMessage, 'role' | 'content'>[];
    question: string;
    modelId?: TutorModelId;
  }) {
    return apiRequest<TutorReply>('/api/tutor/chat', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
};
