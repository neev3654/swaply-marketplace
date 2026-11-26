const express = require('express');
const healthRoutes = require('./health.routes');

const router = express.Router();

// Health & readiness
router.use('/health', healthRoutes);

// Future feature routes will be mounted here:
// router.use('/auth', authRoutes);
// router.use('/users', userRoutes);
// router.use('/listings', listingRoutes);
// router.use('/enquiries', enquiryRoutes);
// router.use('/favorites', favoriteRoutes);

module.exports = router;
