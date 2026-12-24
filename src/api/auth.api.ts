import { apiClient, setAccessToken, unwrap } from './client';
import type { ApiSuccessResponse } from '@/types/api';
import type { AuthUser, LoginPayload, LoginResponse } from '@/types/models';

export const authApi = {
  /** 1.1 POST /auth/login */
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const res = await unwrap(
      apiClient.post<ApiSuccessResponse<LoginResponse>>('/auth/login', payload),
    );
    setAccessToken(res.accessToken);
    return res;
  },

  /** 1.2 POST /auth/refresh (uses HttpOnly cookie) */
  async refresh(): Promise<{ accessToken: string }> {
    const res = await unwrap(
      apiClient.post<ApiSuccessResponse<{ accessToken: string }>>('/auth/refresh', {}),
    );
    setAccessToken(res.accessToken);
    return res;
  },

  /** 1.3 POST /auth/logout */
  async logout(): Promise<void> {
    try {
      await apiClient.post<ApiSuccessResponse<null>>('/auth/logout', {});
    } finally {
      setAccessToken(null);
    }
  },

  /** 1.4 GET /auth/me */
  me(): Promise<AuthUser> {
    return unwrap(apiClient.get<ApiSuccessResponse<AuthUser>>('/auth/me'));
  },
};
