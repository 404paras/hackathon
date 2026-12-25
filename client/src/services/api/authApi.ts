import type { SkillLevel, SupportedLang, User } from '../../types';
import { apiRequest } from './httpClient';

export const authApi = {
  me() {
    return apiRequest<{ user: User }>('/api/auth/me', { method: 'GET' });
  },

  logout() {
    return apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  loginByEmail(email: string) {
    return apiRequest<{ found: boolean; user: User | null }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  onboard(body: {
    name: string;
    email: string;
    fieldOfStudy: string;
    fieldsOfStudy?: string[];
    level: SkillLevel;
    goal: string;
    goals?: string[];
    preferredLang: SupportedLang;
  }) {
    return apiRequest<{ user: User }>('/api/auth/onboard', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  enterDemo(reset = false) {
    return apiRequest<{ user: User }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ reset }),
    });
  },

  updateProfile(
    userId: string,
    patch: Partial<
      Pick<User, 'preferredLang' | 'level' | 'fieldOfStudy' | 'fieldsOfStudy' | 'goal' | 'goals'>
    >
  ) {
    return apiRequest<{ user: User }>(`/api/auth/profile/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  switchLearningPath(pathId: string) {
    return apiRequest<{ user: User }>('/api/auth/learning-path', {
      method: 'PATCH',
      body: JSON.stringify({ pathId }),
    });
  },

  getSarvamKeyStatus() {
    return apiRequest<{
      configured: boolean;
      hint: string | null;
      keyHashPrefix: string | null;
    }>('/api/auth/sarvam-key', { method: 'GET' });
  },

  saveSarvamKey(apiKey: string) {
    return apiRequest<{
      configured: boolean;
      hint: string | null;
      keyHashPrefix: string | null;
    }>('/api/auth/sarvam-key', {
      method: 'POST',
      body: JSON.stringify({ apiKey }),
    });
  },

  removeSarvamKey() {
    return apiRequest<{
      configured: boolean;
      hint: string | null;
      keyHashPrefix: string | null;
    }>('/api/auth/sarvam-key', { method: 'DELETE' });
  },
};
