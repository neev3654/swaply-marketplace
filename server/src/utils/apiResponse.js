const HTTP_STATUS = require('../constants/httpStatus');

/**
 * Send a standardized successful JSON response.
 */
function sendSuccess(
  res,
  { statusCode = HTTP_STATUS.OK, message = 'Success', data = undefined, meta = undefined } = {}
) {
  const payload = {
    success: true,
    message,
  };

  if (data !== undefined) {
    payload.data = data;
  }

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
}

/**
 * Send a standardized error JSON response.
 */
function sendError(
  res,
  {
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message = 'Internal server error',
    errors = undefined,
    stack = undefined,
  } = {}
) {
  const payload = {
    success: false,
    message,
  };

  if (errors !== undefined && errors.length > 0) {
    payload.errors = errors;
  }

  if (stack !== undefined) {
    payload.stack = stack;
  }

  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
  sendError,
};
