// Domain constants kept aligned with mobile/src/constants/config.ts

const CATEGORIES = Object.freeze([
  'Books',
  'Electronics',
  'Furniture',
  'Stationery',
  'Other',
]);

const CONDITIONS = Object.freeze([
  'New',
  'Like New',
  'Good',
  'Fair',
  'Poor',
]);

const LISTING_TYPES = Object.freeze([
  'For Sale',
  'Free',
  'Exchange',
]);

const LISTING_STATUSES = Object.freeze([
  'Available',
  'Reserved',
  'Sold',
]);

const ENQUIRY_STATUSES = Object.freeze([
  'Pending',
  'Accepted',
  'Rejected',
]);

const SORT_OPTIONS = Object.freeze([
  'newest',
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

module.exports = {
  CATEGORIES,
  CONDITIONS,
  LISTING_TYPES,
  LISTING_STATUSES,
  ENQUIRY_STATUSES,
  SORT_OPTIONS,
  CONTACT_METHODS,
  PAGINATION,
};
