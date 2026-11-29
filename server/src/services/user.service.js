const User = require('../models/User');
const Listing = require('../models/Listing');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { serializePublicUser } = require('../utils/userSerializer');
const { serializeListing } = require('../utils/listingSerializer');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const PUBLIC_SELLER_FIELDS =
  'name college profilePicture bio contactPreferences email phone createdAt';

/**
 * Retrieve a public seller profile along with aggregate public listing counts.
 * Never exposes private emails/phones without contactPreferences permission.
 */
async function getPublicSellerProfile(userId) {
  const user = await User.findById(userId);

  if (!user || !user.isActive) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Seller profile not found');
  }

  const [activeListingsCount, soldListingsCount] = await Promise.all([
    Listing.countDocuments({
      seller: user._id,
      deletedAt: null,
      isActive: true,
      status: { $in: ['AVAILABLE', 'RESERVED'] },
    }),
    Listing.countDocuments({
      seller: user._id,
      deletedAt: null,
      status: 'SOLD',
    }),
  ]);

  return {
    seller: serializePublicUser(user),
    stats: {
      activeListings: activeListingsCount,
      soldListings: soldListingsCount,
    },
  };
}

/**
 * Retrieve paginated active, non-deleted, non-sold listings for a public seller profile.
 */
async function getPublicSellerListings(userId, query = {}) {
  const user = await User.findById(userId);

  if (!user || !user.isActive) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Seller profile not found');
  }

  const { page, limit, skip } = parsePagination(query);

  const filter = {
    seller: user._id,
    deletedAt: null,
    isActive: true,
    status: { $in: ['AVAILABLE', 'RESERVED'] },
  };

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .sort({ createdAt: -1, _id: -1 })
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

module.exports = {
  getPublicSellerProfile,
  getPublicSellerListings,
};
