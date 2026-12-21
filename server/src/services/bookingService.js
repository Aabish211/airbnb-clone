import { Booking } from '../models/Booking.js';
import { Listing } from '../models/Listing.js';
import { ApiError } from '../utils/ApiError.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const LOCK_LEASE_MS = 5000;
const LOCK_RETRY_ATTEMPTS = 12;
const LOCK_RETRY_DELAY_MS = 100;

export const normalizeToUtcDate = (input) => {
  if (!input) return null;
  const raw = new Date(input);
  if (Number.isNaN(raw.getTime())) return null;
  return new Date(
    Date.UTC(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate())
  );
};

export const getTodayUtc = () => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
};

export const validateAndPriceDates = (listing, checkInInput, checkOutInput, guests) => {
  const checkIn = normalizeToUtcDate(checkInInput);
  const checkOut = normalizeToUtcDate(checkOutInput);

  if (!checkIn || !checkOut) {
    throw new ApiError(400, 'Valid check-in and check-out dates are required.');
  }

  const today = getTodayUtc();
  if (checkIn < today) {
    throw new ApiError(400, 'Check-in date cannot be in the past.');
  }

  if (checkOut <= checkIn) {
    throw new ApiError(400, 'Check-out date must be after check-in date.');
  }

  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / MS_PER_DAY);
  if (nights < 1) {
    throw new ApiError(400, 'Minimum stay is 1 night.');
  }
  if (nights > 90) {
    throw new ApiError(400, 'Maximum stay per booking is 90 nights.');
  }

  const guestCount = Number(guests);
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    throw new ApiError(400, 'Guests must be a whole number of at least 1.');
  }
  if (guestCount > listing.maxGuests) {
    throw new ApiError(
      400,
      `This property accommodates a maximum of ${listing.maxGuests} guests.`
    );
  }

  const pricePerNight = listing.pricePerNight;
  const totalPrice = nights * pricePerNight;

  return {
    checkIn,
    checkOut,
    nights,
    guests: guestCount,
    pricePerNight,
    cleaningFee: 0,
    serviceFee: 0,
    totalPrice,
  };
};

export const findOverlappingConfirmedBooking = async (
  listingId,
  checkIn,
  checkOut,
  excludeBookingId = null
) => {
  const query = {
    listingId,
    status: 'Confirmed',
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }
  return Booking.findOne(query);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const withListingBookingLock = async (listingId, fn) => {
  const lockTokenTime = new Date(Date.now() + LOCK_LEASE_MS);
  let acquired = null;

  for (let attempt = 0; attempt < LOCK_RETRY_ATTEMPTS; attempt += 1) {
    const now = new Date();
    acquired = await Listing.findOneAndUpdate(
      {
        _id: listingId,
        $or: [
          { bookingLockUntil: null },
          { bookingLockUntil: { $exists: false } },
          { bookingLockUntil: { $lte: now } },
        ],
      },
      { $set: { bookingLockUntil: lockTokenTime } },
      { returnDocument: 'after' }
    );

    if (acquired) break;
    await sleep(LOCK_RETRY_DELAY_MS);
  }

  if (!acquired) {
    const exists = await Listing.exists({ _id: listingId });
    if (!exists) {
      throw new ApiError(404, 'Listing not found.');
    }
    throw new ApiError(
      409,
      'Another booking is currently being processed for this property. Please try again.'
    );
  }

  try {
    return await fn(acquired);
  } finally {
    await Listing.updateOne(
      { _id: listingId, bookingLockUntil: lockTokenTime },
      { $set: { bookingLockUntil: null } }
    );
  }
};

export const createBookingSafely = async ({
  guestId,
  listingId,
  checkIn,
  checkOut,
  guests,
  paymentMode = 'test_mode',
  specialRequests = '',
  requestOnly = false,
  awaitingPayment = false,
}) => {
  const listing = await Listing.findById(listingId);
  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  if (listing.hostId.toString() === guestId.toString()) {
    throw new ApiError(400, 'Hosts cannot book their own property.');
  }

  const pricing = validateAndPriceDates(listing, checkIn, checkOut, guests);

  return withListingBookingLock(listingId, async () => {
    const conflict = await findOverlappingConfirmedBooking(
      listingId,
      pricing.checkIn,
      pricing.checkOut
    );

    if (conflict) {
      throw new ApiError(
        409,
        'Selected dates conflict with an existing confirmed booking.'
      );
    }

    const requiresCheckoutPayment =
      Boolean(awaitingPayment) || paymentMode === 'mock_checkout';

    const status = requiresCheckoutPayment
      ? 'Pending'
      : requestOnly || !listing.instantBook
      ? 'Pending'
      : 'Confirmed';

    const paymentStatus =
      paymentMode === 'pay_at_property' ? 'PayAtProperty' : 'Unpaid';
    const paymentMethod =
      paymentMode === 'pay_at_property' ? 'pay_at_property' : 'none';

    const booking = await Booking.create({
      guestId,
      listingId,
      checkIn: pricing.checkIn,
      checkOut: pricing.checkOut,
      guests: pricing.guests,
      nights: pricing.nights,
      pricePerNight: pricing.pricePerNight,
      cleaningFee: pricing.cleaningFee,
      serviceFee: pricing.serviceFee,
      totalPrice: pricing.totalPrice,
      status,
      paymentMode,
      paymentStatus,
      paymentMethod,
      specialRequests,
    });

    return booking.populate([
      {
        path: 'listingId',
        select: 'title location address images pricePerNight hostId coordinates',
      },
      { path: 'guestId', select: 'name email profilePicture' },
    ]);
  });
};

export const getListingAvailability = async (listingId, checkInInput, checkOutInput, guests = 1) => {
  const listing = await Listing.findById(listingId);
  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  const bookedRanges = await Booking.find({
    listingId,
    status: 'Confirmed',
    checkOut: { $gte: getTodayUtc() },
  })
    .select('checkIn checkOut')
    .sort({ checkIn: 1 })
    .lean();

  if (!checkInInput || !checkOutInput) {
    return {
      listingId,
      bookedRanges,
    };
  }

  const pricing = validateAndPriceDates(listing, checkInInput, checkOutInput, guests);
  const conflict = await findOverlappingConfirmedBooking(
    listingId,
    pricing.checkIn,
    pricing.checkOut
  );

  return {
    listingId,
    available: !conflict,
    conflictReason: conflict
      ? 'These dates overlap with an existing confirmed reservation.'
      : null,
    nights: pricing.nights,
    pricePerNight: pricing.pricePerNight,
    totalPrice: pricing.totalPrice,
    bookedRanges,
  };
};
