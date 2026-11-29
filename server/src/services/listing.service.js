const Listing = require('../models/Listing');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { LISTING_STATUS_TRANSITIONS } = require('../constants/marketplace');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { serializeListing } = require('../utils/listingSerializer');

const PUBLIC_SELLER_FIELDS =
  'name college profilePicture bio contactPreferences email phone createdAt';

const EDITABLE_LISTING_FIELDS = [
  'title',
  'description',
  'category',
  'condition',
  'listingType',
  'price',
  'exchangePreference',
  'images',
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getSortOrder(sort) {
  switch (sort) {
    case 'price_asc':
      return { price: 1, createdAt: -1 };
    case 'price_desc':
      return { price: -1, createdAt: -1 };
    case 'relevance':
    case 'newest':
    default:
      return { createdAt: -1 };
  }
}

/**
 * Fetch a non-deleted listing and verify that `userId` is its owner.
 */
async function findOwnedListing(listingId, userId) {
  const listing = await Listing.findOne({ _id: listingId, deletedAt: null });

  if (!listing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Listing not found');
  }

  if (String(listing.seller) !== String(userId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to modify this listing'
    );
  }

  return listing;
}

/**
 * Normalize and validate listingType + price + exchangePreference on merged state.
 */
function applyListingTypeRules(listing, payload) {
  const nextType = payload.listingType ?? listing.listingType;

  if (nextType === 'SALE') {
    const nextPrice = payload.price !== undefined ? payload.price : listing.price;
    if (!Number.isInteger(nextPrice) || nextPrice < 1) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'SALE listings require a positive integer price in paise'
      );
    }
    listing.price = nextPrice;
    listing.exchangePreference = '';
    return;
  }

  if (nextType === 'FREE') {
    if (payload.price !== undefined && payload.price !== null && payload.price !== 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'FREE listings must have a price of 0');
    }
    if (payload.exchangePreference && payload.exchangePreference.trim().length > 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'FREE listings should not specify an exchange preference'
      );
    }
    listing.price = 0;
    listing.exchangePreference = '';
    return;
  }

  if (nextType === 'EXCHANGE') {
    if (payload.price !== undefined && payload.price !== null && payload.price !== 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'EXCHANGE listings cannot have a monetary price'
      );
    }
    const nextExchange =
      payload.exchangePreference !== undefined
        ? payload.exchangePreference
        : listing.exchangePreference;

    if (!nextExchange || nextExchange.trim().length < 3) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'EXCHANGE listings require an exchange preference of at least 3 characters'
      );
    }
    listing.price = null;
    listing.exchangePreference = nextExchange.trim();
  }
}

/**
 * Create a new product listing owned by the authenticated user.
 */
async function createListing(sellerId, payload) {
  const listingData = {
    seller: sellerId,
    title: payload.title,
    description: payload.description,
    category: payload.category,
    condition: payload.condition,
    listingType: payload.listingType,
    price: payload.listingType === 'SALE' ? payload.price : payload.listingType === 'FREE' ? 0 : null,
    exchangePreference:
      payload.listingType === 'EXCHANGE' ? payload.exchangePreference : '',
    images: payload.images || [],
    status: 'AVAILABLE',
    isActive: true,
    statusHistory: [
      {
        status: 'AVAILABLE',
        changedBy: sellerId,
        changedAt: new Date(),
        note: 'Listing created',
      },
    ],
  };

  const listing = await Listing.create(listingData);
  await listing.populate('seller', PUBLIC_SELLER_FIELDS);

  return serializeListing(listing, { includeOwnerMeta: true });
}

/**
 * Paginated marketplace discovery for active, non-sold, non-deleted listings.
 */
async function discoverListings(query = {}) {
  const { page, limit, skip } = parsePagination(query);

  const filter = {
    deletedAt: null,
    isActive: true,
    status: { $in: ['AVAILABLE', 'RESERVED'] },
  };

  if (query.category) {
    filter.category = query.category;
  }

  if (query.condition) {
    filter.condition = query.condition;
  }

  if (query.listingType) {
    filter.listingType = query.listingType;
  }

  if (query.search) {
    const safePattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: safePattern }, { description: safePattern }];
  }

  const sortOrder = getSortOrder(query.sort);

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .populate('seller', PUBLIC_SELLER_FIELDS),
    Listing.countDocuments(filter),
  ]);

  return {
    listings: listings.map((item) => serializeListing(item)),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

/**
 * Retrieve all non-deleted listings owned by the authenticated user.
 */
async function getMyListings(sellerId, query = {}) {
  const { page, limit, skip } = parsePagination(query);

  const filter = {
    seller: sellerId,
    deletedAt: null,
  };

  if (query.status) {
    filter.status = query.status;
  }

  if (typeof query.isActive === 'boolean') {
    filter.isActive = query.isActive;
  }

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('seller', PUBLIC_SELLER_FIELDS),
    Listing.countDocuments(filter),
  ]);

  return {
    listings: listings.map((item) => serializeListing(item, { includeOwnerMeta: true })),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

/**
 * Retrieve a single non-deleted listing. Private/inactive listings are visible only to their owner.
 */
async function getListingById(listingId, viewerId = null) {
  const listing = await Listing.findOne({ _id: listingId, deletedAt: null }).populate(
    'seller',
    PUBLIC_SELLER_FIELDS
  );

  if (!listing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Listing not found');
  }

  const sellerId = listing.seller?._id ? listing.seller._id : listing.seller;
  const isOwner = Boolean(viewerId && String(sellerId) === String(viewerId));

  if (!listing.isActive && !isOwner) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Listing not found');
  }

  return serializeListing(listing, { includeOwnerMeta: isOwner });
}

/**
 * Update permitted fields on an owner's active/non-sold listing.
 */
async function updateListing(listingId, userId, payload) {
  const listing = await findOwnedListing(listingId, userId);

  if (listing.status === 'SOLD') {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Sold listings cannot be edited');
  }

  applyListingTypeRules(listing, payload);

  for (const field of EDITABLE_LISTING_FIELDS) {
    if (field === 'price' || field === 'exchangePreference') {
      continue; // Handled cleanly by applyListingTypeRules
    }
    if (payload[field] !== undefined) {
      listing[field] = payload[field];
    }
  }

  await listing.save();
  await listing.populate('seller', PUBLIC_SELLER_FIELDS);

  return serializeListing(listing, { includeOwnerMeta: true });
}

/**
 * Transition listing status (AVAILABLE <-> RESERVED -> SOLD) with history tracking.
 */
async function updateListingStatus(listingId, userId, { status, reservedFor, note }) {
  const listing = await findOwnedListing(listingId, userId);

  const allowedTransitions = LISTING_STATUS_TRANSITIONS[listing.status] || [];
  if (!allowedTransitions.includes(status)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Cannot transition listing status from ${listing.status} to ${status}`
    );
  }

  if (status === 'RESERVED' && reservedFor) {
    if (String(reservedFor) === String(userId)) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'You cannot reserve your own listing for yourself'
      );
    }

    const buyer = await User.findById(reservedFor);
    if (!buyer || !buyer.isActive) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Target user for reservation was not found');
    }

    listing.reservedFor = buyer._id;
  } else if (status !== 'RESERVED') {
    listing.reservedFor = null;
  } else {
    listing.reservedFor = null;
  }

  listing.status = status;
  listing.statusHistory.push({
    status,
    changedBy: userId,
    changedAt: new Date(),
    note: note || `Status changed to ${status}`,
  });

  await listing.save();
  await listing.populate('seller', PUBLIC_SELLER_FIELDS);

  return serializeListing(listing, { includeOwnerMeta: true });
}

/**
 * Activate or deactivate a listing without altering its lifecycle status.
 */
async function updateListingVisibility(listingId, userId, { isActive }) {
  const listing = await findOwnedListing(listingId, userId);

  if (isActive && listing.status === 'SOLD') {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Sold listings cannot be reactivated');
  }

  listing.isActive = isActive;
  await listing.save();
  await listing.populate('seller', PUBLIC_SELLER_FIELDS);

  return serializeListing(listing, { includeOwnerMeta: true });
}

/**
 * Soft-delete a listing so future enquiries and favorites preserve valid references.
 */
async function softDeleteListing(listingId, userId) {
  const listing = await findOwnedListing(listingId, userId);

  const deletedAt = new Date();
  listing.deletedAt = deletedAt;
  listing.deletedBy = userId;
  listing.isActive = false;
  listing.statusHistory.push({
    status: listing.status,
    changedBy: userId,
    changedAt: deletedAt,
    note: 'Listing archived by owner',
  });

  await listing.save();

  return {
    _id: String(listing._id),
    deletedAt,
  };
}

module.exports = {
  createListing,
  discoverListings,
  getMyListings,
  getListingById,
  updateListing,
  updateListingStatus,
  updateListingVisibility,
  softDeleteListing,
};
