import { apiClient, unwrap } from './client';
import type { ApiSuccessResponse } from '@/types/api';
import type { DashboardOverview } from '@/types/models';

export const dashboardApi = {
  /** 22.1 GET /dashboard/overview */
  getOverview(date?: string): Promise<DashboardOverview> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<DashboardOverview>>('/dashboard/overview', {
        params: date ? { date } : undefined,
      }),
    );
  },
};
