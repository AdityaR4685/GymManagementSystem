import { apiClient, unwrap } from './client';
import type { ApiSuccessResponse } from '@/types/api';
import type { DietMeal, DietTemplate, MemberDietAssignment } from '@/types/models';
import type { FitnessGoal, FoodPreference } from '@/types/enums';

export interface SaveDietTemplatePayload {
  name: string;
  fitnessGoal: FitnessGoal;
  foodPreference: FoodPreference;
  description?: string;
  meals: DietMeal[];
}

export const dietsApi = {
  /** 8.1a GET /diet-templates */
  listTemplates(params?: {
    fitnessGoal?: FitnessGoal;
    foodPreference?: FoodPreference;
    isActive?: boolean;
  }): Promise<DietTemplate[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<DietTemplate[]>>('/diet-templates', { params }),
    );
  },

  /** 8.1b POST /diet-templates */
  createTemplate(payload: SaveDietTemplatePayload): Promise<DietTemplate> {
    return unwrap(apiClient.post<ApiSuccessResponse<DietTemplate>>('/diet-templates', payload));
  },

  /** 8.1c PUT /diet-templates/:templateId */
  updateTemplate(templateId: string, payload: SaveDietTemplatePayload): Promise<DietTemplate> {
    return unwrap(
      apiClient.put<ApiSuccessResponse<DietTemplate>>(`/diet-templates/${templateId}`, payload),
    );
  },

  /** 9.1a GET /members/:memberId/diet-assignments */
  listForMember(memberId: string): Promise<MemberDietAssignment[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<MemberDietAssignment[]>>(
        `/members/${memberId}/diet-assignments`,
      ),
    );
  },

  /** 9.1b POST /members/:memberId/diet-assignments */
  assignToMember(
    memberId: string,
    payload: {
      sourceTemplateId: string | null;
      planName: string;
      foodPreference: FoodPreference;
      startedAt: string;
      allergyOverrideNote?: string;
      meals?: DietMeal[];
    },
  ): Promise<{ id: string; versionNumber: number; warnings: string[] }> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ id: string; versionNumber: number; warnings: string[] }>>(
        `/members/${memberId}/diet-assignments`,
        payload,
      ),
    );
  },

  /** 9.1c PUT /diet-assignments/:assignmentId */
  updateAssignment(
    assignmentId: string,
    payload: { planName?: string; allergyOverrideNote?: string; meals: DietMeal[] },
  ) {
    return unwrap(
      apiClient.put<ApiSuccessResponse<MemberDietAssignment>>(
        `/diet-assignments/${assignmentId}`,
        payload,
      ),
    );
  },
};
