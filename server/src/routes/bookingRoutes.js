import express from 'express';
import {
  cancelBooking,
  checkAvailability,
  createBooking,
  getBookingById,
  getHostBookings,
  getMyBookings,
  simulateBookingCompletion,
  updateBookingStatus,
} from '../controllers/bookingController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import {
  requireFields,
  validateObjectId,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

router.get(
  '/availability/:listingId',
  validateObjectId('listingId'),
  checkAvailability
);

router.use(protect);

router.get('/my-bookings', getMyBookings);
router.get('/host-bookings', authorize('host', 'admin'), getHostBookings);

router.post(
  '/',
  requireFields(['listingId', 'checkIn', 'checkOut', 'guests']),
  createBooking
);

router.get('/:id', validateObjectId('id'), getBookingById);
router.patch('/:id/cancel', validateObjectId('id'), cancelBooking);
router.patch(
  '/:id/status',
  validateObjectId('id'),
  authorize('host', 'admin'),
  updateBookingStatus
);
router.patch('/:id/dev-complete', validateObjectId('id'), simulateBookingCompletion);

export default router;
