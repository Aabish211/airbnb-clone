import { Review } from '../models/Review.js';
import {
  createReviewForBooking,
  getReviewEligibilityForListing,
  updateReviewForUser,
} from '../services/reviewService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const checkReviewEligibility = asyncHandler(async (req, res) => {
  const result = await getReviewEligibilityForListing(
    req.user._id,
    req.params.listingId
  );

  res.status(200).json({
    success: true,
    ...result,
  });
});

export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment, images } = req.body;
  if (!bookingId || rating === undefined || !comment) {
    throw new ApiError(400, 'Booking ID, rating, and comment are required.');
  }

  const review = await createReviewForBooking({
    userId: req.user._id,
    bookingId,
    rating,
    comment,
    images,
  });

  res.status(201).json({
    success: true,
    message: 'Thank you for your review!',
    review,
  });
});

export const updateReview = asyncHandler(async (req, res) => {
  const { rating, comment, images } = req.body;

  if (rating === undefined && comment === undefined && images === undefined) {
    throw new ApiError(400, 'Provide rating, comment, or images to update.');
  }

  const review = await updateReviewForUser({
    reviewId: req.params.id,
    userId: req.user._id,
    userRole: req.user.role,
    rating,
    comment,
    images,
  });

  res.status(200).json({
    success: true,
    message: 'Review updated successfully.',
    review,
  });
});

export const getListingReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ listingId: req.params.listingId })
    .populate('userId', 'name profilePicture')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: reviews.length,
    reviews,
  });
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ userId: req.user._id })
    .populate('listingId', 'title location images')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: reviews.length,
    reviews,
  });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  if (
    review.userId.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You are not authorized to delete this review.');
  }

  await Review.findOneAndDelete({ _id: review._id });

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully.',
  });
});
