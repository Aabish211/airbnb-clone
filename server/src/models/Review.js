import mongoose from 'mongoose';
import { Listing } from './Listing.js';

const reviewImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required'],
      trim: true,
    },
    publicId: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Listing ID is required'],
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking ID is required'],
      unique: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
      minlength: [5, 'Comment must be at least 5 characters'],
      maxlength: [1500, 'Comment cannot exceed 1500 characters'],
    },
    images: {
      type: [reviewImageSchema],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 6,
        message: 'A maximum of 6 images can be attached to a review',
      },
    },
  },
  {
    timestamps: true,
  }
);

reviewSchema.index({ listingId: 1, createdAt: -1 });
reviewSchema.index({ userId: 1, bookingId: 1 }, { unique: true });

reviewSchema.statics.recalculateListingRating = async function recalculateListingRating(listingId) {
  const stats = await this.aggregate([
    { $match: { listingId: new mongoose.Types.ObjectId(listingId) } },
    {
      $group: {
        _id: '$listingId',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Listing.findByIdAndUpdate(listingId, {
      averageRating: Math.round(stats[0].averageRating * 100) / 100,
      reviewCount: stats[0].reviewCount,
    });
  } else {
    await Listing.findByIdAndUpdate(listingId, {
      averageRating: 0,
      reviewCount: 0,
    });
  }
};

reviewSchema.post('save', async function onReviewSave() {
  await this.constructor.recalculateListingRating(this.listingId);
});

reviewSchema.post('findOneAndUpdate', async function onReviewUpdate(doc) {
  if (doc) {
    await doc.constructor.recalculateListingRating(doc.listingId);
  }
});

reviewSchema.post('findOneAndDelete', async function onReviewDelete(doc) {
  if (doc) {
    await doc.constructor.recalculateListingRating(doc.listingId);
  }
});

export const Review = mongoose.model('Review', reviewSchema);
