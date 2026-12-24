import { apiClient, unwrap, unwrapWithMeta } from './client';
import type { ApiSuccessResponse, PaginationParams } from '@/types/api';
import type { CreateTrainerPayload, Trainer, UpdateTrainerPayload } from '@/types/models';

export const trainersApi = {
  /** 2.1 GET /trainers (OWNER only) */
  list(params?: PaginationParams & { isActive?: boolean }) {
    return unwrapWithMeta(
      apiClient.get<ApiSuccessResponse<Trainer[]>>('/trainers', { params }),
    );
  },

  /** 2.2 POST /trainers (OWNER only) */
  create(payload: CreateTrainerPayload): Promise<Trainer> {
    return unwrap(apiClient.post<ApiSuccessResponse<Trainer>>('/trainers', payload));
  },

  /** 2.3 PATCH /trainers/:trainerId (OWNER only) */
  update(trainerId: string, payload: UpdateTrainerPayload): Promise<Trainer> {
    return unwrap(
      apiClient.patch<ApiSuccessResponse<Trainer>>(`/trainers/${trainerId}`, payload),
    );
  },

  /** 2.4 PATCH /trainers/:trainerId/status (OWNER only) */
  updateStatus(trainerId: string, isActive: boolean): Promise<{ id: string; isActive: boolean }> {
    return unwrap(
      apiClient.patch<ApiSuccessResponse<{ id: string; isActive: boolean }>>(
        `/trainers/${trainerId}/status`,
        { isActive },
      ),
    );
  },
};
