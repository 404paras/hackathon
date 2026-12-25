import type { SkillLevel, SupportedLang, User } from '../../types';
import { apiRequest } from './httpClient';

export const authApi = {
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
    level: SkillLevel;
    goal: string;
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
    patch: Partial<Pick<User, 'preferredLang' | 'level' | 'fieldOfStudy' | 'goal'>>
  ) {
    return apiRequest<{ user: User }>(`/api/auth/profile/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },
};
