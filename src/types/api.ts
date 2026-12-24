/**
 * Standard API envelopes matching 07_API_Documentation.md Section 3.
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: {
    code: string;
    details?: ApiErrorDetail[];
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export class ApiClientError extends Error {
  statusCode: number;
  code: string;
  details: ApiErrorDetail[];

  constructor(
    message: string,
    statusCode: number,
    code = 'UNKNOWN_ERROR',
    details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
