const bcrypt = require('bcryptjs');
const User = require('../models/User');
const mediaService = require('./media.service');
const ApiError = require('../utils/ApiError');
const { signAccessToken } = require('../utils/jwt');
const { serializePrivateUser } = require('../utils/userSerializer');
const HTTP_STATUS = require('../constants/httpStatus');

// Precomputed dummy bcrypt hash to keep login response timing consistent for unknown emails
const DUMMY_BCRYPT_HASH = '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';

const PERMITTED_PROFILE_FIELDS = ['name', 'college', 'phone', 'profilePicture', 'bio'];

/**
 * Register a new student account and issue an initial access JWT.
 */
async function registerUser(payload) {
  const existingUser = await User.findOne({ email: payload.email }).select('_id');
  if (existingUser) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'An account with this email already exists');
  }

  const user = await User.create({
    name: payload.name,
    email: payload.email,
    password: payload.password,
    college: payload.college,
    phone: payload.phone || '',
    bio: payload.bio || '',
    contactPreferences: {
      showEmail: payload.contactPreferences?.showEmail ?? false,
      showPhone: payload.contactPreferences?.showPhone ?? false,
      preferredMethod: payload.contactPreferences?.preferredMethod ?? 'in_app',
    },
  });

  const token = signAccessToken(user);

  return {
    user: serializePrivateUser(user),
    token,
  };
}

/**
 * Authenticate a user by email and password and issue a signed JWT.
 */
async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password +tokenVersion +passwordChangedAt');

  if (!user) {
    await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  const token = signAccessToken(user);

  return {
    user: serializePrivateUser(user),
    token,
  };
}

/**
 * Update permitted profile fields on the currently authenticated user.
 */
async function updateCurrentUserProfile(userId, updates, avatarFile = null) {
  if (Object.keys(updates).length === 0 && !avatarFile) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'At least one permitted profile field or profile picture must be provided'
    );
  }

  const user = await User.findById(userId);
  if (!user || !user.isActive) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Account not found or deactivated');
  }

  let uploadedAvatar = null;
  if (avatarFile && avatarFile.buffer) {
    uploadedAvatar = await mediaService.uploadBufferToCloudinary(avatarFile.buffer, {
      folder: 'swaply/avatars',
    });
    user.profilePicture = uploadedAvatar.url;
  }

  for (const field of PERMITTED_PROFILE_FIELDS) {
    if (updates[field] !== undefined) {
      user[field] = updates[field];
    }
  }

  if (updates.contactPreferences) {
    user.contactPreferences = {
      showEmail:
        updates.contactPreferences.showEmail ??
        user.contactPreferences?.showEmail ??
        false,
      showPhone:
        updates.contactPreferences.showPhone ??
        user.contactPreferences?.showPhone ??
        false,
      preferredMethod:
        updates.contactPreferences.preferredMethod ??
        user.contactPreferences?.preferredMethod ??
        'in_app',
    };
  }

  try {
    await user.save();
  } catch (error) {
    if (uploadedAvatar?.publicId) {
      await mediaService.destroyCloudinaryAssets([uploadedAvatar.publicId]);
    }
    throw error;
  }

  return serializePrivateUser(user);
}

/**
 * Verify current password, update to a new password, revoke prior tokens,
 * and issue a fresh JWT for the current session.
 */
async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password +tokenVersion +passwordChangedAt');
  if (!user || !user.isActive) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Account not found or deactivated');
  }

  const isCurrentValid = await user.comparePassword(currentPassword);
  if (!isCurrentValid) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Current password is incorrect');
  }

  user.password = newPassword;
  user.tokenVersion = (typeof user.tokenVersion === 'number' ? user.tokenVersion : 0) + 1;
  await user.save();

  const token = signAccessToken(user);

  return {
    user: serializePrivateUser(user),
    token,
  };
}

module.exports = {
  registerUser,
  loginUser,
  updateCurrentUserProfile,
  changeUserPassword,
};
