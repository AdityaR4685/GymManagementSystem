import { apiClient, unwrap, unwrapWithMeta } from './client';
import type { ApiSuccessResponse, PaginationParams } from '@/types/api';
import type {
  BodyMeasurement,
  PhotoComparisonResponse,
  ProgressPhoto,
  StrengthHistoryPoint,
  StrengthPrescription,
  StrengthProgressionSuggestion,
  WeightLog,
  WorkoutSession,
  WorkoutSetLog,
} from '@/types/models';
import type {
  EntrySourceChannel,
  PhotoReviewStatus,
  PhotoType,
  SetLogStatus,
  StrengthSuggestionDecision,
  StrengthSuggestionStatus,
  WeightEntrySource,
} from '@/types/enums';

export const progressApi = {
  /** 12.1a GET /workout-sessions */
  listSessions(
    params?: PaginationParams & {
      memberId?: string;
      fromDate?: string;
      toDate?: string;
      source?: EntrySourceChannel;
    },
  ) {
    return unwrapWithMeta(
      apiClient.get<ApiSuccessResponse<WorkoutSession[]>>('/workout-sessions', { params }),
    );
  },

  /** 12.1b GET /workout-sessions/:sessionId */
  getSession(sessionId: string): Promise<WorkoutSession> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<WorkoutSession>>(`/workout-sessions/${sessionId}`),
    );
  },

  /** 12.2 POST /members/:memberId/workout-sessions */
  createSession(
    memberId: string,
    payload: {
      assignmentId: string;
      memberWorkoutDayId: string;
      sessionDate: string;
      durationMinutes: number;
      difficultyFeedback?: string;
      sets: Partial<WorkoutSetLog>[];
    },
  ): Promise<{ id: string; completionPercentage: number }> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ id: string; completionPercentage: number }>>(
        `/members/${memberId}/workout-sessions`,
        payload,
      ),
    );
  },

  /** 13.1a PATCH /workout-sessions/:sessionId/sets/:setLogId */
  updateSetLog(
    sessionId: string,
    setLogId: string,
    payload: {
      status: SetLogStatus;
      actualReps?: number | null;
      actualWeightKg?: number | null;
      durationSeconds?: number | null;
    },
  ): Promise<WorkoutSetLog> {
    return unwrap(
      apiClient.patch<ApiSuccessResponse<WorkoutSetLog>>(
        `/workout-sessions/${sessionId}/sets/${setLogId}`,
        payload,
      ),
    );
  },

  /** 13.1b POST /workout-sessions/:sessionId/sets */
  addSetLog(
    sessionId: string,
    payload: {
      memberWorkoutExerciseId?: string;
      exerciseId?: string;
      setNumber: number;
      status: SetLogStatus;
      actualReps?: number | null;
      actualWeightKg?: number | null;
      durationSeconds?: number | null;
    },
  ): Promise<WorkoutSetLog> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<WorkoutSetLog>>(
        `/workout-sessions/${sessionId}/sets`,
        payload,
      ),
    );
  },

  /** 14.1 GET /members/:memberId/strength-history */
  getStrengthHistory(
    memberId: string,
    params?: { exerciseId?: string; fromDate?: string; toDate?: string },
  ): Promise<StrengthHistoryPoint[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<StrengthHistoryPoint[]>>(
        `/members/${memberId}/strength-history`,
        { params },
      ),
    );
  },

  /** 14.2a GET /strength-suggestions */
  listStrengthSuggestions(params?: {
    status?: StrengthSuggestionStatus;
    memberId?: string;
  }): Promise<StrengthProgressionSuggestion[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<StrengthProgressionSuggestion[]>>(
        '/strength-suggestions',
        { params },
      ),
    );
  },

  /** 14.2b POST /strength-suggestions/:suggestionId/review */
  reviewStrengthSuggestion(
    suggestionId: string,
    payload: {
      decision: StrengthSuggestionDecision;
      approvedPrescription: StrengthPrescription;
      notifyMemberViaWhatsapp: boolean;
    },
  ) {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ id: string; status: StrengthSuggestionStatus }>>(
        `/strength-suggestions/${suggestionId}/review`,
        payload,
      ),
    );
  },

  /** 15.1a GET /members/:memberId/weights */
  listWeights(
    memberId: string,
    params?: { entrySource?: WeightEntrySource; fromDate?: string; toDate?: string },
  ): Promise<WeightLog[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<WeightLog[]>>(`/members/${memberId}/weights`, { params }),
    );
  },

  /** 15.1b POST /members/:memberId/weights (backend enforces TRAINER_VERIFIED) */
  addVerifiedWeight(
    memberId: string,
    payload: { weightKg: number; recordedAt: string; notes?: string },
  ): Promise<WeightLog> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<WeightLog>>(`/members/${memberId}/weights`, payload),
    );
  },

  /** 16.1a GET /members/:memberId/measurements */
  listMeasurements(memberId: string): Promise<BodyMeasurement[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<BodyMeasurement[]>>(`/members/${memberId}/measurements`),
    );
  },

  /** 16.1b POST /members/:memberId/measurements */
  addMeasurement(
    memberId: string,
    payload: {
      measuredDate: string;
      weightKg?: number | null;
      waistCm?: number | null;
      chestCm?: number | null;
      armsCm?: number | null;
      thighsCm?: number | null;
      customMeasurements?: Record<string, number>;
      notes?: string;
    },
  ): Promise<BodyMeasurement> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<BodyMeasurement>>(
        `/members/${memberId}/measurements`,
        payload,
      ),
    );
  },

  /** 17.1a GET /progress-photos */
  listProgressPhotos(params?: {
    reviewStatus?: PhotoReviewStatus;
    photoType?: PhotoType;
    month?: string;
  }): Promise<ProgressPhoto[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<ProgressPhoto[]>>('/progress-photos', { params }),
    );
  },

  /** 17.1b GET /members/:memberId/progress-photos/compare */
  comparePhotos(
    memberId: string,
    params: { monthA: string; monthB: string },
  ): Promise<PhotoComparisonResponse> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<PhotoComparisonResponse>>(
        `/members/${memberId}/progress-photos/compare`,
        { params },
      ),
    );
  },

  /** 17.2 PATCH /progress-photos/:photoId/review */
  reviewPhoto(
    photoId: string,
    payload: { photoType: PhotoType; reviewStatus: PhotoReviewStatus; photoMonth: string },
  ): Promise<ProgressPhoto> {
    return unwrap(
      apiClient.patch<ApiSuccessResponse<ProgressPhoto>>(
        `/progress-photos/${photoId}/review`,
        payload,
      ),
    );
  },

  /** 17.3 POST /members/:memberId/progress-photos */
  uploadProgressPhoto(
    memberId: string,
    file: File,
    photoMonth: string,
    photoType: Exclude<PhotoType, 'UNCLASSIFIED'>,
  ): Promise<ProgressPhoto> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('photoMonth', photoMonth);
    formData.append('photoType', photoType);
    return unwrap(
      apiClient.post<ApiSuccessResponse<ProgressPhoto>>(
        `/members/${memberId}/progress-photos`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      ),
    );
  },
};
