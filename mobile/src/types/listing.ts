export type ListingCategory =
  | 'Books'
  | 'Electronics'
  | 'Furniture'
  | 'Stationery'
  | 'Other';

export type ListingCondition =
  | 'Like New'
  | 'Excellent'
  | 'Good'
  | 'Fair'
  | 'Poor';

export type ListingType = 'SALE' | 'FREE' | 'EXCHANGE';

export type ListingStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD';

export interface ListingImage {
  url: string;
  publicId: string;
  width: number | null;
  height: number | null;
  isPrimary: boolean;
}

export interface SelectedUploadImage {
  id: string;
  uri: string;
  fileName: string;
  mimeType: string;
  width?: number;
  height?: number;
  publicId?: string;
  isExisting?: boolean;
  isPrimary: boolean;
}

export interface ListingSellerSummary {
  _id: string;
  name: string;
  college: string;
  profilePicture: string;
  bio: string;
  email?: string;
  phone?: string;
  contactPreferences?: {
    showEmail: boolean;
    showPhone: boolean;
    preferredMethod: 'in_app' | 'email' | 'phone';
  };
  createdAt?: string;
}

export interface SellerProfileStats {
  activeListings: number;
  soldListings: number;
}

export interface SellerProfileResponseData {
  seller: ListingSellerSummary;
  stats: SellerProfileStats;
}

export type FavoriteAvailabilityState =
  | 'AVAILABLE'
  | 'RESERVED'
  | 'SOLD'
  | 'INACTIVE'
  | 'DELETED';

export interface FavoriteSnapshot {
  title: string;
  category: ListingCategory;
  listingType: ListingType;
  price: number | null;
  thumbnailUrl: string;
}

export interface FavoriteItem {
  _id: string;
  listingId: string;
  isAvailable: boolean;
  availabilityState: FavoriteAvailabilityState;
  unavailableReason: string | null;
  listing: Listing | null;
  snapshot: FavoriteSnapshot;
  savedAt: string;
}

export interface FavoritesListResponseData {
  favorites: FavoriteItem[];
}

export interface SaveFavoriteResponseData {
  favorite: FavoriteItem;
}

export interface Listing {
  _id: string;
  seller: ListingSellerSummary | string;
  title: string;
  description: string;
  category: ListingCategory;
  condition: ListingCondition;
  listingType: ListingType;
  price: number | null;
  exchangePreference: string;
  images: ListingImage[];
  status: ListingStatus;
  isActive: boolean;
  reservedFor: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateListingPayload {
  title: string;
  description: string;
  category: ListingCategory;
  condition: ListingCondition;
  listingType: ListingType;
  price?: number | null;
  exchangePreference?: string;
  primaryImageIndex?: number;
}

export interface UpdateListingPayload {
  title?: string;
  description?: string;
  category?: ListingCategory;
  condition?: ListingCondition;
  listingType?: ListingType;
  price?: number | null;
  exchangePreference?: string;
  removeImagePublicIds?: string[];
  primaryImageIndex?: number;
  primaryImagePublicId?: string;
}

export interface ListingResponseData {
  listing: Listing;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ListingsListResponseData {
  listings: Listing[];
}

export interface MyListingsQuery {
  page?: number;
  limit?: number;
  status?: ListingStatus;
  isActive?: boolean;
}

export interface UpdateListingStatusPayload {
  status: ListingStatus;
  reservedFor?: string | null;
  note?: string;
}

export type SortOption =
  | 'newest'
  | 'oldest'
  | 'price_asc'
  | 'price_desc'
  | 'relevance';

export interface DiscoverListingsQuery {
  page?: number;
  limit?: number;
  category?: ListingCategory;
  condition?: ListingCondition;
  listingType?: ListingType;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: SortOption;
}

export interface UpdateListingVisibilityPayload {
  isActive: boolean;
}
