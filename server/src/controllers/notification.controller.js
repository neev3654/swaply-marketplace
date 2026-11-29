const notificationService = require('../services/notification.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * GET /api/v1/notifications
 */
const getNotifications = asyncHandler(async (req, res) => {
  const { notifications, meta } = await notificationService.getUserNotifications(
    req.user._id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Notifications retrieved successfully',
    data: { notifications },
    meta,
  });
});

/**
 * GET /api/v1/notifications/unread-count
 */
const getUnreadCount = asyncHandler(async (req, res) => {
  const result = await notificationService.getUnreadCount(req.user._id);

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Unread notification count retrieved successfully',
    data: result,
  });
});

/**
 * PATCH /api/v1/notifications/:id/read
 */
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationAsRead(
    req.validated.params.id,
    req.user._id
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Notification marked as read',
    data: { notification },
  });
});

/**
 * PATCH /api/v1/notifications/read-all
 */
const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user._id);

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'All notifications marked as read',
    data: result,
  });
});

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
