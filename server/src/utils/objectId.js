const mongoose = require('mongoose');
const ApiError = require('./ApiError');
const HTTP_STATUS = require('../constants/httpStatus');

const OBJECT_ID_HEX_REGEX = /^[0-9a-fA-F]{24}$/;

/**
 * Strictly validate a 24-character MongoDB ObjectId string.
 * Avoids Mongoose's permissive 12-byte string false positives.
 */
function isValidObjectId(value) {
  return (
    typeof value === 'string' &&
    OBJECT_ID_HEX_REGEX.test(value) &&
    mongoose.Types.ObjectId.isValid(value)
  );
}

/**
 * Assert that a value is a valid ObjectId or throw a 400 ApiError.
 */
function assertValidObjectId(value, fieldName = 'id') {
  if (!isValidObjectId(value)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${fieldName} format`);
  }
}

module.exports = {
  isValidObjectId,
  assertValidObjectId,
};
