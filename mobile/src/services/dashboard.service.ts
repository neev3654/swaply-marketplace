import apiClient from './api';
import type {
  ApiSuccessResponse,
  DashboardStats,
  DashboardStatsResponseData,
} from '@/types';

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const response = await apiClient.get<
      ApiSuccessResponse<DashboardStatsResponseData>
    >('/dashboard/stats');
    return response.data.data.stats;
  },
};
