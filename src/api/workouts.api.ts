import { apiClient, unwrap } from './client';
import type { ApiSuccessResponse } from '@/types/api';
import type {
  MemberWorkoutAssignment,
  WorkoutPlanDay,
  WorkoutTemplate,
} from '@/types/models';
import type {
  FitnessGoal,
  FitnessLevel,
  WorkoutAssignmentType,
  WorkoutTemplateType,
} from '@/types/enums';

export interface SaveWorkoutTemplatePayload {
  name: string;
  templateType: WorkoutTemplateType;
  fitnessGoal: FitnessGoal | null;
  fitnessLevel: FitnessLevel;
  totalDays: number;
  days: WorkoutPlanDay[];
}

export const workoutsApi = {
  /** 6.1 GET /workout-templates */
  listTemplates(params?: {
    templateType?: WorkoutTemplateType;
    fitnessGoal?: FitnessGoal;
    fitnessLevel?: FitnessLevel;
    isActive?: boolean;
  }): Promise<WorkoutTemplate[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<WorkoutTemplate[]>>('/workout-templates', { params }),
    );
  },

  /** 6.2a GET /workout-templates/:templateId */
  getTemplate(templateId: string): Promise<WorkoutTemplate> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<WorkoutTemplate>>(`/workout-templates/${templateId}`),
    );
  },

  /** 6.2b POST /workout-templates */
  createTemplate(payload: SaveWorkoutTemplatePayload): Promise<{ id: string; totalDays: number }> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ id: string; totalDays: number }>>(
        '/workout-templates',
        payload,
      ),
    );
  },

  /** 6.2c PUT /workout-templates/:templateId */
  updateTemplate(
    templateId: string,
    payload: SaveWorkoutTemplatePayload,
  ): Promise<{ id: string; totalDays: number }> {
    return unwrap(
      apiClient.put<ApiSuccessResponse<{ id: string; totalDays: number }>>(
        `/workout-templates/${templateId}`,
        payload,
      ),
    );
  },

  /** 7.1 POST /members/:memberId/workout-assignments */
  assignToMember(
    memberId: string,
    payload: {
      sourceTemplateId: string | null;
      planName: string;
      assignmentType: WorkoutAssignmentType;
      startedAt: string;
      days?: WorkoutPlanDay[];
    },
  ): Promise<{ id: string; versionNumber: number; status: string }> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ id: string; versionNumber: number; status: string }>>(
        `/members/${memberId}/workout-assignments`,
        payload,
      ),
    );
  },

  /** 7.2a GET /members/:memberId/workout-assignments */
  listForMember(memberId: string, includeHistory = true): Promise<MemberWorkoutAssignment[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<MemberWorkoutAssignment[]>>(
        `/members/${memberId}/workout-assignments`,
        { params: { includeHistory } },
      ),
    );
  },

  /** 7.2b PUT /workout-assignments/:assignmentId */
  updateAssignment(
    assignmentId: string,
    payload: { createNewVersion: boolean; planName: string; days: WorkoutPlanDay[] },
  ) {
    return unwrap(
      apiClient.put<ApiSuccessResponse<{ id: string; versionNumber: number; isActive: boolean }>>(
        `/workout-assignments/${assignmentId}`,
        payload,
      ),
    );
  },

  /** 7.3 POST /workout-assignments/:assignmentId/complete-beginner */
  completeBeginner(
    assignmentId: string,
    payload: { endedAt: string; nextTemplateId?: string },
  ) {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ completedAssignmentId: string; nextAssignmentId?: string }>>(
        `/workout-assignments/${assignmentId}/complete-beginner`,
        payload,
      ),
    );
  },
};
