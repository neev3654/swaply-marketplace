const Favorite = require('../models/Favorite');
const Listing = require('../models/Listing');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { serializeListing } = require('../utils/listingSerializer');

const PUBLIC_SELLER_FIELDS =
  'name college profilePicture bio contactPreferences email phone createdAt';

function buildSnapshotFromListing(listing) {
  const images = Array.isArray(listing.images) ? listing.images : [];
  const cover = images.find((img) => img.isPrimary) || images[0];
  return {
    title: listing.title,
    category: listing.category,
    listingType: listing.listingType,
    price: listing.listingType === 'EXCHANGE' ? null : (listing.price ?? 0),
    thumbnailUrl: cover?.url || '',
  };
}

/**
 * Serialize a Favorite document while enforcing privacy for deleted or deactivated listings.
 */
function serializeFavorite(favorite) {
  const rawListing = favorite.listing;
  const isPopulated =
    rawListing &&
    typeof rawListing === 'object' &&
    typeof rawListing.title === 'string';

  const listingId = isPopulated ? String(rawListing._id) : String(rawListing);
  const snapshot = favorite.snapshot || {};

  // Deleted or missing listing: do not expose private listing or seller details
  if (!isPopulated || rawListing.deletedAt !== null) {
    return {
      _id: String(favorite._id),
      listingId,
      isAvailable: false,
      availabilityState: 'DELETED',
      unavailableReason: 'This listing was removed by the seller.',
      listing: null,
      snapshot: {
        title: snapshot.title || 'Removed Listing',
        category: snapshot.category || 'Other',
        listingType: snapshot.listingType || 'SALE',
        price: null,
        thumbnailUrl: '',
      },
      savedAt: favorite.createdAt,
    };
  }

  // Deactivated listing: respect owner privacy and hide listing payload
  if (!rawListing.isActive) {
    return {
      _id: String(favorite._id),
      listingId,
      isAvailable: false,
      availabilityState: 'INACTIVE',
      unavailableReason: 'This listing is currently unavailable.',
      listing: null,
      snapshot: {
        title: snapshot.title || 'Unavailable Listing',
        category: snapshot.category || 'Other',
        listingType: snapshot.listingType || 'SALE',
        price: null,
        thumbnailUrl: '',
      },
      savedAt: favorite.createdAt,
    };
  }

  const serializedListing = serializeListing(rawListing);
  const isSold = rawListing.status === 'SOLD';

  return {
    _id: String(favorite._id),
    listingId,
    isAvailable: !isSold,
    availabilityState: rawListing.status, // AVAILABLE | RESERVED | SOLD
    unavailableReason: isSold ? 'This item has been sold.' : null,
    listing: serializedListing,
    snapshot: buildSnapshotFromListing(rawListing),
    savedAt: favorite.createdAt,
  };
}

/**
 * Retrieve paginated saved listings for the authenticated user.
 */
async function getUserFavorites(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query);

  const filter = { user: userId };

  const [favorites, total] = await Promise.all([
    Favorite.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'listing',
        populate: {
          path: 'seller',
          select: PUBLIC_SELLER_FIELDS,
        },
      }),
    Favorite.countDocuments(filter),
  ]);

  return {
    favorites: favorites.map(serializeFavorite),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

/**
 * Idempotently save a listing to the authenticated user's favorites.
 */
async function saveFavorite(userId, listingId) {
  const listing = await Listing.findOne({ _id: listingId, deletedAt: null }).populate(
    'seller',
    PUBLIC_SELLER_FIELDS
  );

  if (!listing || !listing.isActive) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Listing not found');
  }

  if (listing.status === 'SOLD') {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Sold listings cannot be saved');
  }

  const existing = await Favorite.findOne({ user: userId, listing: listing._id });
  if (existing) {
    const existingObj = existing.toObject ? existing.toObject() : { ...existing };
    return {
      favorite: serializeFavorite({ ...existingObj, listing }),
      created: false,
    };
  }

  try {
    const favorite = await Favorite.create({
      user: userId,
      listing: listing._id,
      snapshot: buildSnapshotFromListing(listing),
    });
    const favObj = favorite.toObject ? favorite.toObject() : { ...favorite };

    return {
      favorite: serializeFavorite({ ...favObj, listing }),
      created: true,
    };
  } catch (error) {
    // Handle concurrent duplicate save gracefully
    if (error && error.code === 11000) {
      const concurrent = await Favorite.findOne({ user: userId, listing: listing._id });
      if (concurrent) {
        const concurrentObj = concurrent.toObject
          ? concurrent.toObject()
          : { ...concurrent };
        return {
          favorite: serializeFavorite({ ...concurrentObj, listing }),
          created: false,
        };
      }
    }
    throw error;
  }
}

/**
 * Idempotently remove a listing from the authenticated user's favorites.
 * Allows removing unavailable (sold, inactive, or deleted) saved items.
 */
async function removeFavorite(userId, listingId) {
  const deleted = await Favorite.findOneAndDelete({
    user: userId,
    listing: listingId,
  });

  return {
    listingId: String(listingId),
    removed: Boolean(deleted),
  };
}

module.exports = {
  getUserFavorites,
  saveFavorite,
  removeFavorite,
};
