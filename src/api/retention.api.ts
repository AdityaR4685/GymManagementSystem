import { apiClient, unwrap, unwrapWithMeta } from './client';
import type { ApiSuccessResponse, PaginationParams } from '@/types/api';
import type {
  ArchivedMember,
  DeletionJob,
  LegalRetentionHold,
  MemberRetentionDetails,
  RetentionPolicy,
} from '@/types/models';
import type {
  CountdownAnchor,
  DeletionJobStatus,
  DeletionStatus,
  HoldCategory,
  RetentionApprovalStatus,
} from '@/types/enums';

export const retentionApi = {
  /** 24.3 GET /retention/archived-members */
  listArchivedMembers(
    params?: PaginationParams & { search?: string; deletionStatus?: DeletionStatus },
  ) {
    return unwrapWithMeta(
      apiClient.get<ApiSuccessResponse<ArchivedMember[]>>('/retention/archived-members', {
        params,
      }),
    );
  },

  /** 24.4 GET /retention/members/:memberId */
  getMemberRetention(memberId: string): Promise<MemberRetentionDetails> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<MemberRetentionDetails>>(`/retention/members/${memberId}`),
    );
  },

  /** 24.5 POST /retention/members/:memberId/reactivate */
  reactivateMember(
    memberId: string,
    payload: {
      newSubscriptionStartDate: string;
      newSubscriptionEndDate: string;
      whatsappConsentReconfirmed: boolean;
      notes?: string;
    },
  ) {
    return unwrap(
      apiClient.post<
        ApiSuccessResponse<{
          memberId: string;
          membershipStatus: string;
          deletionStatus: string;
          historyPreserved: boolean;
        }>
      >(`/retention/members/${memberId}/reactivate`, payload),
    );
  },

  /** 24.6 GET /retention/deletion-jobs (OWNER only) */
  listDeletionJobs(params?: PaginationParams & { status?: DeletionJobStatus }) {
    return unwrapWithMeta(
      apiClient.get<ApiSuccessResponse<DeletionJob[]>>('/retention/deletion-jobs', { params }),
    );
  },

  /** 24.7 POST /retention/deletion-jobs/:jobId/retry (OWNER only) */
  retryDeletionJob(jobId: string): Promise<{ jobId: string; status: DeletionJobStatus }> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ jobId: string; status: DeletionJobStatus }>>(
        `/retention/deletion-jobs/${jobId}/retry`,
        {},
      ),
    );
  },

  /** 24.8a GET /retention/policies (OWNER only) */
  listPolicies(): Promise<RetentionPolicy[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<RetentionPolicy[]>>('/retention/policies'),
    );
  },

  /** 24.8b PUT /retention/policies/current (OWNER only) */
  updateCurrentPolicy(payload: {
    policyName: string;
    retentionDurationDays: number;
    countdownAnchor: CountdownAnchor;
    advanceNoticeEnabled: boolean;
    advanceNoticeDaysBefore: number | null;
    advanceNoticeMaxSends: number;
    extensionAllowed: boolean;
    approvalStatus: RetentionApprovalStatus;
    effectiveDate: string;
  }): Promise<RetentionPolicy> {
    return unwrap(
      apiClient.put<ApiSuccessResponse<RetentionPolicy>>('/retention/policies/current', payload),
    );
  },

  /** 24.9a GET /retention/legal-holds (OWNER only) */
  listLegalHolds(): Promise<LegalRetentionHold[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<LegalRetentionHold[]>>('/retention/legal-holds'),
    );
  },

  /** 24.9b POST /retention/members/:memberId/legal-holds (OWNER only) */
  applyLegalHold(
    memberId: string,
    payload: {
      holdCategory: HoldCategory;
      reason: string;
      legalReference?: string;
      reviewDate?: string;
    },
  ) {
    return unwrap(
      apiClient.post<
        ApiSuccessResponse<{
          holdId: string;
          memberId: string;
          deletionStatus: string;
          isActive: boolean;
        }>
      >(`/retention/members/${memberId}/legal-holds`, payload),
    );
  },

  /** 24.9c PATCH /retention/legal-holds/:holdId/release (OWNER only) */
  releaseLegalHold(holdId: string, payload?: { releaseNotes?: string }) {
    return unwrap(
      apiClient.patch<ApiSuccessResponse<{ holdId: string; isActive: boolean }>>(
        `/retention/legal-holds/${holdId}/release`,
        payload ?? {},
      ),
    );
  },
};
