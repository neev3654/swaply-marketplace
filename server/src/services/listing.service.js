const mongoose = require('mongoose');
const Listing = require('../models/Listing');
const User = require('../models/User');
const Enquiry = require('../models/Enquiry');
const mediaService = require('./media.service');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const {
  LISTING_STATUS_TRANSITIONS,
  LISTING_LIMITS,
} = require('../constants/marketplace');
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
    case 'oldest':
      return { createdAt: 1, _id: 1 };
    case 'price_asc':
      return { price: 1, createdAt: -1, _id: -1 };
    case 'price_desc':
      return { price: -1, createdAt: -1, _id: -1 };
    case 'relevance':
    case 'newest':
    default:
      return { createdAt: -1, _id: -1 };
  }
}

/**
 * Compute deterministic search relevance score for a listing against a query string.
 */
function scoreListingRelevance(listing, rawQuery) {
  const query = rawQuery.trim().toLowerCase();
  const title = String(listing.title || '').toLowerCase();
  const description = String(listing.description || '').toLowerCase();
  const tokens = query.split(/\s+/).filter((t) => t.length >= 2);

  let score = 0;

  if (title.startsWith(query)) score += 15;
  else if (title.includes(query)) score += 10;

  if (description.includes(query)) score += 3;

  for (const token of tokens) {
    if (title.includes(token)) score += 4;
    if (description.includes(token)) score += 1;
  }

  if (listing.status === 'AVAILABLE') {
    score += 2;
  }

  return score;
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

function applyPrimaryImage(images = [], { primaryImagePublicId, primaryImageIndex } = {}) {
  if (!Array.isArray(images) || images.length === 0) {
    return [];
  }

  let targetIndex = -1;
  if (primaryImagePublicId) {
    targetIndex = images.findIndex((img) => img.publicId === primaryImagePublicId);
  }
  if (
    targetIndex === -1 &&
    Number.isInteger(primaryImageIndex) &&
    primaryImageIndex >= 0 &&
    primaryImageIndex < images.length
  ) {
    targetIndex = primaryImageIndex;
  }
  if (targetIndex === -1) {
    targetIndex = images.findIndex((img) => Boolean(img.isPrimary));
  }
  if (targetIndex === -1) {
    targetIndex = 0;
  }

  return images.map((img, idx) => ({
    url: img.url,
    publicId: img.publicId || '',
    width: img.width ?? null,
    height: img.height ?? null,
    isPrimary: idx === targetIndex,
  }));
}

/**
 * Create a new product listing owned by the authenticated user.
 * Uploads any attached image files to Cloudinary and rolls them back if DB creation fails.
 */
async function createListing(sellerId, payload, files = []) {
  if (files.length > LISTING_LIMITS.MAX_IMAGES) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `A listing cannot have more than ${LISTING_LIMITS.MAX_IMAGES} images`
    );
  }

  const uploadedImages =
    files.length > 0 ? await mediaService.uploadListingImages(files) : [];

  const combinedImages =
    uploadedImages.length > 0 ? uploadedImages : payload.images || [];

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
    images: applyPrimaryImage(combinedImages, {
      primaryImageIndex: payload.primaryImageIndex,
    }),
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

  try {
    const listing = await Listing.create(listingData);
    await listing.populate('seller', PUBLIC_SELLER_FIELDS);
    return serializeListing(listing, { includeOwnerMeta: true });
  } catch (error) {
    // Prevent orphaned Cloudinary images when listing persistence fails
    await mediaService.destroyCloudinaryAssets(
      uploadedImages.map((img) => img.publicId)
    );
    throw error;
  }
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

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceRange = {};
    if (query.minPrice !== undefined) {
      priceRange.$gte = query.minPrice;
    }
    if (query.maxPrice !== undefined) {
      priceRange.$lte = query.maxPrice;
    }
    filter.price = priceRange;
  }

  if (query.search) {
    const safePattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: safePattern }, { description: safePattern }];
  }

  // Real relevance ranking when sort=relevance and a search query is provided
  if (query.sort === 'relevance' && query.search) {
    const [candidates, total] = await Promise.all([
      Listing.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(0)
        .limit(500)
        .populate('seller', PUBLIC_SELLER_FIELDS),
      Listing.countDocuments(filter),
    ]);

    const ranked = [...candidates].sort((a, b) => {
      const scoreDiff =
        scoreListingRelevance(b, query.search) - scoreListingRelevance(a, query.search);
      if (scoreDiff !== 0) return scoreDiff;
      const timeDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (timeDiff !== 0) return timeDiff;
      return String(b._id).localeCompare(String(a._id));
    });

    const paged = ranked.slice(skip, skip + limit);
    return {
      listings: paged.map((item) => serializeListing(item)),
      meta: buildPaginationMeta({ page, limit, total }),
    };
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
 * Update permitted fields and images on an owner's active/non-sold listing.
 * Preserves existing images unless explicitly removed, enforces max limit,
 * rolls back newly uploaded Cloudinary assets on DB failure, and deletes removed assets on success.
 */
async function updateListing(listingId, userId, payload, files = []) {
  if (Object.keys(payload).length === 0 && files.length === 0) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'At least one editable listing field or image must be provided'
    );
  }

  const listing = await findOwnedListing(listingId, userId);

  if (listing.status === 'SOLD') {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Sold listings cannot be edited');
  }

  applyListingTypeRules(listing, payload);

  const existingImages = Array.isArray(listing.images) ? listing.images : [];
  const removeSet = new Set(payload.removeImagePublicIds || []);
  const removedPublicIds = existingImages
    .filter((img) => img.publicId && removeSet.has(img.publicId))
    .map((img) => img.publicId);

  const baseImages =
    payload.images !== undefined
      ? payload.images
      : existingImages.filter((img) => !img.publicId || !removeSet.has(img.publicId));

  if (baseImages.length + files.length > LISTING_LIMITS.MAX_IMAGES) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `A listing cannot have more than ${LISTING_LIMITS.MAX_IMAGES} images`
    );
  }

  const uploadedImages =
    files.length > 0 ? await mediaService.uploadListingImages(files) : [];

  const mergedImages = applyPrimaryImage([...baseImages, ...uploadedImages], {
    primaryImagePublicId: payload.primaryImagePublicId,
    primaryImageIndex: payload.primaryImageIndex,
  });

  for (const field of EDITABLE_LISTING_FIELDS) {
    if (field === 'price' || field === 'exchangePreference' || field === 'images') {
      continue;
    }
    if (payload[field] !== undefined) {
      listing[field] = payload[field];
    }
  }

  listing.images = mergedImages;

  try {
    await listing.save();
  } catch (error) {
    // Roll back only newly uploaded images; preserve existing ones since DB save failed
    await mediaService.destroyCloudinaryAssets(
      uploadedImages.map((img) => img.publicId)
    );
    throw error;
  }

  // Clean up explicitly removed images only after DB persistence succeeds
  if (removedPublicIds.length > 0) {
    await mediaService.destroyCloudinaryAssets(removedPublicIds);
  }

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

  if (
    status === 'SOLD' &&
    (mongoose.connection.readyState === 1 || Enquiry.updateMany.isTestStub)
  ) {
    await Enquiry.updateMany(
      { listing: listing._id, status: 'PENDING' },
      {
        $set: {
          status: 'REJECTED',
          sellerResponse: 'Listing was marked as sold',
          respondedAt: new Date(),
        },
      }
    );
  }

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

function scoreSimilarListing(candidate, target) {
  let score = 0;

  if (candidate.category === target.category) score += 10;
  if (candidate.listingType === target.listingType) score += 4;
  if (candidate.condition === target.condition) score += 2;
  if (candidate.status === 'AVAILABLE') score += 1;

  const targetTokens = new Set(
    String(target.title || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 3)
  );
  const candidateTokens = String(candidate.title || '')
    .toLowerCase()
    .split(/\s+/);

  for (const token of candidateTokens) {
    if (targetTokens.has(token)) {
      score += 3;
    }
  }

  if (
    target.listingType === 'SALE' &&
    candidate.listingType === 'SALE' &&
    typeof target.price === 'number' &&
    target.price > 0 &&
    typeof candidate.price === 'number'
  ) {
    const diffRatio = Math.abs(candidate.price - target.price) / target.price;
    if (diffRatio <= 0.4) score += 3;
  }

  return score;
}

/**
 * Retrieve similar active, available/reserved listings for a given listing ID.
 */
async function getSimilarListings(listingId, rawLimit = 6) {
  const target = await Listing.findOne({ _id: listingId, deletedAt: null });

  if (!target || !target.isActive) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Listing not found');
  }

  const parsedLimit = Number.parseInt(rawLimit, 10);
  const limit = Number.isInteger(parsedLimit)
    ? Math.min(Math.max(parsedLimit, 1), 12)
    : 6;

  const candidates = await Listing.find({
    _id: { $ne: target._id },
    deletedAt: null,
    isActive: true,
    status: { $in: ['AVAILABLE', 'RESERVED'] },
  })
    .sort({ createdAt: -1, _id: -1 })
    .skip(0)
    .limit(60)
    .populate('seller', PUBLIC_SELLER_FIELDS);

  const ranked = [...candidates]
    .sort((a, b) => {
      const scoreDiff = scoreSimilarListing(b, target) - scoreSimilarListing(a, target);
      if (scoreDiff !== 0) return scoreDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .slice(0, limit);

  return ranked.map((item) => serializeListing(item));
}

module.exports = {
  createListing,
  discoverListings,
  getMyListings,
  getListingById,
  getSimilarListings,
  updateListing,
  updateListingStatus,
  updateListingVisibility,
  softDeleteListing,
};
