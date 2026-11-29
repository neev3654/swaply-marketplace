const favoriteService = require('../services/favorite.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * GET /api/v1/favorites
 */
const getFavorites = asyncHandler(async (req, res) => {
  const { favorites, meta } = await favoriteService.getUserFavorites(
    req.user._id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Saved listings retrieved successfully',
    data: { favorites },
    meta,
  });
});

/**
 * POST /api/v1/favorites/:listingId
 */
const saveFavorite = asyncHandler(async (req, res) => {
  const { favorite, created } = await favoriteService.saveFavorite(
    req.user._id,
    req.validated.params.listingId
  );

  return sendSuccess(res, {
    statusCode: created ? HTTP_STATUS.CREATED : HTTP_STATUS.OK,
    message: created ? 'Listing saved to favorites' : 'Listing is already in favorites',
    data: { favorite },
  });
});

/**
 * DELETE /api/v1/favorites/:listingId
 */
const removeFavorite = asyncHandler(async (req, res) => {
  const result = await favoriteService.removeFavorite(
    req.user._id,
    req.validated.params.listingId
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Listing removed from favorites',
    data: result,
  });
});

module.exports = {
  getFavorites,
  saveFavorite,
  removeFavorite,
};
