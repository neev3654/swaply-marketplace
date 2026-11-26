const { ZodError } = require('zod');
const { env } = require('../config/env');
const HTTP_STATUS = require('../constants/httpStatus');
const ApiError = require('../utils/ApiError');
const { sendError } = require('../utils/apiResponse');

const DB_UNAVAILABLE_ERROR_NAMES = new Set([
  'MongooseServerSelectionError',
  'MongoServerSelectionError',
  'MongoNetworkError',
  'MongoNetworkTimeoutError',
]);

/**
 * Normalize known framework, validation, and database errors into consistent HTTP responses.
 */
function normalizeError(err) {
  if (err instanceof ApiError) {
    return {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors,
      isOperational: true,
    };
  }

  // Malformed JSON payload from express.json()
  if (
    (err instanceof SyntaxError && err.status === HTTP_STATUS.BAD_REQUEST && 'body' in err) ||
    err.type === 'entity.parse.failed'
  ) {
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Malformed JSON in request body',
      isOperational: true,
    };
  }

  // Payload exceeds configured size limit
  if (err.type === 'entity.too.large' || err.status === HTTP_STATUS.PAYLOAD_TOO_LARGE) {
    return {
      statusCode: HTTP_STATUS.PAYLOAD_TOO_LARGE,
      message: 'Request payload exceeds the maximum allowed size',
      isOperational: true,
    };
  }

  // Direct Zod validation errors
  if (err instanceof ZodError || err.name === 'ZodError') {
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Validation failed',
      errors: err.issues.map((issue) => ({
        field: issue.path.join('.') || 'request',
        message: issue.message,
      })),
      isOperational: true,
    };
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError' && err.errors) {
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Validation failed',
      errors: Object.values(err.errors).map((item) => ({
        field: item.path,
        message: item.message,
      })),
      isOperational: true,
    };
  }

  // Mongoose invalid ObjectId / type cast error
  if (err.name === 'CastError') {
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: `Invalid ${err.path || 'identifier'} format`,
      isOperational: true,
    };
  }

  // MongoDB duplicate key violation (E11000)
  if (err.code === 11000) {
    const duplicateFields = err.keyPattern ? Object.keys(err.keyPattern) : ['field'];
    return {
      statusCode: HTTP_STATUS.CONFLICT,
      message: `A record with this ${duplicateFields.join(', ')} already exists`,
      errors: duplicateFields.map((field) => ({
        field,
        message: `${field} must be unique`,
      })),
      isOperational: true,
    };
  }

  // MongoDB connection / network unavailability
  if (DB_UNAVAILABLE_ERROR_NAMES.has(err.name)) {
    return {
      statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
      message: 'Database service is temporarily unavailable',
      isOperational: true,
    };
  }

  // Unexpected / internal errors
  const isProduction = process.env.NODE_ENV === 'production' || env.isProduction;
  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400
      ? err.statusCode
      : HTTP_STATUS.INTERNAL_SERVER_ERROR;

  return {
    statusCode,
    message: isProduction ? 'Internal server error' : err.message || 'Internal server error',
    isOperational: false,
  };
}

/**
 * Centralized Express error-handling middleware.
 * Avoids exposing stack traces or internal details in production.
 */
function errorHandler(err, _req, res, _next) {
  const normalized = normalizeError(err);
  const isProduction = process.env.NODE_ENV === 'production' || env.isProduction;
  const isDevelopment = !isProduction && (process.env.NODE_ENV || env.nodeEnv) === 'development';

  if (!env.isTest && process.env.NODE_ENV !== 'test') {
    if (normalized.isOperational) {
      console.warn(`[API ${normalized.statusCode}] ${normalized.message}`);
    } else {
      console.error('Unhandled server error:', err);
    }
  }

  return sendError(res, {
    statusCode: normalized.statusCode,
    message: normalized.message,
    errors: normalized.errors,
    stack: isDevelopment && !normalized.isOperational ? err.stack : undefined,
  });
}

module.exports = errorHandler;
