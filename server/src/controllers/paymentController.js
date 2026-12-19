import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { processMockPayment } from '../services/paymentService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createMockPayment = asyncHandler(async (req, res) => {
  const { bookingId, paymentMethod, outcome = 'success', amount } = req.body;

  if (!bookingId || !paymentMethod) {
    throw new ApiError(400, 'Booking ID and payment method are required.');
  }

  const result = await processMockPayment({
    userId: req.user._id,
    bookingId,
    paymentMethod,
    outcome,
    amount,
    rawBody: req.body,
  });

  if (!result.approved) {
    return res.status(402).json({
      success: false,
      simulated: true,
      message: result.message,
      payment: result.payment,
      booking: result.booking,
    });
  }

  return res.status(201).json({
    success: true,
    simulated: true,
    message: result.message,
    payment: result.payment,
    booking: result.booking,
  });
});

export const getBookingPayments = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;

  const booking = await Booking.findById(bookingId).populate(
    'listingId',
    'hostId'
  );
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isGuest = booking.guestId.toString() === req.user._id.toString();
  const isHost =
    booking.listingId?.hostId?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isGuest && !isHost && !isAdmin) {
    throw new ApiError(
      403,
      'You are not authorized to view payments for this booking.'
    );
  }

  const payments = await Payment.find({ bookingId })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: payments.length,
    payments,
  });
});

export const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ userId: req.user._id })
    .populate({
      path: 'bookingId',
      select: 'checkIn checkOut nights status totalPrice listingId',
      populate: { path: 'listingId', select: 'title location' },
    })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: payments.length,
    payments,
  });
});
