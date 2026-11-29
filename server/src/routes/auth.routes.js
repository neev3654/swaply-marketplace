const express = require('express');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { uploadProfileImageMiddleware } = require('../middleware/upload.middleware');
const {
  loginRateLimiter,
  registerRateLimiter,
  passwordChangeRateLimiter,
} = require('../middleware/rateLimit.middleware');
const {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} = require('../validators/auth.validator');

const router = express.Router();

// Public authentication endpoints
router.post(
  '/register',
  registerRateLimiter,
  validate({ body: registerSchema }),
  authController.register
);

router.post(
  '/login',
  loginRateLimiter,
  validate({ body: loginSchema }),
  authController.login
);

// Protected authenticated user endpoints
router.get('/me', authenticate, authController.getMe);

router.patch(
  '/me',
  authenticate,
  uploadProfileImageMiddleware,
  validate({ body: updateProfileSchema }),
  authController.updateMe
);

router.patch(
  '/password',
  authenticate,
  passwordChangeRateLimiter,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

module.exports = router;
