const Notification = require('../models/Notification');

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
    // Notification failures should not silently corrupt already-committed enquiry state
    return null;
  }
}

module.exports = {
  recordNotification,
};
