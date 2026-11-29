import apiClient, { type AuthRequestConfig } from './api';
import type {
  ApiSuccessResponse,
  AuthResponseData,
  ChangePasswordPayload,
  HealthCheckResponse,
  LoginPayload,
  MeResponseData,
  RegisterPayload,
  UpdateProfilePayload,
  User,
} from '@/types';

async function register(payload: RegisterPayload): Promise<AuthResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<AuthResponseData>>(
    '/auth/register',
    payload
  );
  return response.data.data;
}

async function login(payload: LoginPayload): Promise<AuthResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<AuthResponseData>>(
    '/auth/login',
    payload
  );
  return response.data.data;
}

async function getMe(options?: { skipUnauthorizedHandler?: boolean }): Promise<User> {
  const config: AuthRequestConfig = options?.skipUnauthorizedHandler
    ? { skipUnauthorizedHandler: true }
    : {};
  const response = await apiClient.get<ApiSuccessResponse<MeResponseData>>('/auth/me', config);
  return response.data.data.user;
}

async function updateProfile(payload: UpdateProfilePayload): Promise<User> {
  const response = await apiClient.patch<ApiSuccessResponse<MeResponseData>>(
    '/auth/me',
    payload
  );
  return response.data.data.user;
}

async function changePassword(payload: ChangePasswordPayload): Promise<AuthResponseData> {
  const response = await apiClient.patch<ApiSuccessResponse<AuthResponseData>>(
    '/auth/password',
    payload
  );
  return response.data.data;
}

async function checkHealth(): Promise<HealthCheckResponse> {
  const response = await apiClient.get<HealthCheckResponse>('/health');
  return response.data;
}

export const authService = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  checkHealth,
};
