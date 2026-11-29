const userService = require('../services/user.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * GET /api/v1/users/:id
 */
const getSellerProfile = asyncHandler(async (req, res) => {
  const result = await userService.getPublicSellerProfile(req.validated.params.id);

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Seller profile retrieved successfully',
    data: result,
  });
});

/**
 * GET /api/v1/users/:id/listings
 */
const getSellerListings = asyncHandler(async (req, res) => {
  const { listings, meta } = await userService.getPublicSellerListings(
    req.validated.params.id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Seller listings retrieved successfully',
    data: { listings },
    meta,
  });
});

module.exports = {
  getSellerProfile,
  getSellerListings,
};
