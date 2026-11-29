const mongoose = require('mongoose');
const {
  CATEGORIES,
  ENQUIRY_STATUSES,
  ENQUIRY_TYPES,
  LISTING_LIMITS,
  LISTING_TYPES,
} = require('../constants/marketplace');

const listingSnapshotSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    listingType: {
      type: String,
      enum: LISTING_TYPES,
      required: true,
    },
    price: {
      type: Number,
      default: null,
    },
    category: {
      type: String,
      enum: CATEGORIES,
      default: 'Other',
    },
    thumbnailUrl: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const enquirySchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Listing reference is required'],
      immutable: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer reference is required'],
      immutable: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller reference is required'],
      immutable: true,
    },
    enquiryType: {
      type: String,
      enum: {
        values: ENQUIRY_TYPES,
        message: `Enquiry type must be one of: ${ENQUIRY_TYPES.join(', ')}`,
      },
      required: [true, 'Enquiry type is required'],
      immutable: true,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      minlength: [5, 'Message must be at least 5 characters'],
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
    // Stored as integer paise for OFFER enquiries on SALE listings
    offerPrice: {
      type: Number,
      default: null,
      validate: {
        validator(value) {
          if (value === null || value === undefined) {
            return this.enquiryType !== 'OFFER';
          }
          return (
            this.enquiryType === 'OFFER' &&
            Number.isInteger(value) &&
            value >= 1 &&
            value <= LISTING_LIMITS.MAX_PRICE_PAISE
          );
        },
        message: `Offer price must be a positive integer in paise up to ${LISTING_LIMITS.MAX_PRICE_PAISE}`,
      },
    },
    exchangeProposal: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Exchange proposal cannot exceed 300 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ENQUIRY_STATUSES,
        message: `Status must be one of: ${ENQUIRY_STATUSES.join(', ')}`,
      },
      default: 'PENDING',
    },
    sellerResponse: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Seller response cannot exceed 500 characters'],
    },
    listingSnapshot: {
      type: listingSnapshotSchema,
      required: true,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

enquirySchema.pre('validate', function () {
  if (this.enquiryType === 'OFFER') {
    if (!Number.isInteger(this.offerPrice) || this.offerPrice < 1) {
      this.invalidate('offerPrice', 'OFFER enquiries require a positive integer offerPrice in paise');
    }
    this.exchangeProposal = '';
  } else if (this.enquiryType === 'EXCHANGE_PROPOSAL') {
    if (!this.exchangeProposal || this.exchangeProposal.trim().length < 3) {
      this.invalidate(
        'exchangeProposal',
        'EXCHANGE_PROPOSAL enquiries require an exchange proposal of at least 3 characters'
      );
    }
    this.offerPrice = null;
  } else {
    this.offerPrice = null;
    this.exchangeProposal = '';
  }
});

// Prevent duplicate PENDING enquiries of the same type from the same buyer on a listing
enquirySchema.index(
  { buyer: 1, listing: 1, enquiryType: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'PENDING' },
  }
);
enquirySchema.index({ seller: 1, status: 1, createdAt: -1 });
enquirySchema.index({ buyer: 1, status: 1, createdAt: -1 });
enquirySchema.index({ listing: 1, status: 1 });

enquirySchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Enquiry = mongoose.model('Enquiry', enquirySchema);

module.exports = Enquiry;
