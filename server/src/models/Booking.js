import mongoose from 'mongoose';

export const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Cancelled'];
export const BOOKING_PAYMENT_STATUSES = [
  'Unpaid',
  'Paid',
  'Failed',
  'PayAtProperty',
];

const bookingSchema = new mongoose.Schema(
  {
    guestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Guest ID is required'],
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Listing ID is required'],
      index: true,
    },
    checkIn: {
      type: Date,
      required: [true, 'Check-in date is required'],
    },
    checkOut: {
      type: Date,
      required: [true, 'Check-out date is required'],
    },
    guests: {
      type: Number,
      required: [true, 'Number of guests is required'],
      min: [1, 'At least 1 guest is required'],
    },
    nights: {
      type: Number,
      required: [true, 'Number of nights is required'],
      min: [1, 'Stay must be at least 1 night'],
    },
    pricePerNight: {
      type: Number,
      required: true,
      min: 1,
    },
    cleaningFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    serviceFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [1, 'Total price must be positive'],
    },
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: 'Status must be Pending, Confirmed, or Cancelled',
      },
      default: 'Confirmed',
    },
    paymentMode: {
      type: String,
      enum: ['mock_checkout', 'test_mode', 'pay_at_property'],
      default: 'test_mode',
    },
    paymentStatus: {
      type: String,
      enum: {
        values: BOOKING_PAYMENT_STATUSES,
        message: 'Invalid booking payment status',
      },
      default: 'Unpaid',
    },
    paymentMethod: {
      type: String,
      enum: ['card_simulation', 'upi_simulation', 'pay_at_property', 'none'],
      default: 'none',
    },
    transactionId: {
      type: String,
      trim: true,
      default: '',
    },
    paidAt: {
      type: Date,
      default: null,
    },
    specialRequests: {
      type: String,
      trim: true,
      maxlength: [500, 'Special requests cannot exceed 500 characters'],
      default: '',
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [300, 'Cancellation reason cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ listingId: 1, status: 1, checkIn: 1, checkOut: 1 });
bookingSchema.index({ guestId: 1, createdAt: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);
