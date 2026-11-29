const { z } = require('zod');
const {
  ENQUIRY_STATUSES,
  ENQUIRY_TYPES,
  LISTING_LIMITS,
} = require('../constants/marketplace');
const {
  createObjectIdSchema,
  paginationQuerySchema,
} = require('./common.validator');

const createEnquirySchema = z
  .object({
    listingId: createObjectIdSchema('listingId'),
    enquiryType: z.enum(ENQUIRY_TYPES, {
      error: `Enquiry type must be one of: ${ENQUIRY_TYPES.join(', ')}`,
    }),
    message: z
      .string({ error: 'Message is required' })
      .trim()
      .min(5, 'Message must be at least 5 characters')
      .max(1000, 'Message cannot exceed 1000 characters'),
    offerPrice: z
      .number({ error: 'Offer price must be an integer in paise' })
      .int('Offer price must be an integer in paise')
      .min(1, 'Offer price must be at least 1 paise')
      .max(
        LISTING_LIMITS.MAX_PRICE_PAISE,
        `Offer price cannot exceed ${LISTING_LIMITS.MAX_PRICE_PAISE} paise`
      )
      .nullable()
      .optional(),
    exchangeProposal: z
      .string()
      .trim()
      .max(300, 'Exchange proposal cannot exceed 300 characters')
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.enquiryType === 'OFFER') {
      if (typeof data.offerPrice !== 'number' || data.offerPrice < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['offerPrice'],
          message: 'OFFER enquiries require a positive integer offerPrice in paise',
        });
      }
      if (data.exchangeProposal && data.exchangeProposal.length > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['exchangeProposal'],
          message: 'OFFER enquiries cannot include an exchangeProposal',
        });
      }
    } else if (data.enquiryType === 'EXCHANGE_PROPOSAL') {
      if (!data.exchangeProposal || data.exchangeProposal.trim().length < 3) {
        ctx.addIssue({
          code: 'custom',
          path: ['exchangeProposal'],
          message:
            'EXCHANGE_PROPOSAL enquiries require an exchangeProposal of at least 3 characters',
        });
      }
      if (data.offerPrice !== undefined && data.offerPrice !== null) {
        ctx.addIssue({
          code: 'custom',
          path: ['offerPrice'],
          message: 'EXCHANGE_PROPOSAL enquiries cannot include an offerPrice',
        });
      }
    } else {
      if (data.offerPrice !== undefined && data.offerPrice !== null) {
        ctx.addIssue({
          code: 'custom',
          path: ['offerPrice'],
          message: `${data.enquiryType} enquiries cannot include an offerPrice`,
        });
      }
      if (data.exchangeProposal && data.exchangeProposal.length > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['exchangeProposal'],
          message: `${data.enquiryType} enquiries cannot include an exchangeProposal`,
        });
      }
    }
  });

const respondEnquirySchema = z
  .object({
    action: z.enum(['ACCEPT', 'REJECT'], {
      error: 'Action must be ACCEPT or REJECT',
    }),
    sellerResponse: z
      .string()
      .trim()
      .max(500, 'Seller response cannot exceed 500 characters')
      .optional()
      .default(''),
  })
  .strict();

const listEnquiriesQuerySchema = paginationQuerySchema.extend({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  enquiryType: z.enum(ENQUIRY_TYPES).optional(),
});

module.exports = {
  createEnquirySchema,
  respondEnquirySchema,
  listEnquiriesQuerySchema,
};
