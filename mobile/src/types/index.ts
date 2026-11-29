export type {
  ContactMethod,
  ContactPreferences,
  User,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  ChangePasswordPayload,
  AuthResponseData,
  MeResponseData,
  ValidationFieldError,
  ApiSuccessResponse,
  ApiErrorResponse,
  AppApiError,
} from './auth';

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export interface HealthCheckResponse {
  success: boolean;
  message: string;
  timestamp: string;
  uptime: number;
  environment: string;
  database?: string;
}

// Placeholder domain types for upcoming marketplace phases
export interface Listing {
  _id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  listingType: string;
  status: string;
  images: string[];
  seller: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  _id: string;
  listing: Listing | string;
  buyer: string;
  seller: string;
  message: string;
  offerPrice?: number;
  exchangeItem?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}
