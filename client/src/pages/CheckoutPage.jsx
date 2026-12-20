import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  FlaskConical,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Users,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';
import {
  formatCurrency,
  formatDate,
  getErrorMessage,
  getListingImageUrl,
  handleListingImageError,
} from '../utils/formatters';

const DEMO_CARDS = [
  {
    id: 'visa_demo',
    label: 'Simulated Visa Card',
    masked: 'DEMO •••• 4242',
    network: 'Visa (Mock)',
  },
  {
    id: 'mc_demo',
    label: 'Simulated Mastercard',
    masked: 'DEMO •••• 8888',
    network: 'Mastercard (Mock)',
  },
];

const DEMO_UPIS = [
  { id: 'upi_ok', handle: 'traveler.demo@mockupi', label: 'Primary Demo UPI' },
  { id: 'upi_alt', handle: 'stayscape.test@oksim', label: 'Secondary Demo UPI' },
];

export const CheckoutPage = () => {
  const { bookingId } = useParams();

  const [booking, setBooking] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('card_simulation');
  const [selectedDemoCard, setSelectedDemoCard] = useState(DEMO_CARDS[0].id);
  const [selectedDemoUpi, setSelectedDemoUpi] = useState(DEMO_UPIS[0].handle);
  const [simulatedOutcome, setSimulatedOutcome] = useState('success');

  const [processing, setProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [resultState, setResultState] = useState(null); // { status: 'success' | 'failed', payment, message }
  const [submitError, setSubmitError] = useState('');

  const loadCheckoutData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [bookingRes, paymentsRes] = await Promise.all([
        bookingService.getBookingById(bookingId),
        paymentService.getBookingPayments(bookingId),
      ]);
      setBooking(bookingRes.booking);
      setPayments(paymentsRes.payments || []);

      if (bookingRes.booking?.paymentStatus === 'Paid') {
        const paidTxn = (paymentsRes.payments || []).find(
          (p) => p.status === 'Paid'
        );
        setResultState({
          status: 'success',
          payment: paidTxn || {
            transactionId: bookingRes.booking.transactionId,
            amount: bookingRes.booking.totalPrice,
            paidAt: bookingRes.booking.paidAt,
            paymentMethod: bookingRes.booking.paymentMethod,
          },
          message: 'Payment has already been completed for this booking.',
        });
      }
    } catch (err) {
      setLoadError(
        getErrorMessage(err, 'Unable to load booking checkout details.')
      );
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadCheckoutData();
  }, [loadCheckoutData]);

  const handlePayNow = async (e) => {
    e.preventDefault();
    if (!booking) return;

    setSubmitError('');
    setProcessing(true);
    setProcessingStep('Initializing DEMO / SIMULATED PAYMENT session...');

    try {
      await new Promise((resolve) => setTimeout(resolve, 650));
      setProcessingStep('Verifying simulated authorization & availability...');
      await new Promise((resolve) => setTimeout(resolve, 650));

      const data = await paymentService.processMockPayment({
        bookingId: booking._id,
        paymentMethod,
        outcome: simulatedOutcome,
        amount: booking.totalPrice,
      });

      setBooking(data.booking);
      setResultState({
        status: 'success',
        payment: data.payment,
        message: data.message,
      });
      setPayments((prev) => [data.payment, ...prev]);
    } catch (err) {
      const resData = err?.response?.data;
      if (err?.response?.status === 402 && resData?.payment) {
        if (resData.booking) setBooking(resData.booking);
        setPayments((prev) => [resData.payment, ...prev]);
        setResultState({
          status: 'failed',
          payment: resData.payment,
          message: resData.message || 'Simulated payment was declined.',
        });
      } else {
        setSubmitError(
          getErrorMessage(err, 'Could not process simulated payment.')
        );
      }
    } finally {
      setProcessing(false);
      setProcessingStep('');
    }
  };

  const handleRetry = () => {
    setResultState(null);
    setSubmitError('');
  };

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading simulated checkout..." />;
  }

  if (loadError || !booking) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorAlert
          message={loadError || 'Booking not found.'}
          onRetry={loadCheckoutData}
        />
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-neutral-800 hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Trips
        </Link>
      </div>
    );
  }

  const listing = booking.listingId || {};
  const isCancelled = booking.status === 'Cancelled';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Back link */}
      <Link
        to={listing._id ? `/listings/${listing._id}` : '/dashboard'}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-500 hover:text-neutral-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Property
      </Link>

      {/* Prominent Demo Banner */}
      <div className="mb-8 flex flex-col gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
              DEMO / SIMULATED PAYMENT CHECKOUT
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              This is a simulated educational checkout. Never enter real card
              numbers, CVVs, UPI PINs, or banking credentials — none are
              collected or charged.
            </p>
          </div>
        </div>
        <span className="self-start rounded-full bg-amber-200/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-950 sm:self-auto">
          No Real Charge
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Checkout / Processing / Result */}
        <div className="lg:col-span-7">
          {processing ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white px-6 py-20 text-center shadow-xl">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-brand-light">
                <Loader2 className="h-10 w-10 animate-spin text-brand" />
              </div>
              <h2 className="mt-6 text-xl font-extrabold text-neutral-900">
                Processing Simulated Payment
              </h2>
              <p className="mt-2 text-sm text-neutral-600">{processingStep}</p>
              <p className="mt-4 rounded-full bg-neutral-100 px-3.5 py-1 text-xs font-semibold text-neutral-500">
                DEMO / SIMULATED PAYMENT • Do not close this tab
              </p>
            </div>
          ) : resultState?.status === 'success' ? (
            <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-xl">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    Payment Successful (Demo)
                  </span>
                  <h1 className="mt-1 text-2xl font-extrabold text-neutral-900">
                    Booking Confirmed!
                  </h1>
                </div>
              </div>

              <p className="mt-4 text-sm text-neutral-600">
                {resultState.message}
              </p>

              <div className="mt-6 space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Transaction ID</span>
                  <span className="font-mono text-xs font-bold text-neutral-900">
                    {resultState.payment?.transactionId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Booking Status</span>
                  <span className="font-bold text-emerald-700">
                    {booking.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Payment Method</span>
                  <span className="font-semibold text-neutral-800">
                    {resultState.payment?.paymentMethod === 'upi_simulation'
                      ? 'UPI (Simulation)'
                      : 'Credit/Debit Card (Simulation)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Simulated Amount</span>
                  <span className="font-extrabold text-neutral-900">
                    {formatCurrency(
                      resultState.payment?.amount ?? booking.totalPrice
                    )}
                  </span>
                </div>
                {resultState.payment?.paidAt && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Timestamp</span>
                    <span className="text-xs font-medium text-neutral-700">
                      {new Date(resultState.payment.paidAt).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/dashboard"
                  className="flex-1 rounded-xl bg-brand px-5 py-3 text-center text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
                >
                  View Booking in My Trips
                </Link>
                <Link
                  to="/explore"
                  className="rounded-xl border border-neutral-300 px-5 py-3 text-sm font-bold text-neutral-800 transition hover:bg-neutral-50"
                >
                  Explore More Stays
                </Link>
              </div>
            </div>
          ) : resultState?.status === 'failed' ? (
            <div className="rounded-3xl border border-red-200 bg-white p-8 shadow-xl">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-700">
                  <XCircle className="h-8 w-8" />
                </div>
                <div>
                  <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-red-800">
                    Payment Failed (Demo)
                  </span>
                  <h1 className="mt-1 text-2xl font-extrabold text-neutral-900">
                    Transaction Declined
                  </h1>
                </div>
              </div>

              <p className="mt-4 text-sm text-neutral-700">
                {resultState.message}
              </p>

              <div className="mt-6 space-y-2.5 rounded-2xl border border-red-100 bg-red-50/60 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Attempted Transaction ID</span>
                  <span className="font-mono font-bold text-neutral-900">
                    {resultState.payment?.transactionId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Booking Status</span>
                  <span className="font-bold text-amber-800">
                    {booking.status} (Not confirmed)
                  </span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try Payment Again
                </button>
                <Link
                  to="/dashboard"
                  className="rounded-xl border border-neutral-300 px-5 py-3 text-sm font-bold text-neutral-800 hover:bg-neutral-50"
                >
                  Go to My Trips
                </Link>
              </div>
            </div>
          ) : isCancelled ? (
            <div className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-card">
              <div className="flex items-center gap-3 text-neutral-700">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
                <h2 className="text-lg font-bold">
                  This booking has been cancelled
                </h2>
              </div>
              <p className="mt-2 text-sm text-neutral-600">
                Cancelled bookings cannot be paid. Please create a new
                reservation from the property page.
              </p>
              <Link
                to="/explore"
                className="mt-5 inline-block rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white"
              >
                Explore Stays
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handlePayNow}
              className="space-y-6 rounded-3xl border border-neutral-200 bg-white p-6 shadow-xl sm:p-8"
            >
              <div>
                <h1 className="text-2xl font-extrabold text-neutral-900">
                  Simulated Checkout
                </h1>
                <p className="mt-1 text-sm text-neutral-500">
                  Choose a simulated payment method below to confirm your stay.
                </p>
              </div>

              {/* Payment Method Tabs */}
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-600">
                  Payment Option (Simulation Only)
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card_simulation')}
                    className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                      paymentMethod === 'card_simulation'
                        ? 'border-neutral-900 bg-neutral-900 text-white shadow-sm'
                        : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400'
                    }`}
                  >
                    <CreditCard className="h-5 w-5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold">
                        Credit/Debit Card (Simulation)
                      </p>
                      <p
                        className={`text-[11px] ${
                          paymentMethod === 'card_simulation'
                            ? 'text-neutral-300'
                            : 'text-neutral-500'
                        }`}
                      >
                        Preset mock card • No card input
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi_simulation')}
                    className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                      paymentMethod === 'upi_simulation'
                        ? 'border-neutral-900 bg-neutral-900 text-white shadow-sm'
                        : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400'
                    }`}
                  >
                    <Smartphone className="h-5 w-5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold">UPI (Simulation)</p>
                      <p
                        className={`text-[11px] ${
                          paymentMethod === 'upi_simulation'
                            ? 'text-neutral-300'
                            : 'text-neutral-500'
                        }`}
                      >
                        Mock UPI handle • No PIN required
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Method-specific non-sensitive demo presets */}
              {paymentMethod === 'card_simulation' ? (
                <div className="space-y-2.5 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                  <p className="text-xs font-bold text-neutral-800">
                    Select Simulated Card Profile (No real card numbers collected)
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {DEMO_CARDS.map((card) => (
                      <label
                        key={card.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border bg-white px-3.5 py-3 text-xs transition ${
                          selectedDemoCard === card.id
                            ? 'border-brand ring-1 ring-brand'
                            : 'border-neutral-200'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-neutral-900">
                            {card.label}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-neutral-500">
                            {card.masked}
                          </p>
                        </div>
                        <input
                          type="radio"
                          name="demoCard"
                          checked={selectedDemoCard === card.id}
                          onChange={() => setSelectedDemoCard(card.id)}
                          className="accent-brand"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                  <p className="text-xs font-bold text-neutral-800">
                    Select Simulated UPI Handle (No UPI PIN collected)
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {DEMO_UPIS.map((upi) => (
                      <label
                        key={upi.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border bg-white px-3.5 py-3 text-xs transition ${
                          selectedDemoUpi === upi.handle
                            ? 'border-brand ring-1 ring-brand'
                            : 'border-neutral-200'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-neutral-900">
                            {upi.label}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-neutral-500">
                            {upi.handle}
                          </p>
                        </div>
                        <input
                          type="radio"
                          name="demoUpi"
                          checked={selectedDemoUpi === upi.handle}
                          onChange={() => setSelectedDemoUpi(upi.handle)}
                          className="accent-brand"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Simulation Outcome Selector for Testing */}
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                  Demo Outcome Simulator
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Test both successful confirmation and declined payment handling:
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSimulatedOutcome('success')}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      simulatedOutcome === 'success'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-neutral-200 bg-white text-neutral-700'
                    }`}
                  >
                    Simulate Payment Success
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulatedOutcome('failed')}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      simulatedOutcome === 'failed'
                        ? 'border-red-600 bg-red-50 text-red-800'
                        : 'border-neutral-200 bg-white text-neutral-700'
                    }`}
                  >
                    Simulate Payment Failure
                  </button>
                </div>
              </div>

              {submitError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={processing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 text-sm font-extrabold text-white shadow-md transition hover:bg-brand-dark disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                <span>
                  Pay Now — {formatCurrency(booking.totalPrice)} (Demo)
                </span>
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                <span>
                  Amount & booking ownership are verified strictly on the backend.
                </span>
              </p>
            </form>
          )}

          {/* Attempt History if any */}
          {payments.length > 0 && (
            <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Simulated Transaction History
              </h3>
              <div className="mt-3 space-y-2.5">
                {payments.map((txn) => (
                  <div
                    key={txn._id || txn.transactionId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-neutral-900">
                        {txn.transactionId}
                      </span>
                      <p className="text-[11px] text-neutral-500">
                        {txn.paymentMethod === 'upi_simulation'
                          ? 'UPI (Simulation)'
                          : 'Card (Simulation)'}{' '}
                        • {new Date(txn.createdAt || txn.paidAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-neutral-900">
                        {formatCurrency(txn.amount)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          txn.status === 'Paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {txn.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Booking Summary Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-neutral-200 bg-white p-6 shadow-card">
            <div className="flex gap-4 border-b border-neutral-200 pb-5">
              <img
                src={getListingImageUrl(listing)}
                alt={listing.title}
                onError={handleListingImageError}
                className="h-24 w-28 shrink-0 rounded-2xl object-cover"
              />
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                  Booking Summary
                </span>
                <h2 className="mt-0.5 line-clamp-2 text-base font-bold text-neutral-900">
                  {listing.title || 'Property Reservation'}
                </h2>
                <p className="mt-1 flex items-center gap-1 text-xs text-neutral-500">
                  <MapPin className="h-3.5 w-3.5 text-brand" />
                  <span className="truncate">{listing.location}</span>
                </p>
              </div>
            </div>

            <div className="space-y-3 border-b border-neutral-200 py-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-neutral-600">
                  <Calendar className="h-4 w-4 text-neutral-400" />
                  Dates
                </span>
                <span className="font-semibold text-neutral-900">
                  {formatDate(booking.checkIn)} → {formatDate(booking.checkOut)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-neutral-600">
                  <Users className="h-4 w-4 text-neutral-400" />
                  Guests
                </span>
                <span className="font-semibold text-neutral-900">
                  {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-neutral-600">Booking Status</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    booking.status === 'Confirmed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : booking.status === 'Cancelled'
                      ? 'bg-neutral-200 text-neutral-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {booking.status}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-5 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>
                  {formatCurrency(booking.pricePerNight)} × {booking.nights}{' '}
                  {booking.nights === 1 ? 'night' : 'nights'}
                </span>
                <span>{formatCurrency(booking.totalPrice)}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-3 text-lg font-extrabold text-neutral-900">
                <span>Total Price</span>
                <span>{formatCurrency(booking.totalPrice)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
