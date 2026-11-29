const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * Create a rate limiter middleware returning standardized ApiError JSON responses.
 */
function createRateLimiter({
  windowMs,
  max,
  message = 'Too many requests. Please try again later.',
  skipSuccessfulRequests = false,
  skip = () => process.env.NODE_ENV === 'test' && process.env.ENABLE_RATE_LIMIT_IN_TEST !== 'true',
}) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests,
    skip,
    handler: (_req, _res, next) => {
      next(new ApiError(HTTP_STATUS.TOO_MANY_REQUESTS, message));
    },
  });
}

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  skipSuccessfulRequests: true,
  message: 'Too many failed login attempts. Please try again in 15 minutes.',
});

const registerRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  skipSuccessfulRequests: false,
  message: 'Too many registration attempts from this IP. Please try again later.',
});

const passwordChangeRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  skipSuccessfulRequests: true,
  message: 'Too many password change attempts. Please try again later.',
});

module.exports = {
  createRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  passwordChangeRateLimiter,
};
