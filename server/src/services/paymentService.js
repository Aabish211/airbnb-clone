import crypto from 'crypto';
import { Booking } from '../models/Booking.js';
import { Payment, PAYMENT_METHODS } from '../models/Payment.js';
import { ApiError } from '../utils/ApiError.js';
import {
  findOverlappingConfirmedBooking,
  withListingBookingLock,
} from './bookingService.js';

const FORBIDDEN_SENSITIVE_FIELDS = [
  'cardNumber',
  'cvv',
  'cvc',
  'upiPin',
  'pin',
  'pan',
  'bankAccount',
];

const generateMockTransactionId = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `MOCK-TXN-${datePart}-${randomPart}`;
};

export const processMockPayment = async ({
  userId,
  bookingId,
  paymentMethod,
  outcome = 'success',
  amount,
  rawBody = {},
}) => {
  // Security guardrail: never accept real banking or card credentials
  const forbiddenPresent = FORBIDDEN_SENSITIVE_FIELDS.filter(
    (field) => rawBody[field] !== undefined && rawBody[field] !== ''
  );
  if (forbiddenPresent.length > 0) {
    throw new ApiError(
      400,
      'Real card numbers, CVVs, PINs, or banking credentials must not be submitted in Demo Payment mode.'
    );
  }

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw new ApiError(
      400,
      'Invalid simulated payment method. Choose card_simulation or upi_simulation.'
    );
  }

  if (!['success', 'failed'].includes(outcome)) {
    throw new ApiError(400, 'Simulated outcome must be success or failed.');
  }

  const initialBooking = await Booking.findById(bookingId);
  if (!initialBooking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (initialBooking.guestId.toString() !== userId.toString()) {
    throw new ApiError(
      403,
      'You are not authorized to pay for this booking.'
    );
  }

  if (initialBooking.status === 'Cancelled') {
    throw new ApiError(400, 'Cancelled bookings cannot be paid.');
  }

  // Strictly validate amount against server-side booking totalPrice
  if (amount !== undefined && Number(amount) !== initialBooking.totalPrice) {
    throw new ApiError(
      400,
      `Payment amount mismatch. Expected ${initialBooking.totalPrice}, received ${amount}.`
    );
  }

  // Duplicate payment check
  if (initialBooking.paymentStatus === 'Paid') {
    throw new ApiError(
      409,
      'Payment has already been completed for this booking.'
    );
  }

  const existingPaidRecord = await Payment.findOne({
    bookingId: initialBooking._id,
    status: 'Paid',
  });
  if (existingPaidRecord) {
    throw new ApiError(
      409,
      'Duplicate payment blocked: a completed transaction already exists for this booking.'
    );
  }

  // Serialize payment + booking confirmation under the listing's atomic lock
  return withListingBookingLock(initialBooking.listingId, async () => {
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }

    if (booking.status === 'Cancelled') {
      throw new ApiError(400, 'Cancelled bookings cannot be paid.');
    }

    if (booking.paymentStatus === 'Paid') {
      throw new ApiError(
        409,
        'Payment has already been completed for this booking.'
      );
    }

    const paidExists = await Payment.findOne({
      bookingId: booking._id,
      status: 'Paid',
    });
    if (paidExists) {
      throw new ApiError(
        409,
        'Duplicate payment blocked: a completed transaction already exists for this booking.'
      );
    }

    const transactionId = generateMockTransactionId();
    const expectedAmount = booking.totalPrice;

    if (outcome === 'failed') {
      const failedReason =
        paymentMethod === 'upi_simulation'
          ? 'Simulated UPI authorization declined (Demo Mode).'
          : 'Simulated card authorization declined (Demo Mode).';

      const failedPayment = await Payment.create({
        bookingId: booking._id,
        userId,
        transactionId,
        amount: expectedAmount,
        paymentMethod,
        status: 'Failed',
        failureReason: failedReason,
        simulationLabel: 'DEMO_SIMULATED_PAYMENT',
      });

      booking.paymentStatus = 'Failed';
      booking.paymentMethod = paymentMethod;
      booking.transactionId = transactionId;
      // Booking remains Pending (never Confirmed on failed payment)
      booking.status = 'Pending';
      await booking.save();

      await booking.populate([
        {
          path: 'listingId',
          select: 'title location address images pricePerNight hostId',
        },
        { path: 'guestId', select: 'name email profilePicture' },
      ]);

      return {
        approved: false,
        message: failedReason,
        payment: failedPayment,
        booking,
      };
    }

    // Before confirming booking, re-verify dates have not been claimed by another guest
    const conflict = await findOverlappingConfirmedBooking(
      booking.listingId,
      booking.checkIn,
      booking.checkOut,
      booking._id
    );
    if (conflict) {
      throw new ApiError(
        409,
        'Dates are no longer available because another confirmed booking overlaps this stay.'
      );
    }

    const paidAt = new Date();
    const payment = await Payment.create({
      bookingId: booking._id,
      userId,
      transactionId,
      amount: expectedAmount,
      paymentMethod,
      status: 'Paid',
      simulationLabel: 'DEMO_SIMULATED_PAYMENT',
      paidAt,
    });

    booking.paymentStatus = 'Paid';
    booking.paymentMethod = paymentMethod;
    booking.transactionId = transactionId;
    booking.paidAt = paidAt;
    booking.status = 'Confirmed';
    await booking.save();

    await booking.populate([
      {
        path: 'listingId',
        select: 'title location address images pricePerNight hostId',
      },
      { path: 'guestId', select: 'name email profilePicture' },
    ]);

    return {
      approved: true,
      message: 'Simulated payment successful! Your booking is now confirmed.',
      payment,
      booking,
    };
  });
};
