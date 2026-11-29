const { serializePublicUser } = require('./userSerializer');

/**
 * Serialize a Listing document into a clean API response object.
 * Sanitizes seller information via serializePublicUser when populated.
 */
function serializeListing(listing, { includeOwnerMeta = false } = {}) {
  if (!listing) return null;

  const isPopulatedSeller =
    listing.seller &&
    typeof listing.seller === 'object' &&
    typeof listing.seller.name === 'string';

  const serialized = {
    _id: String(listing._id),
    seller: isPopulatedSeller
      ? serializePublicUser(listing.seller)
      : String(listing.seller),
    title: listing.title,
    description: listing.description,
    category: listing.category,
    condition: listing.condition,
    listingType: listing.listingType,
    price: listing.listingType === 'EXCHANGE' ? null : (listing.price ?? 0),
    exchangePreference: listing.exchangePreference || '',
    images: Array.isArray(listing.images) ? listing.images : [],
    status: listing.status,
    isActive: Boolean(listing.isActive),
    reservedFor: listing.reservedFor ? String(listing.reservedFor) : null,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
  };

  if (includeOwnerMeta) {
    serialized.statusHistory = Array.isArray(listing.statusHistory)
      ? listing.statusHistory.map((entry) => ({
          status: entry.status,
          changedBy: String(entry.changedBy),
          changedAt: entry.changedAt,
          note: entry.note || '',
        }))
      : [];
  }

  return serialized;
}

module.exports = {
  serializeListing,
};
