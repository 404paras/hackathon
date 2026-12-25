import type { DashboardData } from '../../types';
import { apiRequest } from './httpClient';

export const dashboardApi = {
  getDashboard(userId: string) {
    return apiRequest<DashboardData>(`/api/dashboard/${encodeURIComponent(userId)}`);
  },

  regeneratePaths(userId: string) {
    return apiRequest<DashboardData>(
      `/api/dashboard/${encodeURIComponent(userId)}/regenerate-paths`,
      { method: 'POST' }
    );
  },
};
