import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { env, isApiConfigured } from '@/config/env';
import { ApiClientError, type ApiErrorResponse, type ApiSuccessResponse } from '@/types/api';

/**
 * In-memory access token storage strictly matching 05_Backend_Architecture.md §5.
 * Access tokens are NEVER stored in localStorage or sessionStorage.
 * Refresh tokens live exclusively in HttpOnly, Secure, SameSite=Strict cookies
 * scoped to /api/v1/auth.
 */
let inMemoryAccessToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function registerUnauthorizedHandler(handler: () => void): void {
  onUnauthorizedCallback = handler;
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl || undefined,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
  timeout: 25000,
});

function toApiClientError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiErrorResponse>;
    if (!axiosErr.response) {
      return new ApiClientError(
        isApiConfigured()
          ? 'Unable to reach the backend server. Please verify the API URL and network connection.'
          : 'API base URL is not configured (VITE_API_BASE_URL is empty).',
        0,
        'NETWORK_ERROR',
      );
    }
    const { status, data } = axiosErr.response;
    return new ApiClientError(
      data?.message || axiosErr.message || `Request failed (${status})`,
      status,
      data?.error?.code || `HTTP_${status}`,
      data?.error?.details || [],
    );
  }
  return new ApiClientError(
    error instanceof Error ? error.message : 'Unexpected client error',
    0,
    'UNKNOWN_ERROR',
  );
}

export async function refreshAccessToken(): Promise<string | null> {
  if (!isApiConfigured()) return null;
  if (!refreshPromise) {
    refreshPromise = axios
      .post<ApiSuccessResponse<{ accessToken: string }>>(
        `${env.apiBaseUrl}/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
        },
      )
      .then((res) => {
        const token = res.data?.data?.accessToken ?? null;
        setAccessToken(token);
        return token;
      })
      .catch(() => {
        setAccessToken(null);
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (!isApiConfigured()) {
    return Promise.reject(
      new ApiClientError(
        'VITE_API_BASE_URL is not configured. Set it in .env or enable VITE_DEMO_MODE=true for UI preview.',
        0,
        'API_NOT_CONFIGURED',
      ),
    );
  }
  if (inMemoryAccessToken && config.headers) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;
    const url = originalRequest?.url ?? '';
    const isAuthEndpoint =
      url.includes('/auth/login') || url.includes('/auth/refresh') || url.includes('/auth/logout');

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return apiClient(originalRequest);
      }
      setAccessToken(null);
      onUnauthorizedCallback?.();
    }

    return Promise.reject(toApiClientError(error));
  },
);

export function unwrap<T>(promise: Promise<{ data: ApiSuccessResponse<T> }>): Promise<T> {
  return promise.then((res) => res.data.data);
}

export function unwrapWithMeta<T>(
  promise: Promise<{ data: ApiSuccessResponse<T> }>,
): Promise<{ data: T; meta?: ApiSuccessResponse<T>['meta']; message: string }> {
  return promise.then((res) => ({
    data: res.data.data,
    meta: res.data.meta,
    message: res.data.message,
  }));
}
