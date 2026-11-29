export type ContactMethod = 'in_app' | 'email' | 'phone';

export interface ContactPreferences {
  showEmail: boolean;
  showPhone: boolean;
  preferredMethod: ContactMethod;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  college: string;
  phone: string;
  profilePicture: string;
  bio: string;
  contactPreferences: ContactPreferences;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  college: string;
  phone?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  college?: string;
  phone?: string;
  profilePicture?: string;
  bio?: string;
  contactPreferences?: Partial<ContactPreferences>;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface AuthResponseData {
  user: User;
  token: string;
}

export interface MeResponseData {
  user: User;
}

export interface ValidationFieldError {
  field: string;
  message: string;
}

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ValidationFieldError[];
}

export interface AppApiError {
  message: string;
  statusCode?: number;
  isNetworkError: boolean;
  isUnauthorized: boolean;
  fieldErrors: Record<string, string>;
}
