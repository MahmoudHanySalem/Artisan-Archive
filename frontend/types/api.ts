/** Standard API envelope returned by all endpoints */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
  errors?: Record<string, string[]>;
  meta?: {
    pagination?: Pagination;
  };
}

export interface Pagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}

export type ApiError = {
  response?: {
    data?: ApiResponse;
    status?: number;
  };
  message: string;
};
