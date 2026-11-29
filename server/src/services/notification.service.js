const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

function serializeNotification(doc) {
  if (!doc) return null;
  return {
    _id: String(doc._id),
    recipient: String(doc.recipient),
    actor: doc.actor ? String(doc.actor) : null,
    type: doc.type,
    title: doc.title,
    message: doc.message,
    relatedListing: doc.relatedListing ? String(doc.relatedListing) : null,
    relatedEnquiry: doc.relatedEnquiry ? String(doc.relatedEnquiry) : null,
    isRead: Boolean(doc.isRead),
    readAt: doc.readAt || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Record an application notification idempotently using an optional eventKey.
 * Duplicate eventKey collisions are ignored safely to prevent duplicate alerts.
 */
async function recordNotification({
  recipient,
  actor = null,
  type,
  title,
  message,
  relatedListing = null,
  relatedEnquiry = null,
  eventKey = undefined,
}) {
  if (!recipient || !type || !title || !message) {
    return null;
  }

  try {
    const notification = await Notification.create({
      recipient,
      actor,
      type,
      title,
      message,
      relatedListing,
      relatedEnquiry,
      eventKey,
    });
    return notification;
  } catch (error) {
    if (error && error.code === 11000) {
      return null;
    }
    return null;
  }
}

/**
 * Retrieve paginated notifications for the authenticated user.
 */
async function getUserNotifications(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { recipient: userId };

  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter),
  ]);

  return {
    notifications: notifications.map(serializeNotification),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

/**
 * Count unread notifications for the authenticated user.
 */
async function getUnreadCount(userId) {
  const unreadCount = await Notification.countDocuments({
    recipient: userId,
    isRead: false,
  });
  return { unreadCount };
}

/**
 * Mark a single notification as read if owned by the authenticated user.
 */
async function markNotificationAsRead(notificationId, userId) {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Notification not found');
  }

  if (String(notification.recipient) !== String(userId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'You do not have permission to modify this notification'
    );
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  return serializeNotification(notification);
}

/**
 * Mark all unread notifications for the authenticated user as read.
 */
async function markAllAsRead(userId) {
  const now = new Date();
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: now } }
  );

  return {
    updatedCount: result?.modifiedCount ?? 0,
  };
}

module.exports = {
  recordNotification,
  getUserNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllAsRead,
};
