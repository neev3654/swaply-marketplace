const mongoose = require('mongoose');
const {
  CATEGORIES,
  CONDITIONS,
  LISTING_TYPES,
  LISTING_STATUSES,
  LISTING_LIMITS,
} = require('../constants/marketplace');

const listingImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required'],
      trim: true,
      maxlength: [1000, 'Image URL cannot exceed 1000 characters'],
    },
    publicId: {
      type: String,
      trim: true,
      default: '',
      maxlength: [255, 'Image publicId cannot exceed 255 characters'],
    },
    width: {
      type: Number,
      min: 1,
      default: null,
    },
    height: {
      type: Number,
      min: 1,
      default: null,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: LISTING_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
  },
  { _id: false }
);

const listingSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller reference is required'],
      immutable: true,
    },
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      },
    },
    condition: {
      type: String,
      required: [true, 'Condition is required'],
      enum: {
        values: CONDITIONS,
        message: `Condition must be one of: ${CONDITIONS.join(', ')}`,
      },
    },
    listingType: {
      type: String,
      required: [true, 'Listing type is required'],
      enum: {
        values: LISTING_TYPES,
        message: `Listing type must be one of: ${LISTING_TYPES.join(', ')}`,
      },
    },
    // Stored as integer paise (1 INR = 100 paise) to avoid floating-point precision issues.
    // Null when listingType is EXCHANGE so exchanges are never represented as monetary sales.
    price: {
      type: Number,
      default: 0,
      validate: {
        validator(value) {
          if (value === null || value === undefined) {
            return this.listingType === 'EXCHANGE';
          }
          return (
            Number.isInteger(value) &&
            value >= 0 &&
            value <= LISTING_LIMITS.MAX_PRICE_PAISE
          );
        },
        message: `Price must be an integer in paise between 0 and ${LISTING_LIMITS.MAX_PRICE_PAISE}`,
      },
    },
    exchangePreference: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Exchange preference cannot exceed 300 characters'],
    },
    images: {
      type: [listingImageSchema],
      default: [],
      validate: {
        validator: (value) => Array.isArray(value) && value.length <= LISTING_LIMITS.MAX_IMAGES,
        message: `A listing cannot have more than ${LISTING_LIMITS.MAX_IMAGES} images`,
      },
    },
    status: {
      type: String,
      enum: {
        values: LISTING_STATUSES,
        message: `Status must be one of: ${LISTING_STATUSES.join(', ')}`,
      },
      default: 'AVAILABLE',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    reservedFor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Enforce listing-type-specific invariants (SALE, FREE, EXCHANGE) and reservation cleanup.
 */
listingSchema.pre('validate', function () {
  if (this.listingType === 'SALE') {
    if (!Number.isInteger(this.price) || this.price < 1) {
      this.invalidate('price', 'SALE listings require a positive integer price in paise');
    }
    this.exchangePreference = '';
  } else if (this.listingType === 'FREE') {
    if (this.price !== 0 && this.price !== undefined && this.price !== null) {
      this.invalidate('price', 'FREE listings must have a price of 0');
    }
    this.price = 0;
    this.exchangePreference = '';
  } else if (this.listingType === 'EXCHANGE') {
    if (!this.exchangePreference || this.exchangePreference.trim().length < 3) {
      this.invalidate(
        'exchangePreference',
        'EXCHANGE listings require an exchange preference of at least 3 characters'
      );
    }
    if (this.price !== null && this.price !== undefined && this.price !== 0) {
      this.invalidate('price', 'EXCHANGE listings cannot have a monetary price');
    }
    this.price = null;
  }

  if (this.status !== 'RESERVED') {
    this.reservedFor = null;
  }
});

// Ownership queries (/listings/mine)
listingSchema.index({ seller: 1, deletedAt: 1, createdAt: -1 });
// Marketplace discovery, category filtering, and newest sorting
listingSchema.index({ deletedAt: 1, isActive: 1, status: 1, category: 1, createdAt: -1 });
// Price sorting and listingType filtering
listingSchema.index({ deletedAt: 1, isActive: 1, status: 1, listingType: 1, price: 1 });
// Text search across title and description
listingSchema.index({ title: 'text', description: 'text' });

listingSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Listing = mongoose.model('Listing', listingSchema);

module.exports = Listing;
