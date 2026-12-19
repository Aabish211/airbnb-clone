import { Booking } from '../models/Booking.js';
import { Review } from '../models/Review.js';
import { ApiError } from '../utils/ApiError.js';

const MAX_REVIEW_IMAGES = 6;

export const sanitizeReviewText = (rawText) => {
  if (typeof rawText !== 'string') return '';
  const withoutTags = rawText.replace(/<[^>]*>?/gm, '');
  let cleaned = '';
  for (let i = 0; i < withoutTags.length; i += 1) {
    const code = withoutTags.charCodeAt(i);
    const isUnsafeControl =
      code <= 8 ||
      code === 11 ||
      code === 12 ||
      (code >= 14 && code <= 31) ||
      code === 127;
    if (!isUnsafeControl) {
      cleaned += withoutTags[i];
    }
  }
  return cleaned.trim();
};

export const validateRating = (rating) => {
  const numericRating = Number(rating);
  if (
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5
  ) {
    throw new ApiError(400, 'Rating must be a whole number between 1 and 5.');
  }
  return numericRating;
};

export const normalizeReviewImages = (images) => {
  if (images === undefined || images === null) return [];
  if (!Array.isArray(images)) {
    throw new ApiError(400, 'Review images must be an array.');
  }
  if (images.length > MAX_REVIEW_IMAGES) {
    throw new ApiError(
      400,
      `You can upload a maximum of ${MAX_REVIEW_IMAGES} images per review.`
    );
  }

  return images
    .map((item) => {
      const url =
        typeof item === 'string'
          ? item.trim()
          : item && typeof item === 'object' && item.url
          ? String(item.url).trim()
          : '';
      if (!url) return null;

      if (!/^https?:\/\/.+/i.test(url) && !url.startsWith('/uploads/')) {
        throw new ApiError(400, 'Invalid review image URL format.');
      }

      return {
        url,
        publicId:
          item && typeof item === 'object' && item.publicId
            ? String(item.publicId).trim()
            : '',
      };
    })
    .filter(Boolean);
};

export const createReviewForBooking = async ({
  userId,
  bookingId,
  rating,
  comment,
  images = [],
}) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (booking.guestId.toString() !== userId.toString()) {
    throw new ApiError(403, 'You can only review your own completed stays.');
  }

  if (booking.status !== 'Confirmed') {
    throw new ApiError(400, 'Only confirmed bookings can be reviewed.');
  }

  if (new Date(booking.checkOut) > new Date()) {
    throw new ApiError(
      400,
      'You can submit a review once your stay has completed (after check-out).'
    );
  }

  const existing = await Review.findOne({ bookingId });
  if (existing) {
    throw new ApiError(
      409,
      'You have already submitted a review for this booking.'
    );
  }

  const numericRating = validateRating(rating);
  const cleanComment = sanitizeReviewText(comment);
  if (cleanComment.length < 5) {
    throw new ApiError(
      400,
      'Review comment must be at least 5 characters after sanitization.'
    );
  }
  const normalizedImages = normalizeReviewImages(images);

  const review = await Review.create({
    userId,
    listingId: booking.listingId,
    bookingId,
    rating: numericRating,
    comment: cleanComment,
    images: normalizedImages,
  });

  return review.populate('userId', 'name profilePicture');
};

export const updateReviewForUser = async ({
  reviewId,
  userId,
  userRole,
  rating,
  comment,
  images,
}) => {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  if (
    review.userId.toString() !== userId.toString() &&
    userRole !== 'admin'
  ) {
    throw new ApiError(403, 'You are not authorized to edit this review.');
  }

  if (rating !== undefined) {
    review.rating = validateRating(rating);
  }

  if (comment !== undefined) {
    const cleanComment = sanitizeReviewText(comment);
    if (cleanComment.length < 5) {
      throw new ApiError(
        400,
        'Review comment must be at least 5 characters.'
      );
    }
    review.comment = cleanComment;
  }

  if (images !== undefined) {
    review.images = normalizeReviewImages(images);
  }

  await review.save();
  return review.populate('userId', 'name profilePicture');
};

export const getReviewEligibilityForListing = async (userId, listingId) => {
  const completedBookings = await Booking.find({
    guestId: userId,
    listingId,
    status: 'Confirmed',
    checkOut: { $lte: new Date() },
  })
    .select('_id checkIn checkOut nights listingId')
    .populate('listingId', 'title')
    .sort({ checkOut: -1 })
    .lean();

  if (completedBookings.length === 0) {
    return {
      eligible: false,
      eligibleBookings: [],
      reason: 'Complete a confirmed stay at this property to leave a review.',
    };
  }

  const bookingIds = completedBookings.map((b) => b._id);
  const existingReviews = await Review.find({
    bookingId: { $in: bookingIds },
  })
    .select('bookingId')
    .lean();
  const reviewedSet = new Set(
    existingReviews.map((r) => r.bookingId.toString())
  );

  const eligibleBookings = completedBookings.filter(
    (b) => !reviewedSet.has(b._id.toString())
  );

  return {
    eligible: eligibleBookings.length > 0,
    eligibleBookings,
    reason:
      eligibleBookings.length > 0
        ? null
        : 'You have already reviewed all of your completed stays for this property.',
  };
};
