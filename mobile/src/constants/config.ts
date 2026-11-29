// API configuration constants

// Categories for product listings
export const CATEGORIES = [
  'Books',
  'Electronics',
  'Furniture',
  'Stationery',
  'Other',
] as const;

// Product conditions
export const CONDITIONS = [
  'Like New',
  'Excellent',
  'Good',
  'Fair',
  'Poor',
] as const;

// Listing types
export const LISTING_TYPES = [
  'SALE',
  'FREE',
  'EXCHANGE',
] as const;

// Listing statuses
export const LISTING_STATUSES = [
  'AVAILABLE',
  'RESERVED',
  'SOLD',
] as const;

// Sort options for marketplace
export const SORT_OPTIONS = [
  { label: 'Newest First', value: 'newest' },
  { label: 'Oldest First', value: 'oldest' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Most Relevant', value: 'relevance' },
] as const;

// Enquiry statuses
export const ENQUIRY_STATUSES = [
  'Pending',
  'Accepted',
  'Rejected',
] as const;

// Contact preferences
export const CONTACT_METHODS = ['in_app', 'email', 'phone'] as const;

// Secure storage keys (non-secret identifiers only)
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'swaply_auth_token',
} as const;

// Pagination
export const PAGE_SIZE = 20;
