const { z } = require('zod');
const { isValidObjectId } = require('../utils/objectId');
const { PAGINATION } = require('../constants/marketplace');

/**
 * Reusable Zod schema for MongoDB ObjectId strings.
 */
function createObjectIdSchema(fieldName = 'id') {
  return z
    .string({ error: `${fieldName} is required` })
    .trim()
    .refine(isValidObjectId, {
      message: `Invalid ${fieldName} format`,
    });
}

const objectIdParamSchema = z.object({
  id: createObjectIdSchema('id'),
});

const paginationQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1, 'Page must be at least 1')
    .default(PAGINATION.DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(PAGINATION.MAX_LIMIT, `Limit cannot exceed ${PAGINATION.MAX_LIMIT}`)
    .default(PAGINATION.DEFAULT_LIMIT),
});

module.exports = {
  createObjectIdSchema,
  objectIdParamSchema,
  paginationQuerySchema,
};
