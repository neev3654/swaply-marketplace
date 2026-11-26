const { env } = require('../config/env');
const { isDatabaseConnected, getDatabaseState } = require('../config/db');
const HTTP_STATUS = require('../constants/httpStatus');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/v1/health
 * Reports server and database readiness. Returns 503 if MongoDB is disconnected.
 */
const getHealth = asyncHandler(async (_req, res) => {
  const dbConnected = isDatabaseConnected();
  const dbState = getDatabaseState();

  const statusCode = dbConnected ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE;

  return res.status(statusCode).json({
    success: dbConnected,
    message: dbConnected
      ? 'Swaply API is healthy'
      : 'Swaply API is unavailable: database is not connected',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: env.nodeEnv,
    database: dbState,
  });
});

module.exports = {
  getHealth,
};
