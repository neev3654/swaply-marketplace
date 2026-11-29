const listingService = require('../services/listing.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * POST /api/v1/listings
 */
const createListing = asyncHandler(async (req, res) => {
  const listing = await listingService.createListing(
    req.user._id,
    req.validated.body,
    req.files || []
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Listing created successfully',
    data: { listing },
  });
});

/**
 * GET /api/v1/listings
 */
const getListings = asyncHandler(async (req, res) => {
  const { listings, meta } = await listingService.discoverListings(req.validated.query);

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Listings retrieved successfully',
    data: { listings },
    meta,
  });
});

/**
 * GET /api/v1/listings/mine
 */
const getMyListings = asyncHandler(async (req, res) => {
  const { listings, meta } = await listingService.getMyListings(
    req.user._id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Your listings retrieved successfully',
    data: { listings },
    meta,
  });
});

/**
 * GET /api/v1/listings/:id
 */
const getListingById = asyncHandler(async (req, res) => {
  const viewerId = req.user ? req.user._id : null;
  const listing = await listingService.getListingById(req.validated.params.id, viewerId);

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Listing retrieved successfully',
    data: { listing },
  });
});

/**
 * GET /api/v1/listings/:id/similar
 */
const getSimilarListings = asyncHandler(async (req, res) => {
  const listings = await listingService.getSimilarListings(
    req.validated.params.id,
    req.query?.limit
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Similar listings retrieved successfully',
    data: { listings },
  });
});

/**
 * PATCH /api/v1/listings/:id
 */
const updateListing = asyncHandler(async (req, res) => {
  const listing = await listingService.updateListing(
    req.validated.params.id,
    req.user._id,
    req.validated.body,
    req.files || []
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Listing updated successfully',
    data: { listing },
  });
});

/**
 * DELETE /api/v1/listings/:id
 */
const deleteListing = asyncHandler(async (req, res) => {
  const result = await listingService.softDeleteListing(
    req.validated.params.id,
    req.user._id
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Listing deleted successfully',
    data: result,
  });
});

/**
 * PATCH /api/v1/listings/:id/status
 */
const updateListingStatus = asyncHandler(async (req, res) => {
  const listing = await listingService.updateListingStatus(
    req.validated.params.id,
    req.user._id,
    req.validated.body
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Listing status updated successfully',
    data: { listing },
  });
});

/**
 * PATCH /api/v1/listings/:id/visibility
 */
const updateListingVisibility = asyncHandler(async (req, res) => {
  const listing = await listingService.updateListingVisibility(
    req.validated.params.id,
    req.user._id,
    req.validated.body
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Listing visibility updated successfully',
    data: { listing },
  });
});

module.exports = {
  createListing,
  getListings,
  getMyListings,
  getListingById,
  getSimilarListings,
  updateListing,
  deleteListing,
  updateListingStatus,
  updateListingVisibility,
};
