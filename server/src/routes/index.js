const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const listingRoutes = require('./listing.routes');

const router = express.Router();

// Health & readiness
router.use('/health', healthRoutes);

// Authentication & current user profile
router.use('/auth', authRoutes);

// Product listings
router.use('/listings', listingRoutes);

// Future feature routes will be mounted here:
// router.use('/users', userRoutes);
// router.use('/enquiries', enquiryRoutes);
// router.use('/favorites', favoriteRoutes);

module.exports = router;
