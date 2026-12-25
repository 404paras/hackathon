import type { GameCompletionResult, GameFormat, MasteryCompletionResult, UserProgress } from '../../types';
import { apiRequest } from './httpClient';

export const progressApi = {
  completeQuiz(body: {
    userId: string;
    topicSlug: string;
    topicTitle: string;
    mcqScore: number;
    mcqTotal: number;
    voiceScore?: number | null;
    voiceTranscript?: string | null;
    voiceFeedback?: string | null;
  }) {
    return apiRequest<MasteryCompletionResult>('/api/progress/complete', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  completeGame(body: {
    userId: string;
    topicSlug: string;
    topicTitle: string;
    format: GameFormat;
    won: boolean;
  }) {
    return apiRequest<GameCompletionResult>('/api/progress/game-complete', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  collectZine(body: { userId: string; topicSlug: string; topicTitle: string }) {
    return apiRequest<{ progress: UserProgress }>('/api/progress/zine-collect', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
};
