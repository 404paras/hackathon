import type { QueryUnderstandingResult, SupportedLang, VoiceGradeResult } from '../../types';
import { apiRequest } from './httpClient';

export const sarvamApi = {
  understandQuery(query: string) {
    return apiRequest<QueryUnderstandingResult>('/api/sarvam/understand-query', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  },

  synthesizeAudio(text: string, languageCode: SupportedLang) {
    return apiRequest<{ audioBase64: string; mimeType: string }>('/api/sarvam/tts', {
      method: 'POST',
      body: JSON.stringify({ text, languageCode }),
    });
  },

  translate(
    texts: string[],
    targetLang: SupportedLang,
    options?: { sourceLang?: SupportedLang; purpose?: 'reading' | 'audio' }
  ) {
    return apiRequest<{ translatedTexts: string[] }>('/api/sarvam/translate', {
      method: 'POST',
      body: JSON.stringify({
        texts,
        targetLang,
        sourceLang: options?.sourceLang ?? 'en-IN',
        purpose: options?.purpose ?? 'reading',
      }),
    });
  },

  transcribeTopic(audioBlob: Blob) {
    const ext = audioBlob.type.includes('mp4') ? 'm4a' : 'webm';
    const form = new FormData();
    form.append('audio', audioBlob, `topic-search.${ext}`);
    return apiRequest<{
      transcript: string;
      languageCode: string;
      understanding?: QueryUnderstandingResult;
    }>('/api/sarvam/stt-topic', {
      method: 'POST',
      body: form,
    });
  },

  transcribeAndGradeVoice(params: {
    audioBlob: Blob;
    topicTitle: string;
    feynmanPrompt: string;
    expectedConcepts: string[];
  }) {
    const ext = params.audioBlob.type.includes('mp4') ? 'm4a' : 'webm';
    const form = new FormData();
    form.append('audio', params.audioBlob, `feynman.${ext}`);
    form.append('topicTitle', params.topicTitle);
    form.append('feynmanPrompt', params.feynmanPrompt);
    form.append('expectedConcepts', JSON.stringify(params.expectedConcepts));
    return apiRequest<VoiceGradeResult>('/api/sarvam/stt-grade', {
      method: 'POST',
      body: form,
    });
  },
};
