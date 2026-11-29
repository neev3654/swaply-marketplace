const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { CONTACT_METHODS } = require('../constants/marketplace');

const BCRYPT_SALT_ROUNDS = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,20}$/;

const contactPreferencesSchema = new mongoose.Schema(
  {
    showEmail: {
      type: Boolean,
      default: false,
    },
    showPhone: {
      type: Boolean,
      default: false,
    },
    preferredMethod: {
      type: String,
      enum: {
        values: CONTACT_METHODS,
        message: 'Preferred contact method must be one of: in_app, email, phone',
      },
      default: 'in_app',
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email cannot exceed 254 characters'],
      validate: {
        validator: (value) => EMAIL_REGEX.test(value),
        message: 'Please provide a valid email address',
      },
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    college: {
      type: String,
      required: [true, 'College or university name is required'],
      trim: true,
      minlength: [2, 'College name must be at least 2 characters'],
      maxlength: [120, 'College name cannot exceed 120 characters'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => !value || PHONE_REGEX.test(value),
        message: 'Please provide a valid phone number',
      },
    },
    profilePicture: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Profile picture URL cannot exceed 500 characters'],
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Bio cannot exceed 300 characters'],
    },
    contactPreferences: {
      type: contactPreferencesSchema,
      default: () => ({
        showEmail: false,
        showPhone: false,
        preferredMethod: 'in_app',
      }),
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }

  this.password = await bcrypt.hash(this.password, BCRYPT_SALT_ROUNDS);

  if (!this.isNew) {
    // Subtract 1 second to account for sub-second token iat rounding
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

/**
 * Compare a plaintext password candidate with the stored bcrypt hash.
 */
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Determine whether a JWT issued at `jwtIssuedAtSeconds` predates the latest password change.
 */
userSchema.methods.changedPasswordAfter = function (jwtIssuedAtSeconds) {
  if (!this.passwordChangedAt || !jwtIssuedAtSeconds) {
    return false;
  }

  const changedTimestampSeconds = Math.floor(this.passwordChangedAt.getTime() / 1000);
  return changedTimestampSeconds > jwtIssuedAtSeconds;
};

// Defense-in-depth: never serialize sensitive fields if JSON.stringify(user) is called directly
userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.password;
    delete ret.tokenVersion;
    delete ret.passwordChangedAt;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);

module.exports = User;
