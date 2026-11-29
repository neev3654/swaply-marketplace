export interface DashboardStats {
  totalListings: number;
  activeAvailableListings: number;
  reservedListings: number;
  soldListings: number;
  inactiveListings: number;
  totalReceivedEnquiries: number;
  pendingReceivedEnquiries: number;
  pendingOffers: number;
  sentEnquiries: number;
  savedListingsCount: number;
}

export interface DashboardStatsResponseData {
  stats: DashboardStats;
}

export type NotificationType =
  | 'ENQUIRY_RECEIVED'
  | 'ENQUIRY_ACCEPTED'
  | 'ENQUIRY_REJECTED'
  | 'ENQUIRY_CANCELLED'
  | 'LISTING_RESERVED'
  | 'LISTING_SOLD';

export interface NotificationRecord {
  _id: string;
  recipient: string;
  actor: string | null;
  type: NotificationType;
  title: string;
  message: string;
  relatedListing: string | null;
  relatedEnquiry: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationsListResponseData {
  notifications: NotificationRecord[];
}

export interface UnreadCountResponseData {
  unreadCount: number;
}
