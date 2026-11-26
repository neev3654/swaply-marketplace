const { z } = require('zod');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { createObjectIdSchema } = require('../validators/common.validator');

/**
 * Validate request params, query, and/or body against Zod schemas.
 * Stores parsed results in req.validated to stay compatible with Express 5 read-only req.query.
 */
function validate(schemas = {}) {
  const sources = ['params', 'query', 'body'];

  return (req, _res, next) => {
    const validationErrors = [];
    const validated = req.validated ? { ...req.validated } : {};

    for (const source of sources) {
      const schema = schemas[source];
      if (!schema) continue;

      const result = schema.safeParse(req[source] ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          const fieldPath = issue.path.length > 0 ? issue.path.join('.') : source;
          validationErrors.push({
            field: fieldPath,
            message: issue.message,
          });
        }
      } else {
        validated[source] = result.data;
        if (source === 'body' || source === 'params') {
          req[source] = result.data;
        }
      }
    }

    if (validationErrors.length > 0) {
      return next(
        new ApiError(HTTP_STATUS.BAD_REQUEST, 'Validation failed', validationErrors)
      );
    }

    req.validated = validated;
    return next();
  };
}

/**
 * Convenience middleware to validate a single route parameter as a MongoDB ObjectId.
 */
function validateObjectId(paramName = 'id') {
  return validate({
    params: z.object({
      [paramName]: createObjectIdSchema(paramName),
    }),
  });
}

module.exports = {
  validate,
  validateObjectId,
};
