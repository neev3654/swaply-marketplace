import {
  create,
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { ApiErrorResponse } from '@/types';

// EXPO_PUBLIC_ prefixed env vars are inlined at build time by Expo
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000';

export interface AuthRequestConfig extends AxiosRequestConfig {
  skipUnauthorizedHandler?: boolean;
}

let currentAuthToken: string | null = null;
let unauthorizedHandler: ((message: string) => void) | null = null;
let isHandlingUnauthorized = false;

export function setApiAuthToken(token: string | null): void {
  currentAuthToken = token;
}

export function setUnauthorizedHandler(handler: ((message: string) => void) | null): void {
  unauthorizedHandler = handler;
}

export function resetUnauthorizedFlag(): void {
  isHandlingUnauthorized = false;
}

const apiClient = create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach Bearer token and let React Native set multipart boundaries for FormData
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (currentAuthToken && !config.headers.get('Authorization')) {
      config.headers.set('Authorization', `Bearer ${currentAuthToken}`);
    }
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      config.headers.delete('Content-Type');
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 session expiration cleanly without infinite retries or duplicate logout calls
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;
    const requestConfig = error.config as AuthRequestConfig | undefined;
    const requestUrl = requestConfig?.url || '';
    const skipUnauthorized = Boolean(requestConfig?.skipUnauthorizedHandler);

    const isCredentialRequest =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/password');

    if (
      status === 401 &&
      !skipUnauthorized &&
      !isCredentialRequest &&
      currentAuthToken &&
      unauthorizedHandler &&
      !isHandlingUnauthorized
    ) {
      isHandlingUnauthorized = true;
      const message =
        error.response?.data?.message || 'Your session has expired. Please sign in again.';
      unauthorizedHandler(message);
    }

    return Promise.reject(error);
  }
);

export default apiClient;
