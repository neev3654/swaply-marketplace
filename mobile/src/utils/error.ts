import { isAxiosError, type AxiosError } from 'axios';
import type { ApiErrorResponse, AppApiError } from '@/types';

/**
 * Normalize Axios and runtime errors into a consistent UI-friendly shape.
 * Distinguishes network reachability issues from server 401/4xx/5xx responses.
 */
export function parseApiError(
  error: unknown,
  fallbackMessage = 'Something went wrong. Please try again.'
): AppApiError {
  if (isAxiosError<ApiErrorResponse>(error)) {
    const axiosErr = error as AxiosError<ApiErrorResponse>;

    // No response means network/timeout/offline/unreachable backend
    if (!axiosErr.response) {
      const isTimeout = axiosErr.code === 'ECONNABORTED';
      return {
        message: isTimeout
          ? 'Request timed out. Please check your connection and try again.'
          : 'Unable to reach the Swaply server. Check your Wi-Fi or server status.',
        isNetworkError: true,
        isUnauthorized: false,
        fieldErrors: {},
      };
    }

    const { status, data } = axiosErr.response;
    const fieldErrors: Record<string, string> = {};

    if (Array.isArray(data?.errors)) {
      for (const item of data.errors) {
        if (item.field && !fieldErrors[item.field]) {
          fieldErrors[item.field] = item.message;
        }
      }
    }

    return {
      message: data?.message || fallbackMessage,
      statusCode: status,
      isNetworkError: false,
      isUnauthorized: status === 401,
      fieldErrors,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message || fallbackMessage,
      isNetworkError: false,
      isUnauthorized: false,
      fieldErrors: {},
    };
  }

  return {
    message: fallbackMessage,
    isNetworkError: false,
    isUnauthorized: false,
    fieldErrors: {},
  };
}
