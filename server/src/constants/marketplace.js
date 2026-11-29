// Domain constants kept aligned with mobile/src/constants/config.ts

const CATEGORIES = Object.freeze([
  'Books',
  'Electronics',
  'Furniture',
  'Stationery',
  'Other',
]);

const CONDITIONS = Object.freeze([
  'Like New',
  'Excellent',
  'Good',
  'Fair',
  'Poor',
]);

const LISTING_TYPES = Object.freeze([
  'SALE',
  'FREE',
  'EXCHANGE',
]);

const LISTING_STATUSES = Object.freeze([
  'AVAILABLE',
  'RESERVED',
  'SOLD',
]);

const LISTING_STATUS_TRANSITIONS = Object.freeze({
  AVAILABLE: Object.freeze(['RESERVED', 'SOLD']),
  RESERVED: Object.freeze(['AVAILABLE', 'SOLD']),
  SOLD: Object.freeze([]),
});

const ENQUIRY_TYPES = Object.freeze([
  'GENERAL',
  'OFFER',
  'FREE_REQUEST',
  'EXCHANGE_PROPOSAL',
]);

const TRANSACTIONAL_ENQUIRY_TYPES = Object.freeze([
  'OFFER',
  'FREE_REQUEST',
  'EXCHANGE_PROPOSAL',
]);

const ENQUIRY_STATUSES = Object.freeze([
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'CANCELLED',
]);

const NOTIFICATION_TYPES = Object.freeze([
  'ENQUIRY_RECEIVED',
  'ENQUIRY_ACCEPTED',
  'ENQUIRY_REJECTED',
  'ENQUIRY_CANCELLED',
  'LISTING_RESERVED',
  'LISTING_SOLD',
]);

const SORT_OPTIONS = Object.freeze([
  'newest',
  'oldest',
  'price_asc',
  'price_desc',
  'relevance',
]);

const CONTACT_METHODS = Object.freeze([
  'in_app',
  'email',
  'phone',
]);

const PAGINATION = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 50,
});

const LISTING_LIMITS = Object.freeze({
  MAX_IMAGES: 5,
  MAX_IMAGE_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB per image
  MAX_PRICE_PAISE: 100_000_000, // INR 10,00,000 in paise
});

const ALLOWED_IMAGE_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

module.exports = {
  CATEGORIES,
  CONDITIONS,
  LISTING_TYPES,
  LISTING_STATUSES,
  LISTING_STATUS_TRANSITIONS,
  LISTING_LIMITS,
  ALLOWED_IMAGE_MIME_TYPES,
  ENQUIRY_TYPES,
  TRANSACTIONAL_ENQUIRY_TYPES,
  ENQUIRY_STATUSES,
  NOTIFICATION_TYPES,
  SORT_OPTIONS,
  CONTACT_METHODS,
  PAGINATION,
};
