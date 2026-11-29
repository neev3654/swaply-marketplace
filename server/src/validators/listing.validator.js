const { z } = require('zod');
const {
  CATEGORIES,
  CONDITIONS,
  LISTING_TYPES,
  LISTING_STATUSES,
  LISTING_LIMITS,
  SORT_OPTIONS,
} = require('../constants/marketplace');
const {
  createObjectIdSchema,
  paginationQuerySchema,
} = require('./common.validator');

const HTTP_URL_REGEX = /^https?:\/\/.+/;

const listingImageSchema = z
  .object({
    url: z
      .string({ error: 'Image URL is required' })
      .trim()
      .max(1000, 'Image URL cannot exceed 1000 characters')
      .regex(HTTP_URL_REGEX, 'Image URL must be a valid http or https URL'),
    publicId: z.string().trim().max(255).optional().default(''),
    width: z.number().int().min(1).nullable().optional().default(null),
    height: z.number().int().min(1).nullable().optional().default(null),
    isPrimary: z.boolean().optional().default(false),
  })
  .strict();

const priceSchema = z
  .number({ error: 'Price must be a number in integer paise' })
  .int('Price must be an integer in paise (no decimals)')
  .min(0, 'Price cannot be negative')
  .max(
    LISTING_LIMITS.MAX_PRICE_PAISE,
    `Price cannot exceed ${LISTING_LIMITS.MAX_PRICE_PAISE} paise`
  );

const createListingSchema = z
  .object({
    title: z
      .string({ error: 'Product title is required' })
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(120, 'Title cannot exceed 120 characters'),
    description: z
      .string({ error: 'Product description is required' })
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(2000, 'Description cannot exceed 2000 characters'),
    category: z.enum(CATEGORIES, {
      error: `Category must be one of: ${CATEGORIES.join(', ')}`,
    }),
    condition: z.enum(CONDITIONS, {
      error: `Condition must be one of: ${CONDITIONS.join(', ')}`,
    }),
    listingType: z.enum(LISTING_TYPES, {
      error: `Listing type must be one of: ${LISTING_TYPES.join(', ')}`,
    }),
    price: priceSchema.nullable().optional(),
    exchangePreference: z
      .string()
      .trim()
      .max(300, 'Exchange preference cannot exceed 300 characters')
      .optional(),
    images: z
      .array(listingImageSchema)
      .max(LISTING_LIMITS.MAX_IMAGES, `Cannot attach more than ${LISTING_LIMITS.MAX_IMAGES} images`)
      .optional(),
    primaryImageIndex: z
      .number()
      .int()
      .min(0)
      .max(LISTING_LIMITS.MAX_IMAGES - 1)
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.listingType === 'SALE') {
      if (typeof data.price !== 'number' || data.price < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['price'],
          message: 'SALE listings require a positive integer price in paise',
        });
      }
      if (data.exchangePreference && data.exchangePreference.length > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['exchangePreference'],
          message: 'SALE listings should not specify an exchange preference',
        });
      }
    } else if (data.listingType === 'FREE') {
      if (data.price !== undefined && data.price !== null && data.price !== 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['price'],
          message: 'FREE listings must have a price of 0',
        });
      }
      if (data.exchangePreference && data.exchangePreference.length > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['exchangePreference'],
          message: 'FREE listings should not specify an exchange preference',
        });
      }
    } else if (data.listingType === 'EXCHANGE') {
      if (!data.exchangePreference || data.exchangePreference.trim().length < 3) {
        ctx.addIssue({
          code: 'custom',
          path: ['exchangePreference'],
          message: 'EXCHANGE listings require an exchange preference of at least 3 characters',
        });
      }
      if (data.price !== undefined && data.price !== null && data.price !== 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['price'],
          message: 'EXCHANGE listings cannot have a monetary price',
        });
      }
    }
  });

const updateListingSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(120, 'Title cannot exceed 120 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(2000, 'Description cannot exceed 2000 characters')
      .optional(),
    category: z
      .enum(CATEGORIES, {
        error: `Category must be one of: ${CATEGORIES.join(', ')}`,
      })
      .optional(),
    condition: z
      .enum(CONDITIONS, {
        error: `Condition must be one of: ${CONDITIONS.join(', ')}`,
      })
      .optional(),
    listingType: z
      .enum(LISTING_TYPES, {
        error: `Listing type must be one of: ${LISTING_TYPES.join(', ')}`,
      })
      .optional(),
    price: priceSchema.nullable().optional(),
    exchangePreference: z
      .string()
      .trim()
      .max(300, 'Exchange preference cannot exceed 300 characters')
      .optional(),
    images: z
      .array(listingImageSchema)
      .max(LISTING_LIMITS.MAX_IMAGES, `Cannot attach more than ${LISTING_LIMITS.MAX_IMAGES} images`)
      .optional(),
    primaryImageIndex: z
      .number()
      .int()
      .min(0)
      .max(LISTING_LIMITS.MAX_IMAGES - 1)
      .optional(),
    removeImagePublicIds: z
      .array(z.string().trim().min(1))
      .max(LISTING_LIMITS.MAX_IMAGES)
      .optional(),
    primaryImagePublicId: z.string().trim().min(1).optional(),
  })
  .strict();

const updateListingStatusSchema = z
  .object({
    status: z.enum(LISTING_STATUSES, {
      error: `Status must be one of: ${LISTING_STATUSES.join(', ')}`,
    }),
    reservedFor: createObjectIdSchema('reservedFor').nullable().optional(),
    note: z.string().trim().max(200, 'Note cannot exceed 200 characters').optional(),
  })
  .strict();

const updateListingVisibilitySchema = z
  .object({
    isActive: z.boolean({ error: 'isActive boolean is required' }),
  })
  .strict();

const discoverListingsQuerySchema = paginationQuerySchema
  .extend({
    category: z.enum(CATEGORIES).optional(),
    condition: z.enum(CONDITIONS).optional(),
    listingType: z.enum(LISTING_TYPES).optional(),
    minPrice: z.coerce
      .number()
      .int('minPrice must be an integer in paise')
      .min(0, 'minPrice cannot be negative')
      .max(LISTING_LIMITS.MAX_PRICE_PAISE)
      .optional(),
    maxPrice: z.coerce
      .number()
      .int('maxPrice must be an integer in paise')
      .min(0, 'maxPrice cannot be negative')
      .max(LISTING_LIMITS.MAX_PRICE_PAISE)
      .optional(),
    search: z.string().trim().max(100, 'Search query cannot exceed 100 characters').optional(),
    sort: z.enum(SORT_OPTIONS).default('newest'),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: 'minPrice cannot be greater than maxPrice',
      path: ['minPrice'],
    }
  );

const myListingsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(LISTING_STATUSES).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

module.exports = {
  createListingSchema,
  updateListingSchema,
  updateListingStatusSchema,
  updateListingVisibilitySchema,
  discoverListingsQuerySchema,
  myListingsQuerySchema,
};
