import type { Listing } from './listing';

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

// Listing domain types
export type {
  ListingCategory,
  ListingCondition,
  ListingType,
  ListingStatus,
  ListingImage,
  SelectedUploadImage,
  ListingSellerSummary,
  Listing,
  CreateListingPayload,
  UpdateListingPayload,
  ListingResponseData,
  ListingsListResponseData,
  MyListingsQuery,
  PaginationMeta,
  UpdateListingStatusPayload,
  UpdateListingVisibilityPayload,
  SortOption,
  DiscoverListingsQuery,
  SellerProfileStats,
  SellerProfileResponseData,
  FavoriteAvailabilityState,
  FavoriteSnapshot,
  FavoriteItem,
  FavoritesListResponseData,
  SaveFavoriteResponseData,
} from './listing';

export type {
  EnquiryType,
  EnquiryStatus,
  EnquiryListingSummary,
  EnquiryListingSnapshot,
  EnquiryRecord,
  CreateEnquiryPayload,
  RespondEnquiryPayload,
  ListEnquiriesQuery,
  EnquiryResponseData,
  EnquiriesListResponseData,
} from './enquiry';

export type {
  DashboardStats,
  DashboardStatsResponseData,
  NotificationType,
  NotificationRecord,
  NotificationsListResponseData,
  UnreadCountResponseData,
} from './dashboard';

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
