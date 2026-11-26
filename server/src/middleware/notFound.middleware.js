const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * Forward unmatched routes as a standardized 404 ApiError.
 */
function notFoundHandler(req, _res, next) {
  next(new ApiError(HTTP_STATUS.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFoundHandler;
