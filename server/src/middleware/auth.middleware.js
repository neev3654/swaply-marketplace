const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/jwt');
const { isValidObjectId } = require('../utils/objectId');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * Protect private routes by validating Bearer JWTs and verifying active session state.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required');
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid authorization header format');
  }

  const token = parts[1];
  const decoded = verifyAccessToken(token);

  if (!decoded || !isValidObjectId(decoded.sub)) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid authentication token');
  }

  const user = await User.findById(decoded.sub).select('+tokenVersion +passwordChangedAt');
  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Account associated with this token no longer exists');
  }

  if (!user.isActive) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'This account has been deactivated');
  }

  if (typeof decoded.tokenVersion !== 'number' || decoded.tokenVersion !== user.tokenVersion) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Session is no longer valid. Please log in again');
  }

  if (user.changedPasswordAfter(decoded.iat)) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Password was recently changed. Please log in again'
    );
  }

  req.user = user;
  req.auth = {
    userId: String(user._id),
    tokenVersion: user.tokenVersion,
  };

  next();
});

/**
 * Optionally populate req.user when a valid Bearer JWT is supplied.
 * Never rejects unauthenticated or stale-token requests on public endpoints.
 */
const optionalAuthenticate = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string') {
      return next();
    }

    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
      return next();
    }

    const decoded = verifyAccessToken(parts[1]);
    if (!decoded || !isValidObjectId(decoded.sub)) {
      return next();
    }

    const user = await User.findById(decoded.sub).select('+tokenVersion +passwordChangedAt');
    if (
      !user ||
      !user.isActive ||
      typeof decoded.tokenVersion !== 'number' ||
      decoded.tokenVersion !== user.tokenVersion ||
      user.changedPasswordAfter(decoded.iat)
    ) {
      return next();
    }

    req.user = user;
    req.auth = {
      userId: String(user._id),
      tokenVersion: user.tokenVersion,
    };
  } catch {
    // Treat invalid/expired optional tokens as anonymous viewers
  }

  return next();
};

module.exports = {
  authenticate,
  optionalAuthenticate,
};
