import express from 'express';
import {
  checkReviewEligibility,
  createReview,
  deleteReview,
  getListingReviews,
  getMyReviews,
  updateReview,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  requireFields,
  validateObjectId,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

router.get('/listing/:listingId', validateObjectId('listingId'), getListingReviews);

router.use(protect);

router.get(
  '/eligibility/:listingId',
  validateObjectId('listingId'),
  checkReviewEligibility
);
router.get('/my-reviews', getMyReviews);
router.post(
  '/',
  requireFields(['bookingId', 'rating', 'comment']),
  createReview
);
router
  .route('/:id')
  .put(validateObjectId('id'), updateReview)
  .delete(validateObjectId('id'), deleteReview);

export default router;
