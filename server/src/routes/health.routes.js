const express = require('express');
const router = express.Router();

// GET /api/v1/health
router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Swaply API is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

module.exports = router;
