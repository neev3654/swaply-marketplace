const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { serializePrivateUser } = require('../utils/userSerializer');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * POST /api/v1/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.validated.body);

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Account created successfully',
    data: result,
  });
});

/**
 * POST /api/v1/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.validated.body);

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Logged in successfully',
    data: result,
  });
});

/**
 * GET /api/v1/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Authenticated user retrieved successfully',
    data: {
      user: serializePrivateUser(req.user),
    },
  });
});

/**
 * PATCH /api/v1/auth/me
 */
const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateCurrentUserProfile(
    req.user._id,
    req.validated.body,
    req.file || null
  );

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Profile updated successfully',
    data: { user },
  });
});

/**
 * PATCH /api/v1/auth/password
 */
const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changeUserPassword(req.user._id, req.validated.body);

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Password updated successfully. Previous sessions have been invalidated.',
    data: result,
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  changePassword,
};
