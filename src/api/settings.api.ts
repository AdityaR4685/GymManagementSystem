import { apiClient, unwrap, unwrapWithMeta } from './client';
import type { ApiSuccessResponse, PaginationParams } from '@/types/api';
import type { AuditLogEntry, GymSettings } from '@/types/models';

export interface AuditLogParams extends PaginationParams {
  entityType?: string;
  entityId?: string;
  actorUserId?: string;
  fromDate?: string;
  toDate?: string;
}

export const settingsApi = {
  /** 23.1a GET /settings (OWNER only) */
  get(): Promise<GymSettings> {
    return unwrap(apiClient.get<ApiSuccessResponse<GymSettings>>('/settings'));
  },

  /** 23.1b PUT /settings (OWNER only) */
  update(payload: Partial<GymSettings>): Promise<GymSettings> {
    return unwrap(apiClient.put<ApiSuccessResponse<GymSettings>>('/settings', payload));
  },

  /** 23.2 GET /audit-logs (OWNER only) */
  listAuditLogs(params?: AuditLogParams) {
    return unwrapWithMeta(
      apiClient.get<ApiSuccessResponse<AuditLogEntry[]>>('/audit-logs', { params }),
    );
  },
};
