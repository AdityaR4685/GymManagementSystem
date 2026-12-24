import { apiClient, unwrap, unwrapWithMeta } from './client';
import type { ApiSuccessResponse, PaginationParams } from '@/types/api';
import type {
  AttendanceRecord,
  LeaveRequest,
  ScheduleAdjustment,
  ScheduleAdjustmentItem,
} from '@/types/models';
import type {
  AttendanceStatus,
  LeaveRequestStatus,
  ScheduleAdjustmentDecision,
  ScheduleAdjustmentStatus,
} from '@/types/enums';

export const attendanceApi = {
  /** 10.1a GET /attendance */
  list(params?: { date?: string; memberId?: string; month?: string }): Promise<AttendanceRecord[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<AttendanceRecord[]>>('/attendance', { params }),
    );
  },

  /** 10.1b POST /attendance/bulk */
  saveBulk(payload: {
    attendanceDate: string;
    entries: { memberId: string; status: AttendanceStatus; notes?: string | null }[];
  }): Promise<{ recordedCount: number }> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ recordedCount: number }>>('/attendance/bulk', payload),
    );
  },

  /** 11.1 GET /leave-requests */
  listLeaveRequests(
    params?: PaginationParams & { status?: LeaveRequestStatus; memberId?: string },
  ) {
    return unwrapWithMeta(
      apiClient.get<ApiSuccessResponse<LeaveRequest[]>>('/leave-requests', { params }),
    );
  },

  /** 11.2 POST /leave-requests/:leaveRequestId/review */
  reviewLeaveRequest(
    leaveRequestId: string,
    payload: { decision: 'APPROVED' | 'REJECTED'; trainerRemarks?: string },
  ) {
    return unwrap(
      apiClient.post<
        ApiSuccessResponse<{
          leaveRequestId: string;
          status: LeaveRequestStatus;
          scheduleAdjustmentId?: string | null;
        }>
      >(`/leave-requests/${leaveRequestId}/review`, payload),
    );
  },

  /** 11.3a GET /schedule-adjustments */
  listScheduleAdjustments(params?: { status?: ScheduleAdjustmentStatus }): Promise<ScheduleAdjustment[]> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<ScheduleAdjustment[]>>('/schedule-adjustments', { params }),
    );
  },

  /** 11.3b POST /schedule-adjustments/:adjustmentId/approve */
  approveScheduleAdjustment(
    adjustmentId: string,
    payload: {
      decision: ScheduleAdjustmentDecision;
      approvedSchedule: ScheduleAdjustmentItem[];
      sendWhatsappUpdate: boolean;
    },
  ) {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ id: string; status: ScheduleAdjustmentStatus }>>(
        `/schedule-adjustments/${adjustmentId}/approve`,
        payload,
      ),
    );
  },
};
