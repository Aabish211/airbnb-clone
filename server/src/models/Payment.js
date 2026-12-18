import mongoose from 'mongoose';

export const PAYMENT_METHODS = ['card_simulation', 'upi_simulation'];
export const PAYMENT_RECORD_STATUSES = ['Pending', 'Paid', 'Failed'];

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking ID is required'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    transactionId: {
      type: String,
      required: [true, 'Transaction ID is required'],
      unique: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [1, 'Amount must be positive'],
    },
    paymentMethod: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: {
        values: PAYMENT_METHODS,
        message: 'Payment method must be card_simulation or upi_simulation',
      },
    },
    status: {
      type: String,
      required: [true, 'Payment status is required'],
      enum: {
        values: PAYMENT_RECORD_STATUSES,
        message: 'Status must be Pending, Paid, or Failed',
      },
    },
    failureReason: {
      type: String,
      trim: true,
      default: '',
    },
    simulationLabel: {
      type: String,
      trim: true,
      default: 'DEMO_SIMULATED_PAYMENT',
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Database-level safeguard preventing more than one Paid transaction per booking
paymentSchema.index(
  { bookingId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'Paid' },
  }
);
paymentSchema.index({ userId: 1, createdAt: -1 });

export const Payment = mongoose.model('Payment', paymentSchema);
