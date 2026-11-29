const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const listingRoutes = require('./listing.routes');
const favoriteRoutes = require('./favorite.routes');
const enquiryRoutes = require('./enquiry.routes');
const dashboardRoutes = require('./dashboard.routes');
const notificationRoutes = require('./notification.routes');

const router = express.Router();

// Health & readiness
router.use('/health', healthRoutes);

// Authentication & current user profile
router.use('/auth', authRoutes);

// Public seller profiles & active listings
router.use('/users', userRoutes);

// Product listings
router.use('/listings', listingRoutes);

// Saved favorites
router.use('/favorites', favoriteRoutes);

// Structured enquiries & offers
router.use('/enquiries', enquiryRoutes);

// Seller dashboard statistics
router.use('/dashboard', dashboardRoutes);

// In-app notifications
router.use('/notifications', notificationRoutes);
// router.use('/favorites', favoriteRoutes);

module.exports = router;
