const { PAGINATION } = require('../constants/marketplace');

/**
 * Parse and clamp pagination query parameters.
 */
function parsePagination(query = {}, options = {}) {
  const defaultLimit = options.defaultLimit || PAGINATION.DEFAULT_LIMIT;
  const maxLimit = options.maxLimit || PAGINATION.MAX_LIMIT;

  const parsedPage = Number.parseInt(query.page, 10);
  const page = Number.isInteger(parsedPage) && parsedPage >= 1
    ? parsedPage
    : PAGINATION.DEFAULT_PAGE;

  const parsedLimit = Number.parseInt(query.limit, 10);
  let limit = Number.isInteger(parsedLimit) && parsedLimit >= 1 ? parsedLimit : defaultLimit;
  if (limit > maxLimit) {
    limit = maxLimit;
  }

  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

/**
 * Build standard pagination metadata from query totals.
 */
function buildPaginationMeta({ page, limit, total }) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const totalPages = Math.ceil(safeTotal / limit);

  return {
    page,
    limit,
    total: safeTotal,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

module.exports = {
  parsePagination,
  buildPaginationMeta,
};
