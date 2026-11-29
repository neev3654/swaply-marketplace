const { z } = require('zod');
const { CONTACT_METHODS } = require('../constants/marketplace');

const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,20}$/;
const HTTP_URL_REGEX = /^https?:\/\/.+/;

const emailSchema = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Please provide a valid email address')
  .max(254, 'Email cannot exceed 254 characters');

const passwordPolicySchema = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password cannot exceed 128 characters')
  .regex(
    PASSWORD_COMPLEXITY_REGEX,
    'Password must include at least one uppercase letter, one lowercase letter, and one number'
  );

const optionalPhoneSchema = z
  .string()
  .trim()
  .refine((val) => val === '' || PHONE_REGEX.test(val), {
    message: 'Please provide a valid phone number (7-20 digits)',
  });

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500, 'Profile picture URL cannot exceed 500 characters')
  .refine((val) => val === '' || HTTP_URL_REGEX.test(val), {
    message: 'Profile picture must be a valid http or https URL',
  });

const contactPreferencesSchema = z
  .object({
    showEmail: z.boolean().optional(),
    showPhone: z.boolean().optional(),
    preferredMethod: z.enum(CONTACT_METHODS).optional(),
  })
  .strict();

const registerSchema = z
  .object({
    name: z
      .string({ error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name cannot exceed 80 characters'),
    email: emailSchema,
    password: passwordPolicySchema,
    college: z
      .string({ error: 'College or university name is required' })
      .trim()
      .min(2, 'College name must be at least 2 characters')
      .max(120, 'College name cannot exceed 120 characters'),
    phone: optionalPhoneSchema.optional(),
    bio: z.string().trim().max(300, 'Bio cannot exceed 300 characters').optional(),
    contactPreferences: contactPreferencesSchema.optional(),
  })
  .strict();

const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string({ error: 'Password is required' })
      .min(1, 'Password is required')
      .max(128, 'Password cannot exceed 128 characters'),
  })
  .strict();

const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name cannot exceed 80 characters')
      .optional(),
    college: z
      .string()
      .trim()
      .min(2, 'College name must be at least 2 characters')
      .max(120, 'College name cannot exceed 120 characters')
      .optional(),
    phone: optionalPhoneSchema.optional(),
    profilePicture: optionalUrlSchema.optional(),
    bio: z.string().trim().max(300, 'Bio cannot exceed 300 characters').optional(),
    contactPreferences: contactPreferencesSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one permitted profile field must be provided',
  });

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ error: 'Current password is required' })
      .min(1, 'Current password is required')
      .max(128, 'Password cannot exceed 128 characters'),
    newPassword: passwordPolicySchema,
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
};
