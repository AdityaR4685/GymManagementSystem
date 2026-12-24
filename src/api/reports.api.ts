import { apiClient, unwrap } from './client';
import type { ApiSuccessResponse } from '@/types/api';
import type { MonthlyAnalysis, MonthlyReportResult } from '@/types/models';

export const reportsApi = {
  /** 18.1a POST /members/:memberId/monthly-analysis/generate */
  generateAnalysis(memberId: string, month: string): Promise<MonthlyAnalysis> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<MonthlyAnalysis>>(
        `/members/${memberId}/monthly-analysis/generate`,
        { month },
      ),
    );
  },

  /** 18.1b GET /members/:memberId/monthly-analysis */
  getAnalysis(memberId: string, month: string): Promise<MonthlyAnalysis> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<MonthlyAnalysis>>(
        `/members/${memberId}/monthly-analysis`,
        { params: { month } },
      ),
    );
  },

  /** 18.2 PUT /monthly-analysis/:analysisId/remarks */
  saveRemarks(
    analysisId: string,
    payload: {
      editedObservationText: string;
      trainerComments: string;
      nextMonthSuggestions: string;
    },
  ): Promise<{ analysisId: string; isApproved: boolean }> {
    return unwrap(
      apiClient.put<ApiSuccessResponse<{ analysisId: string; isApproved: boolean }>>(
        `/monthly-analysis/${analysisId}/remarks`,
        payload,
      ),
    );
  },

  /** 19.1 POST /monthly-analysis/:analysisId/approve-and-generate-pdf */
  approveAndGeneratePdf(
    analysisId: string,
    payload: { passwordProtect?: boolean } = { passwordProtect: false },
  ): Promise<MonthlyReportResult> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<MonthlyReportResult>>(
        `/monthly-analysis/${analysisId}/approve-and-generate-pdf`,
        payload,
      ),
    );
  },

  /** 19.2a GET /monthly-reports/:reportId/download */
  getDownloadUrl(reportId: string): Promise<{ downloadUrl: string; expiresInSeconds?: number }> {
    return unwrap(
      apiClient.get<ApiSuccessResponse<{ downloadUrl: string; expiresInSeconds?: number }>>(
        `/monthly-reports/${reportId}/download`,
      ),
    );
  },

  /** 19.2b POST /monthly-reports/:reportId/send-whatsapp */
  sendReportViaWhatsapp(
    reportId: string,
    payload: { customCaption?: string } = {},
  ): Promise<{ reportId: string; whatsappMessageId: string; status: string }> {
    return unwrap(
      apiClient.post<
        ApiSuccessResponse<{ reportId: string; whatsappMessageId: string; status: string }>
      >(`/monthly-reports/${reportId}/send-whatsapp`, payload),
    );
  },
};
