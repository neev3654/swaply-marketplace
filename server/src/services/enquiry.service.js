const Enquiry = require('../models/Enquiry');
const Listing = require('../models/Listing');
const notificationService = require('./notification.service');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { TRANSACTIONAL_ENQUIRY_TYPES } = require('../constants/marketplace');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { serializeEnquiry } = require('../utils/enquirySerializer');

const PUBLIC_USER_FIELDS =
  'name college profilePicture bio contactPreferences email phone createdAt';
const LISTING_SUMMARY_FIELDS =
  'title listingType price status isActive deletedAt category';

function buildListingSnapshot(listing) {
  const images = Array.isArray(listing.images) ? listing.images : [];
  const cover = images.find((img) => img.isPrimary) || images[0];
  return {
    title: listing.title,
    listingType: listing.listingType,
    price: listing.listingType === 'EXCHANGE' ? null : (listing.price ?? 0),
    category: listing.category,
    thumbnailUrl: cover?.url || '',
  };
}

function validateEnquiryTypeForListing(enquiryType, listing) {
  if (enquiryType === 'OFFER' && listing.listingType !== 'SALE') {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Monetary offers can only be submitted on For Sale listings'
    );
  }
  if (enquiryType === 'FREE_REQUEST' && listing.listingType !== 'FREE') {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Free-item requests can only be submitted on Free listings'
    );
  }
  if (enquiryType === 'EXCHANGE_PROPOSAL' && listing.listingType !== 'EXCHANGE') {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Exchange proposals can only be submitted on Exchange listings'
    );
  }
}

async function populateEnquiryDoc(enquiry) {
  if (!enquiry) return null;
  await enquiry.populate([
    { path: 'buyer', select: PUBLIC_USER_FIELDS },
    { path: 'seller', select: PUBLIC_USER_FIELDS },
    { path: 'listing', select: LISTING_SUMMARY_FIELDS },
  ]);
  return enquiry;
}

/**
 * Create a structured enquiry or offer on an available listing.
 */
async function createEnquiry(buyerId, payload) {
  const listing = await Listing.findOne({ _id: payload.listingId, deletedAt: null });

  if (!listing || !listing.isActive) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Listing not found');
  }

  if (String(listing.seller) === String(buyerId)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'You cannot submit an enquiry on your own listing'
    );
  }

  if (listing.status === 'SOLD') {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Enquiries cannot be submitted on sold listings'
    );
  }

  if (listing.status === 'RESERVED') {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'This listing is currently reserved for another buyer'
    );
  }

  validateEnquiryTypeForListing(payload.enquiryType, listing);

  const existingPending = await Enquiry.findOne({
    buyer: buyerId,
    listing: listing._id,
    enquiryType: payload.enquiryType,
    status: 'PENDING',
  });

  if (existingPending) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `You already have a pending ${payload.enquiryType} enquiry on this listing`
    );
  }

  let enquiry;
  try {
    enquiry = await Enquiry.create({
      listing: listing._id,
      buyer: buyerId,
      seller: listing.seller,
      enquiryType: payload.enquiryType,
      message: payload.message,
      offerPrice: payload.enquiryType === 'OFFER' ? payload.offerPrice : null,
      exchangeProposal:
        payload.enquiryType === 'EXCHANGE_PROPOSAL' ? payload.exchangeProposal : '',
      status: 'PENDING',
      listingSnapshot: buildListingSnapshot(listing),
    });
  } catch (error) {
    if (error && error.code === 11000) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        `You already have a pending ${payload.enquiryType} enquiry on this listing`
      );
    }
    throw error;
  }

  await populateEnquiryDoc(enquiry);

  await notificationService.recordNotification({
    recipient: listing.seller,
    actor: buyerId,
    type: 'ENQUIRY_RECEIVED',
    title: 'New Enquiry Received',
    message: `New ${payload.enquiryType.toLowerCase().replace('_', ' ')} on "${listing.title}"`,
    relatedListing: listing._id,
    relatedEnquiry: enquiry._id,
    eventKey: `enquiry:${enquiry._id}:received`,
  });

  return serializeEnquiry(enquiry);
}

/**
 * Retrieve paginated enquiries sent by the authenticated buyer.
 */
async function getSentEnquiries(buyerId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { buyer: buyerId };

  if (query.status) filter.status = query.status;
  if (query.enquiryType) filter.enquiryType = query.enquiryType;

  const [enquiries, total] = await Promise.all([
    Enquiry.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate([
        { path: 'buyer', select: PUBLIC_USER_FIELDS },
        { path: 'seller', select: PUBLIC_USER_FIELDS },
        { path: 'listing', select: LISTING_SUMMARY_FIELDS },
      ]),
    Enquiry.countDocuments(filter),
  ]);

  return {
    enquiries: enquiries.map(serializeEnquiry),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

/**
 * Retrieve paginated enquiries received by the authenticated seller.
 */
async function getReceivedEnquiries(sellerId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { seller: sellerId };

  if (query.status) filter.status = query.status;
  if (query.enquiryType) filter.enquiryType = query.enquiryType;

  const [enquiries, total] = await Promise.all([
    Enquiry.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate([
        { path: 'buyer', select: PUBLIC_USER_FIELDS },
        { path: 'seller', select: PUBLIC_USER_FIELDS },
        { path: 'listing', select: LISTING_SUMMARY_FIELDS },
      ]),
    Enquiry.countDocuments(filter),
  ]);

  return {
    enquiries: enquiries.map(serializeEnquiry),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

/**
 * Retrieve a single enquiry if the authenticated user is either the buyer or seller.
 */
async function getEnquiryById(enquiryId, userId) {
  const enquiry = await Enquiry.findById(enquiryId).populate([
    { path: 'buyer', select: PUBLIC_USER_FIELDS },
    { path: 'seller', select: PUBLIC_USER_FIELDS },
    { path: 'listing', select: LISTING_SUMMARY_FIELDS },
  ]);

  if (!enquiry) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Enquiry not found');
  }

  const buyerId = enquiry.buyer?._id ? enquiry.buyer._id : enquiry.buyer;
  const sellerId = enquiry.seller?._id ? enquiry.seller._id : enquiry.seller;

  if (String(buyerId) !== String(userId) && String(sellerId) !== String(userId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to view this enquiry'
    );
  }

  return serializeEnquiry(enquiry);
}

/**
 * Seller responds (ACCEPT or REJECT) to a PENDING enquiry.
 * Accepting a transactional enquiry atomically reserves the listing.
 */
async function respondToEnquiry(enquiryId, sellerId, { action, sellerResponse = '' }) {
  const existing = await Enquiry.findById(enquiryId);
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Enquiry not found');
  }

  if (String(existing.seller) !== String(sellerId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Only the listing owner can respond to this enquiry'
    );
  }

  if (existing.status !== 'PENDING') {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Cannot respond to an enquiry with status ${existing.status}`
    );
  }

  const now = new Date();

  if (action === 'REJECT') {
    const rejected = await Enquiry.findOneAndUpdate(
      { _id: enquiryId, seller: sellerId, status: 'PENDING' },
      {
        $set: {
          status: 'REJECTED',
          sellerResponse,
          respondedAt: now,
        },
      },
      { new: true }
    );

    if (!rejected) {
      throw new ApiError(HTTP_STATUS.CONFLICT, 'Enquiry has already been processed');
    }

    await populateEnquiryDoc(rejected);
    await notificationService.recordNotification({
      recipient: existing.buyer,
      actor: sellerId,
      type: 'ENQUIRY_REJECTED',
      title: 'Enquiry Declined',
      message: `Your enquiry on "${existing.listingSnapshot.title}" was declined`,
      relatedListing: existing.listing,
      relatedEnquiry: rejected._id,
      eventKey: `enquiry:${rejected._id}:rejected`,
    });

    return serializeEnquiry(rejected);
  }

  // ACCEPT path
  const isTransactional = TRANSACTIONAL_ENQUIRY_TYPES.includes(existing.enquiryType);

  if (!isTransactional) {
    // GENERAL enquiries: verify listing exists/is active/not sold, never reserve
    const listing = await Listing.findOne({
      _id: existing.listing,
      deletedAt: null,
      isActive: true,
    });
    if (!listing) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Associated listing is no longer available');
    }
    if (listing.status === 'SOLD') {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Cannot accept enquiries on a sold listing');
    }

    const acceptedGeneral = await Enquiry.findOneAndUpdate(
      { _id: enquiryId, seller: sellerId, status: 'PENDING' },
      {
        $set: {
          status: 'ACCEPTED',
          sellerResponse,
          respondedAt: now,
        },
      },
      { new: true }
    );

    if (!acceptedGeneral) {
      throw new ApiError(HTTP_STATUS.CONFLICT, 'Enquiry has already been processed');
    }

    await populateEnquiryDoc(acceptedGeneral);
    await notificationService.recordNotification({
      recipient: existing.buyer,
      actor: sellerId,
      type: 'ENQUIRY_ACCEPTED',
      title: 'Enquiry Answered',
      message: `The seller replied to your question on "${existing.listingSnapshot.title}"`,
      relatedListing: existing.listing,
      relatedEnquiry: acceptedGeneral._id,
      eventKey: `enquiry:${acceptedGeneral._id}:accepted`,
    });

    return serializeEnquiry(acceptedGeneral);
  }

  // Transactional ACCEPT (OFFER / FREE_REQUEST / EXCHANGE_PROPOSAL):
  // Atomically reserve the listing ONLY if it is currently AVAILABLE, active, and non-deleted.
  const reservedListing = await Listing.findOneAndUpdate(
    {
      _id: existing.listing,
      seller: sellerId,
      deletedAt: null,
      isActive: true,
      status: 'AVAILABLE',
    },
    {
      $set: {
        status: 'RESERVED',
        reservedFor: existing.buyer,
      },
      $push: {
        statusHistory: {
          status: 'RESERVED',
          changedBy: sellerId,
          changedAt: now,
          note: `Reserved via accepted ${existing.enquiryType}`,
        },
      },
    },
    { new: true }
  );

  if (!reservedListing) {
    const currentListing = await Listing.findOne({ _id: existing.listing, deletedAt: null });
    if (!currentListing || !currentListing.isActive) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Associated listing is no longer available');
    }
    if (currentListing.status === 'SOLD') {
      throw new ApiError(HTTP_STATUS.CONFLICT, 'This listing has already been sold');
    }
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      'This listing is already reserved for another buyer'
    );
  }

  const acceptedTransactional = await Enquiry.findOneAndUpdate(
    { _id: enquiryId, seller: sellerId, status: 'PENDING' },
    {
      $set: {
        status: 'ACCEPTED',
        sellerResponse,
        respondedAt: now,
      },
    },
    { new: true }
  );

  if (!acceptedTransactional) {
    // Roll back reservation if the enquiry was concurrently cancelled/processed
    await Listing.findOneAndUpdate(
      {
        _id: existing.listing,
        status: 'RESERVED',
        reservedFor: existing.buyer,
        deletedAt: null,
      },
      {
        $set: { status: 'AVAILABLE', reservedFor: null },
        $push: {
          statusHistory: {
            status: 'AVAILABLE',
            changedBy: sellerId,
            changedAt: new Date(),
            note: 'Rollback: enquiry was no longer pending',
          },
        },
      }
    );
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Enquiry was already cancelled or processed');
  }

  await populateEnquiryDoc(acceptedTransactional);

  const buyerRecipientId = existing.buyer?._id ? existing.buyer._id : existing.buyer;
  const targetListingId = existing.listing?._id ? existing.listing._id : existing.listing;

  await Promise.all([
    notificationService.recordNotification({
      recipient: buyerRecipientId,
      actor: sellerId,
      type: 'ENQUIRY_ACCEPTED',
      title: 'Offer Accepted',
      message: `Your ${existing.enquiryType.toLowerCase().replace('_', ' ')} on "${existing.listingSnapshot.title}" was accepted`,
      relatedListing: targetListingId,
      relatedEnquiry: acceptedTransactional._id,
      eventKey: `enquiry:${acceptedTransactional._id}:accepted`,
    }),
    notificationService.recordNotification({
      recipient: buyerRecipientId,
      actor: sellerId,
      type: 'LISTING_RESERVED',
      title: 'Item Reserved for You',
      message: `"${existing.listingSnapshot.title}" is now reserved for you`,
      relatedListing: targetListingId,
      relatedEnquiry: acceptedTransactional._id,
      eventKey: `enquiry:${acceptedTransactional._id}:reserved`,
    }),
  ]);

  return serializeEnquiry(acceptedTransactional);
}

/**
 * Buyer cancels their PENDING enquiry or an ACCEPTED transactional enquiry (releasing reservation).
 */
async function cancelEnquiry(enquiryId, buyerId) {
  const existing = await Enquiry.findById(enquiryId);
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Enquiry not found');
  }

  if (String(existing.buyer) !== String(buyerId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Only the buyer who submitted this enquiry can cancel it'
    );
  }

  if (existing.status === 'REJECTED' || existing.status === 'CANCELLED') {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Cannot cancel an enquiry with status ${existing.status}`
    );
  }

  const isTransactional = TRANSACTIONAL_ENQUIRY_TYPES.includes(existing.enquiryType);
  const wasAccepted = existing.status === 'ACCEPTED';

  if (wasAccepted && !isTransactional) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Accepted general enquiries cannot be cancelled'
    );
  }

  const now = new Date();

  if (wasAccepted && isTransactional) {
    const listing = await Listing.findOne({ _id: existing.listing, deletedAt: null });
    if (listing && listing.status === 'SOLD') {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Cannot cancel an accepted enquiry after the listing has been marked sold'
      );
    }
  }

  const cancelled = await Enquiry.findOneAndUpdate(
    { _id: enquiryId, buyer: buyerId, status: existing.status },
    {
      $set: {
        status: 'CANCELLED',
        cancelledAt: now,
      },
    },
    { new: true }
  );

  if (!cancelled) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Enquiry status changed concurrently');
  }

  if (wasAccepted && isTransactional) {
    await Listing.findOneAndUpdate(
      {
        _id: existing.listing,
        status: 'RESERVED',
        reservedFor: buyerId,
        deletedAt: null,
      },
      {
        $set: { status: 'AVAILABLE', reservedFor: null },
        $push: {
          statusHistory: {
            status: 'AVAILABLE',
            changedBy: buyerId,
            changedAt: now,
            note: 'Reservation released after buyer cancelled accepted enquiry',
          },
        },
      }
    );
  }

  await populateEnquiryDoc(cancelled);

  const sellerRecipientId = existing.seller?._id ? existing.seller._id : existing.seller;
  const targetListingId = existing.listing?._id ? existing.listing._id : existing.listing;

  await notificationService.recordNotification({
    recipient: sellerRecipientId,
    actor: buyerId,
    type: 'ENQUIRY_CANCELLED',
    title: 'Enquiry Cancelled',
    message: `Buyer cancelled their ${existing.enquiryType.toLowerCase().replace('_', ' ')} on "${existing.listingSnapshot.title}"`,
    relatedListing: targetListingId,
    relatedEnquiry: cancelled._id,
    eventKey: `enquiry:${cancelled._id}:cancelled`,
  });

  return serializeEnquiry(cancelled);
}

module.exports = {
  createEnquiry,
  getSentEnquiries,
  getReceivedEnquiries,
  getEnquiryById,
  respondToEnquiry,
  cancelEnquiry,
};
