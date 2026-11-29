const mongoose = require('mongoose');
const { CATEGORIES, LISTING_TYPES } = require('../constants/marketplace');

const favoriteSnapshotSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      default: 'Saved Listing',
      maxlength: 120,
    },
    category: {
      type: String,
      enum: CATEGORIES,
      default: 'Other',
    },
    listingType: {
      type: String,
      enum: LISTING_TYPES,
      default: 'SALE',
    },
    price: {
      type: Number,
      default: null,
    },
    thumbnailUrl: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const favoriteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Listing reference is required'],
    },
    snapshot: {
      type: favoriteSnapshotSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Prevent duplicate favorites for the same user and listing
favoriteSchema.index({ user: 1, listing: 1 }, { unique: true });
// Efficient retrieval of a user's saved items sorted newest-first
favoriteSchema.index({ user: 1, createdAt: -1 });

favoriteSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Favorite = mongoose.model('Favorite', favoriteSchema);

module.exports = Favorite;
