import { apiClient, unwrap, unwrapWithMeta } from './client';
import type { ApiSuccessResponse, PaginationParams } from '@/types/api';
import type {
  CreateMemberPayload,
  MemberHealthInfo,
  MemberProfile,
  MemberSummary,
  UpdateConsentPayload,
} from '@/types/models';
import type { FitnessGoal, FitnessLevel, MembershipStatus } from '@/types/enums';

export interface MemberListParams extends PaginationParams {
  search?: string;
  membershipStatus?: MembershipStatus;
  fitnessGoal?: FitnessGoal;
  fitnessLevel?: FitnessLevel;
}

export const membersApi = {
  /** 3.1 GET /members (defaults to ACTIVE on backend) */
  list(params?: MemberListParams) {
    return unwrapWithMeta(
      apiClient.get<ApiSuccessResponse<MemberSummary[]>>('/members', { params }),
    );
  },

  /** 3.2 POST /members */
  create(payload: CreateMemberPayload): Promise<{ id: string; memberCode: string; whatsappNumberE164: string }> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ id: string; memberCode: string; whatsappNumberE164: string }>>(
        '/members',
        payload,
      ),
    );
  },

  /** 3.3 GET /members/:memberId */
  getById(memberId: string): Promise<MemberProfile> {
    return unwrap(apiClient.get<ApiSuccessResponse<MemberProfile>>(`/members/${memberId}`));
  },

  /** 3.4 PATCH /members/:memberId */
  update(memberId: string, payload: Partial<MemberProfile>): Promise<MemberProfile> {
    return unwrap(
      apiClient.patch<ApiSuccessResponse<MemberProfile>>(`/members/${memberId}`, payload),
    );
  },

  /** 3.5 PATCH /members/:memberId/status */
  updateStatus(
    memberId: string,
    payload: { membershipStatus: MembershipStatus; discontinuedAt?: string; reason?: string },
  ) {
    return unwrap(
      apiClient.patch<ApiSuccessResponse<Record<string, unknown>>>(
        `/members/${memberId}/status`,
        payload,
      ),
    );
  },

  /** 3.6 POST /members/:memberId/goal */
  changeGoal(
    memberId: string,
    payload: { fitnessGoal: FitnessGoal; effectiveDate: string; changeReason?: string },
  ) {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ memberId: string; activeFitnessGoal: FitnessGoal }>>(
        `/members/${memberId}/goal`,
        payload,
      ),
    );
  },

  /** 3.7a PUT /members/:memberId/health */
  updateHealth(memberId: string, payload: Omit<MemberHealthInfo, 'disclaimer'>) {
    return unwrap(
      apiClient.put<ApiSuccessResponse<{ memberId: string; disclaimer: string }>>(
        `/members/${memberId}/health`,
        payload,
      ),
    );
  },

  /** 3.7b PUT /members/:memberId/consents */
  updateConsent(memberId: string, payload: UpdateConsentPayload) {
    return unwrap(
      apiClient.put<ApiSuccessResponse<Record<string, unknown>>>(
        `/members/${memberId}/consents`,
        payload,
      ),
    );
  },

  /** 24.1 PATCH /members/:memberId/subscription */
  updateSubscription(
    memberId: string,
    payload: { subscriptionStartDate: string; subscriptionEndDate: string },
  ) {
    return unwrap(
      apiClient.patch<ApiSuccessResponse<{ memberId: string; membershipStatus: MembershipStatus; subscriptionEndDate: string }>>(
        `/members/${memberId}/subscription`,
        payload,
      ),
    );
  },

  /** 24.2 POST /members/:memberId/discontinue */
  discontinue(memberId: string, payload: { discontinuedAt: string; reason?: string }) {
    return unwrap(
      apiClient.post<
        ApiSuccessResponse<{
          memberId: string;
          membershipStatus: MembershipStatus;
          archivedAt: string;
          retentionPeriodDays: number;
          retentionApprovalStatus: string;
          deletionScheduledAt: string;
          deletionStatus: string;
        }>
      >(`/members/${memberId}/discontinue`, payload),
    );
  },
};
