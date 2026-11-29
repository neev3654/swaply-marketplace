const express = require('express');
const notificationController = require('../controllers/notification.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate, validateObjectId } = require('../middleware/validate.middleware');
const { paginationQuerySchema } = require('../validators/common.validator');

const router = express.Router();

router.use(authenticate);

// Static routes before dynamic :id routes
router.get(
  '/',
  validate({ query: paginationQuerySchema }),
  notificationController.getNotifications
);

router.get('/unread-count', notificationController.getUnreadCount);

router.patch('/read-all', notificationController.markAllAsRead);

router.patch(
  '/:id/read',
  validateObjectId('id'),
  notificationController.markAsRead
);

module.exports = router;
