const dashboardService = require('../services/dashboard.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * GET /api/v1/dashboard/stats
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getUserDashboardStats(req.user._id);

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Dashboard statistics retrieved successfully',
    data: { stats },
  });
});

module.exports = {
  getDashboardStats,
};
