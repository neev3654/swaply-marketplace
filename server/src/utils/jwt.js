const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const ApiError = require('./ApiError');
const HTTP_STATUS = require('../constants/httpStatus');

const JWT_ISSUER = 'swaply-api';
const JWT_AUDIENCE = 'swaply-mobile';

function getJwtConfig() {
  const secret = (process.env.JWT_SECRET || env.jwt.secret || '').trim();
  const expiresIn = (process.env.JWT_EXPIRES_IN || env.jwt.expiresIn || '7d').trim();

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return { secret, expiresIn };
}

/**
 * Sign an access JWT containing only the subject user ID and current tokenVersion.
 */
function signAccessToken(user) {
  const { secret, expiresIn } = getJwtConfig();

  return jwt.sign(
    {
      sub: String(user._id),
      tokenVersion: typeof user.tokenVersion === 'number' ? user.tokenVersion : 0,
    },
    secret,
    {
      expiresIn,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );
}

/**
 * Verify an access JWT signature, expiration, issuer, and audience.
 */
function verifyAccessToken(token) {
  const { secret } = getJwtConfig();

  try {
    return jwt.verify(token, secret, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication token has expired');
    }
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid authentication token');
  }
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
};
