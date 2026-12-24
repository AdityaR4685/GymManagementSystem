import { apiClient, unwrap, unwrapWithMeta } from './client';
import type { ApiSuccessResponse, PaginationParams } from '@/types/api';
import type { WhatsappMessage } from '@/types/models';
import type { WhatsappDirection } from '@/types/enums';

export interface WhatsappMessageListParams extends PaginationParams {
  memberId?: string;
  direction?: WhatsappDirection;
  status?: string;
  messageType?: string;
  fromDate?: string;
  toDate?: string;
}

export const whatsappApi = {
  /** 20.1 GET /whatsapp/messages */
  listMessages(params?: WhatsappMessageListParams) {
    return unwrapWithMeta(
      apiClient.get<ApiSuccessResponse<WhatsappMessage[]>>('/whatsapp/messages', { params }),
    );
  },

  /** 20.2 POST /whatsapp/messages/send */
  sendMessage(payload: {
    memberId: string;
    messageType: string;
    targetDate: string;
  }): Promise<{ whatsappMessageId: string; status: string }> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ whatsappMessageId: string; status: string }>>(
        '/whatsapp/messages/send',
        payload,
      ),
    );
  },

  /** 20.3 POST /whatsapp/messages/:messageId/retry */
  retryMessage(messageId: string): Promise<{ id: string; status: string; retryCount: number }> {
    return unwrap(
      apiClient.post<ApiSuccessResponse<{ id: string; status: string; retryCount: number }>>(
        `/whatsapp/messages/${messageId}/retry`,
        {},
      ),
    );
  },
};
