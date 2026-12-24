import { apiClient, unwrap, unwrapWithMeta } from './client';
import type { ApiSuccessResponse, PaginationParams } from '@/types/api';
import type { Exercise, ExerciseCategory, ExerciseMedia } from '@/types/models';
import type { FitnessLevel, MediaType } from '@/types/enums';

export interface ExerciseListParams extends PaginationParams {
  search?: string;
  categoryId?: string;
  difficultyLevel?: FitnessLevel;
  isActive?: boolean;
}

export interface UpsertExercisePayload {
  categoryId: string;
  name: string;
  targetMuscle: string;
  difficultyLevel: FitnessLevel;
  instructions: string;
  safetyGuidance?: string;
}

export const exercisesApi = {
  /** 4.1a GET /exercise-categories */
  listCategories(): Promise<ExerciseCategory[]> {
    return unwrap(apiClient.get<ApiSuccessResponse<ExerciseCategory[]>>('/exercise-categories'));
  },

  /** 4.1b POST /exercise-categories */
  createCategory(payload: { name: string; sortOrder?: number }): Promise<ExerciseCategory> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<ExerciseCategory>>('/exercise-categories', payload),
    );
  },

  /** 4.2 GET /exercises */
  list(params?: ExerciseListParams) {
    return unwrapWithMeta(
      apiClient.get<ApiSuccessResponse<Exercise[]>>('/exercises', { params }),
    );
  },

  /** 4.3a POST /exercises */
  create(payload: UpsertExercisePayload): Promise<Exercise> {
    return unwrap(apiClient.post<ApiSuccessResponse<Exercise>>('/exercises', payload));
  },

  /** 4.3b PATCH /exercises/:exerciseId */
  update(exerciseId: string, payload: Partial<UpsertExercisePayload>): Promise<Exercise> {
    return unwrap(
      apiClient.patch<ApiSuccessResponse<Exercise>>(`/exercises/${exerciseId}`, payload),
    );
  },

  /** 5.1a POST /exercises/:exerciseId/media (multipart file upload) */
  uploadMediaFile(
    exerciseId: string,
    file: File,
    mediaType: MediaType,
    isPrimary = false,
  ): Promise<ExerciseMedia> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mediaType', mediaType);
    formData.append('isPrimary', String(isPrimary));
    return unwrap(
      apiClient.post<ApiSuccessResponse<ExerciseMedia>>(
        `/exercises/${exerciseId}/media`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      ),
    );
  },

  /** 5.1b POST /exercises/:exerciseId/media (external URL per PC-015) */
  attachMediaUrl(
    exerciseId: string,
    payload: { mediaType: MediaType; externalDemoUrl: string; isPrimary?: boolean },
  ): Promise<ExerciseMedia> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<ExerciseMedia>>(
        `/exercises/${exerciseId}/media`,
        payload,
      ),
    );
  },

  /** 5.2a GET /exercises/:exerciseId/media */
  listMedia(exerciseId: string): Promise<ExerciseMedia[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<ExerciseMedia[]>>(`/exercises/${exerciseId}/media`),
    );
  },

  /** 5.2b DELETE /exercise-media/:mediaId */
  deleteMedia(mediaId: string): Promise<void> {
    return unwrap(apiClient.delete<ApiSuccessResponse<null>>(`/exercise-media/${mediaId}`)).then(
      () => undefined,
    );
  },
};
