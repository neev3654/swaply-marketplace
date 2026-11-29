const { serializePublicUser } = require('./userSerializer');

/**
 * Serialize an Enquiry document with sanitized buyer/seller profiles and historical snapshot.
 */
function serializeEnquiry(enquiry) {
  if (!enquiry) return null;

  const buyerPopulated =
    enquiry.buyer &&
    typeof enquiry.buyer === 'object' &&
    typeof enquiry.buyer.name === 'string';

  const sellerPopulated =
    enquiry.seller &&
    typeof enquiry.seller === 'object' &&
    typeof enquiry.seller.name === 'string';

  const listingPopulated =
    enquiry.listing &&
    typeof enquiry.listing === 'object' &&
    typeof enquiry.listing.title === 'string';

  const listingAvailable =
    listingPopulated &&
    enquiry.listing.deletedAt === null &&
    Boolean(enquiry.listing.isActive);

  return {
    _id: String(enquiry._id),
    listingId: listingPopulated
      ? String(enquiry.listing._id)
      : String(enquiry.listing),
    listing: listingAvailable
      ? {
          _id: String(enquiry.listing._id),
          title: enquiry.listing.title,
          listingType: enquiry.listing.listingType,
          price: enquiry.listing.listingType === 'EXCHANGE' ? null : (enquiry.listing.price ?? 0),
          status: enquiry.listing.status,
          isActive: Boolean(enquiry.listing.isActive),
          category: enquiry.listing.category,
        }
      : null,
    listingSnapshot: {
      title: enquiry.listingSnapshot?.title || 'Listing',
      listingType: enquiry.listingSnapshot?.listingType || 'SALE',
      price: enquiry.listingSnapshot?.price ?? null,
      category: enquiry.listingSnapshot?.category || 'Other',
      thumbnailUrl: enquiry.listingSnapshot?.thumbnailUrl || '',
    },
    buyer: buyerPopulated ? serializePublicUser(enquiry.buyer) : String(enquiry.buyer),
    seller: sellerPopulated ? serializePublicUser(enquiry.seller) : String(enquiry.seller),
    enquiryType: enquiry.enquiryType,
    message: enquiry.message,
    offerPrice: enquiry.enquiryType === 'OFFER' ? enquiry.offerPrice : null,
    exchangeProposal:
      enquiry.enquiryType === 'EXCHANGE_PROPOSAL'
        ? enquiry.exchangeProposal || ''
        : '',
    status: enquiry.status,
    sellerResponse: enquiry.sellerResponse || '',
    respondedAt: enquiry.respondedAt || null,
    cancelledAt: enquiry.cancelledAt || null,
    createdAt: enquiry.createdAt,
    updatedAt: enquiry.updatedAt,
  };
}

module.exports = {
  serializeEnquiry,
};
