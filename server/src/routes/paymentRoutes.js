import express from 'express';
import {
  createMockPayment,
  getBookingPayments,
  getMyPayments,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  requireFields,
  validateObjectId,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/my-payments', getMyPayments);
router.get('/booking/:bookingId', validateObjectId('bookingId'), getBookingPayments);
router.post(
  '/mock',
  requireFields(['bookingId', 'paymentMethod']),
  createMockPayment
);

export default router;
