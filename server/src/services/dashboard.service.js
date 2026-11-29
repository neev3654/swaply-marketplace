const Listing = require('../models/Listing');
const Enquiry = require('../models/Enquiry');
const Favorite = require('../models/Favorite');

/**
 * Compute marketplace activity statistics for the authenticated user using
 * database count queries (excludes soft-deleted listings).
 */
async function getUserDashboardStats(userId) {
  const [
    totalListings,
    activeAvailableListings,
    reservedListings,
    soldListings,
    inactiveListings,
    totalReceivedEnquiries,
    pendingReceivedEnquiries,
    pendingOffers,
    sentEnquiries,
    savedListingsCount,
  ] = await Promise.all([
    Listing.countDocuments({ seller: userId, deletedAt: null }),
    Listing.countDocuments({
      seller: userId,
      deletedAt: null,
      isActive: true,
      status: 'AVAILABLE',
    }),
    Listing.countDocuments({
      seller: userId,
      deletedAt: null,
      isActive: true,
      status: 'RESERVED',
    }),
    Listing.countDocuments({
      seller: userId,
      deletedAt: null,
      status: 'SOLD',
    }),
    Listing.countDocuments({
      seller: userId,
      deletedAt: null,
      isActive: false,
      status: { $ne: 'SOLD' },
    }),
    Enquiry.countDocuments({ seller: userId }),
    Enquiry.countDocuments({ seller: userId, status: 'PENDING' }),
    Enquiry.countDocuments({
      seller: userId,
      status: 'PENDING',
      enquiryType: 'OFFER',
    }),
    Enquiry.countDocuments({ buyer: userId }),
    Favorite.countDocuments({ user: userId }),
  ]);

  return {
    totalListings,
    activeAvailableListings,
    reservedListings,
    soldListings,
    inactiveListings,
    totalReceivedEnquiries,
    pendingReceivedEnquiries,
    pendingOffers,
    sentEnquiries,
    savedListingsCount,
  };
}

module.exports = {
  getUserDashboardStats,
};
