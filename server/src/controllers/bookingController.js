import { Booking } from '../models/Booking.js';
import { Listing } from '../models/Listing.js';
import { Review } from '../models/Review.js';
import { env } from '../config/env.js';
import {
  createBookingSafely,
  findOverlappingConfirmedBooking,
  getListingAvailability,
  withListingBookingLock,
} from '../services/bookingService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const checkAvailability = asyncHandler(async (req, res) => {
  const { listingId } = req.params;
  const { checkIn, checkOut, guests } = req.query;

  const result = await getListingAvailability(listingId, checkIn, checkOut, guests);
  res.status(200).json({
    success: true,
    ...result,
  });
});

export const createBooking = asyncHandler(async (req, res) => {
  const {
    listingId,
    checkIn,
    checkOut,
    guests,
    paymentMode,
    specialRequests,
    requestOnly,
    awaitingPayment,
  } = req.body;

  if (!listingId || !checkIn || !checkOut || !guests) {
    throw new ApiError(
      400,
      'Listing ID, check-in date, check-out date, and guests are required.'
    );
  }

  const booking = await createBookingSafely({
    guestId: req.user._id,
    listingId,
    checkIn,
    checkOut,
    guests,
    paymentMode,
    specialRequests,
    requestOnly,
    awaitingPayment,
  });

  res.status(201).json({
    success: true,
    message:
      booking.status === 'Pending'
        ? 'Booking request submitted and awaiting host confirmation.'
        : 'Booking confirmed! Enjoy your stay.',
    booking,
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ guestId: req.user._id })
    .populate({
      path: 'listingId',
      select: 'title location address images pricePerNight hostId averageRating',
      populate: { path: 'hostId', select: 'name profilePicture' },
    })
    .sort({ checkIn: -1 })
    .lean();

  const bookingIds = bookings.map((b) => b._id);
  const reviews = await Review.find({ bookingId: { $in: bookingIds } })
    .select('bookingId rating comment createdAt')
    .lean();
  const reviewByBookingId = new Map(
    reviews.map((r) => [r.bookingId.toString(), r])
  );

  const enriched = bookings.map((b) => ({
    ...b,
    review: reviewByBookingId.get(b._id.toString()) || null,
  }));

  res.status(200).json({
    success: true,
    count: enriched.length,
    bookings: enriched,
  });
});

export const getHostBookings = asyncHandler(async (req, res) => {
  const hostListings = await Listing.find({ hostId: req.user._id })
    .select('_id')
    .lean();
  const listingIds = hostListings.map((l) => l._id);

  const bookings = await Booking.find({ listingId: { $in: listingIds } })
    .populate('listingId', 'title location images pricePerNight')
    .populate('guestId', 'name email profilePicture phone')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: bookings.length,
    bookings,
  });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('listingId', 'title location address images pricePerNight hostId')
    .populate('guestId', 'name email profilePicture');

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isGuest = booking.guestId._id.toString() === req.user._id.toString();
  const isHost =
    booking.listingId?.hostId?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isGuest && !isHost && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to view this booking.');
  }

  res.status(200).json({
    success: true,
    booking,
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(
    'listingId',
    'hostId title'
  );

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isGuest = booking.guestId.toString() === req.user._id.toString();
  const isHost =
    booking.listingId?.hostId?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isGuest && !isHost && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to cancel this booking.');
  }

  if (booking.status === 'Cancelled') {
    throw new ApiError(400, 'This booking is already cancelled.');
  }

  if (new Date(booking.checkOut) <= new Date() && !isAdmin) {
    throw new ApiError(400, 'Completed stays cannot be cancelled.');
  }

  booking.status = 'Cancelled';
  booking.cancelledAt = new Date();
  booking.cancellationReason = req.body?.reason
    ? String(req.body.reason).trim()
    : isHost
    ? 'Cancelled by host'
    : 'Cancelled by guest';

  await booking.save();

  res.status(200).json({
    success: true,
    message: 'Booking cancelled successfully.',
    booking,
  });
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  if (!['Confirmed', 'Cancelled'].includes(status)) {
    throw new ApiError(400, 'Status must be Confirmed or Cancelled.');
  }

  const booking = await Booking.findById(req.params.id).populate(
    'listingId',
    'hostId title'
  );

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isHost =
    booking.listingId?.hostId?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isHost && !isAdmin) {
    throw new ApiError(
      403,
      'Only the property host can confirm or decline booking requests.'
    );
  }

  if (status === 'Cancelled') {
    if (booking.status === 'Cancelled') {
      throw new ApiError(400, 'Booking is already cancelled.');
    }
    booking.status = 'Cancelled';
    booking.cancelledAt = new Date();
    booking.cancellationReason = reason || 'Declined by host';
    await booking.save();

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled.',
      booking,
    });
  }

  // Confirming a pending booking requires checking for payment & date conflicts atomically
  if (
    booking.paymentMode === 'mock_checkout' &&
    booking.paymentStatus !== 'Paid'
  ) {
    throw new ApiError(
      400,
      'Cannot confirm booking until simulated checkout payment is completed.'
    );
  }

  if (booking.status === 'Confirmed') {
    return res.status(200).json({
      success: true,
      message: 'Booking is already confirmed.',
      booking,
    });
  }

  const updated = await withListingBookingLock(booking.listingId._id, async () => {
    const conflict = await findOverlappingConfirmedBooking(
      booking.listingId._id,
      booking.checkIn,
      booking.checkOut,
      booking._id
    );

    if (conflict) {
      throw new ApiError(
        409,
        'Cannot confirm: dates now conflict with another confirmed booking.'
      );
    }

    booking.status = 'Confirmed';
    await booking.save();
    return booking;
  });

  res.status(200).json({
    success: true,
    message: 'Booking confirmed successfully.',
    booking: updated,
  });
});

export const simulateBookingCompletion = asyncHandler(async (req, res) => {
  if (process.env.NODE_ENV === 'production' || env.nodeEnv === 'production') {
    throw new ApiError(
      403,
      'Development booking completion simulation is disabled in production.'
    );
  }

  const booking = await Booking.findById(req.params.id).populate(
    'listingId',
    'hostId title'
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
      'You are not authorized to modify this booking.'
    );
  }

  if (booking.status === 'Cancelled') {
    throw new ApiError(400, 'Cancelled bookings cannot be marked completed.');
  }

  if (booking.status !== 'Confirmed') {
    throw new ApiError(
      400,
      'Only Confirmed bookings can be simulated as completed. Complete payment or confirm the booking first.'
    );
  }

  const dayMs = 24 * 60 * 60 * 1000;
  const now = new Date();
  const pastCheckOut = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - dayMs
  );
  const pastCheckIn = new Date(
    pastCheckOut.getTime() - booking.nights * dayMs
  );

  booking.checkIn = pastCheckIn;
  booking.checkOut = pastCheckOut;
  await booking.save();

  res.status(200).json({
    success: true,
    simulated: true,
    message:
      'DEV ONLY: Booking check-out moved to yesterday so you can test review submission.',
    booking,
  });
});
