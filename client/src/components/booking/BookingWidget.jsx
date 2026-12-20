import { CalendarCheck, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import DatePicker from 'react-datepicker';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { bookingService } from '../../services/bookingService';
import { formatCurrency, getErrorMessage, toDateParam } from '../../utils/formatters';
import { StarRating } from '../common/StarRating';

const parseUtcCalendarDate = (input) => {
  if (!input) return null;
  const match = String(input).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate()
  );
};

export const BookingWidget = ({ listing }) => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [checkIn, setCheckIn] = useState(null);
  const [checkOut, setCheckOut] = useState(null);
  const [guests, setGuests] = useState(1);
  const [paymentMode, setPaymentMode] = useState('mock_checkout');
  const [specialRequests, setSpecialRequests] = useState('');

  const [bookedRanges, setBookedRanges] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const isOwnListing =
    user &&
    listing?.hostId &&
    (listing.hostId._id === user._id || listing.hostId === user._id);

  useEffect(() => {
    setCheckIn(null);
    setCheckOut(null);
    setGuests(1);
    setSpecialRequests('');
    setAvailability(null);
    setError('');
    setConfirmedBooking(null);
  }, [listing?._id]);

  useEffect(() => {
    let active = true;
    const loadBookedRanges = async () => {
      try {
        const data = await bookingService.checkAvailability(listing._id);
        if (active && data.bookedRanges) {
          setBookedRanges(data.bookedRanges);
        }
      } catch {
        // Non-blocking
      }
    };
    if (listing?._id) loadBookedRanges();
    return () => {
      active = false;
    };
  }, [listing?._id, confirmedBooking]);

  const excludeDateIntervals = useMemo(
    () =>
      bookedRanges
        .map((range) => {
          const start = parseUtcCalendarDate(range.checkIn);
          const end = parseUtcCalendarDate(range.checkOut);
          if (!start || !end) return null;
          // Check-out day itself can be checked into by next guest, so subtract 1 day from excluded end
          const inclusiveEnd = new Date(
            end.getFullYear(),
            end.getMonth(),
            end.getDate() - 1
          );
          return { start, end: inclusiveEnd >= start ? inclusiveEnd : start };
        })
        .filter(Boolean),
    [bookedRanges]
  );

  useEffect(() => {
    let active = true;
    const verifyDates = async () => {
      if (!checkIn || !checkOut || checkOut <= checkIn) {
        setAvailability(null);
        setError('');
        return;
      }
      setCheckingAvail(true);
      setError('');
      try {
        const data = await bookingService.checkAvailability(listing._id, {
          checkIn: toDateParam(checkIn),
          checkOut: toDateParam(checkOut),
          guests,
        });
        if (active) {
          setAvailability(data);
        }
      } catch (err) {
        if (active) {
          setAvailability(null);
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) setCheckingAvail(false);
      }
    };
    verifyDates();
    return () => {
      active = false;
    };
  }, [listing._id, checkIn, checkOut, guests]);

  const handleReserve = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    if (!checkIn || !checkOut) {
      setError('Please select check-in and check-out dates.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const data = await bookingService.createBooking({
        listingId: listing._id,
        checkIn: toDateParam(checkIn),
        checkOut: toDateParam(checkOut),
        guests,
        paymentMode,
        specialRequests,
        awaitingPayment: paymentMode === 'mock_checkout',
      });

      if (paymentMode === 'mock_checkout') {
        navigate(`/checkout/${data.booking._id}`);
        return;
      }

      setConfirmedBooking(data.booking);
      setCheckIn(null);
      setCheckOut(null);
      setSpecialRequests('');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not complete reservation.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6 shadow-card">
        <div className="flex items-center gap-3 text-emerald-700">
          <CheckCircle2 className="h-7 w-7 shrink-0" />
          <div>
            <h3 className="text-lg font-bold text-neutral-900">
              {confirmedBooking.status === 'Pending'
                ? 'Booking Request Sent!'
                : 'Reservation Confirmed!'}
            </h3>
            <p className="text-xs font-medium text-neutral-600">
              Status: {confirmedBooking.status} • {confirmedBooking.nights} nights
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-4 text-sm ring-1 ring-emerald-200">
          <div className="flex justify-between py-1">
            <span className="text-neutral-500">Total price</span>
            <span className="font-bold text-neutral-900">
              {formatCurrency(confirmedBooking.totalPrice)}
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-neutral-500">Payment mode</span>
            <span className="font-medium text-neutral-700">
              {confirmedBooking.paymentMode === 'test_mode'
                ? 'Test Mode (Demo)'
                : 'Pay at Property'}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <Link
            to="/dashboard"
            className="w-full rounded-xl bg-brand py-3 text-center text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            View in My Trips
          </Link>
          <button
            type="button"
            onClick={() => setConfirmedBooking(null)}
            className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
          >
            Book another stay
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-xl">
      <div className="flex items-baseline justify-between">
        <div>
          <span className="text-2xl font-extrabold text-neutral-900">
            {formatCurrency(listing.pricePerNight)}
          </span>
          <span className="text-sm text-neutral-500"> / night</span>
        </div>
        <StarRating
          value={listing.averageRating}
          count={listing.reviewCount}
        />
      </div>

      <form onSubmit={handleReserve} className="mt-5 space-y-4">
        {/* Date & Guest Box */}
        <div className="rounded-2xl border border-neutral-300 bg-white">
          <div className="grid grid-cols-2 divide-x divide-neutral-300 border-b border-neutral-300">
            <div className="rounded-tl-2xl p-3">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-700">
                Check-in
              </span>
              <DatePicker
                selected={checkIn}
                onChange={(date) => {
                  setError('');
                  setCheckIn(date);
                  if (checkOut && date && checkOut <= date) {
                    setCheckOut(null);
                  }
                }}
                selectsStart
                startDate={checkIn}
                endDate={checkOut}
                minDate={new Date()}
                excludeDateIntervals={excludeDateIntervals}
                placeholderText="Select date"
                dateFormat="MMM d, yyyy"
                popperClassName="z-[1040]"
                className="mt-0.5 w-full bg-transparent text-sm font-medium text-neutral-900 placeholder-neutral-400 focus:outline-none"
              />
            </div>

            <div className="rounded-tr-2xl p-3">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-700">
                Check-out
              </span>
              <DatePicker
                selected={checkOut}
                onChange={(date) => {
                  setError('');
                  setCheckOut(date);
                }}
                selectsEnd
                startDate={checkIn}
                endDate={checkOut}
                minDate={
                  checkIn
                    ? new Date(
                        checkIn.getFullYear(),
                        checkIn.getMonth(),
                        checkIn.getDate() + 1
                      )
                    : new Date()
                }
                excludeDateIntervals={excludeDateIntervals}
                placeholderText="Select date"
                dateFormat="MMM d, yyyy"
                popperClassName="z-[1040]"
                className="mt-0.5 w-full bg-transparent text-sm font-medium text-neutral-900 placeholder-neutral-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-b-2xl p-3">
            <label
              htmlFor="booking-guests"
              className="block text-[10px] font-bold uppercase tracking-wider text-neutral-700"
            >
              Guests (max {listing.maxGuests})
            </label>
            <select
              id="booking-guests"
              value={guests}
              onChange={(e) => {
                setError('');
                setGuests(Number(e.target.value));
              }}
              className="mt-0.5 w-full bg-transparent text-sm font-medium text-neutral-900 focus:outline-none"
            >
              {Array.from({ length: listing.maxGuests }, (_, i) => i + 1).map(
                (num) => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? 'guest' : 'guests'}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        {/* Payment Mode (Transparent Test Mode) */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-neutral-700">
            Reservation Settlement
          </label>
          <select
            value={paymentMode}
            onChange={(e) => {
              setError('');
              setPaymentMode(e.target.value);
            }}
            className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-neutral-800 focus:border-neutral-900 focus:outline-none"
          >
            <option value="mock_checkout">
              Demo Online Checkout (Card / UPI Simulation)
            </option>
            <option value="pay_at_property">Pay at Property on Arrival</option>
          </select>
        </div>

        {/* Special Requests */}
        <div>
          <textarea
            rows={2}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Special requests or arrival time (optional)"
            className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-xs text-neutral-800 placeholder-neutral-400 focus:border-neutral-900 focus:outline-none"
          />
        </div>

        {/* Availability Status Feedback */}
        {checkingAvail && (
          <p className="text-xs font-medium text-neutral-500">
            Checking real-time availability...
          </p>
        )}

        {availability && !availability.available && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {availability.conflictReason}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {isOwnListing ? (
          <div className="flex items-center gap-2 rounded-xl bg-neutral-100 p-3 text-xs font-medium text-neutral-600">
            <Info className="h-4 w-4 shrink-0" />
            <span>You host this property. Manage it from Host Studio.</span>
          </div>
        ) : (
          <button
            type="submit"
            disabled={
              submitting ||
              checkingAvail ||
              (availability && !availability.available)
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>
              {submitting
                ? 'Processing...'
                : !isAuthenticated
                ? 'Log in to Reserve'
                : paymentMode === 'mock_checkout'
                ? 'Proceed to Simulated Checkout'
                : listing.instantBook
                ? 'Reserve Stay'
                : 'Request to Book'}
            </span>
          </button>
        )}

        {/* Price Breakdown */}
        {availability?.available && (
          <div className="space-y-2.5 border-t border-neutral-200 pt-4 text-sm">
            <div className="flex justify-between text-neutral-600">
              <span>
                {formatCurrency(availability.pricePerNight)} ×{' '}
                {availability.nights}{' '}
                {availability.nights === 1 ? 'night' : 'nights'}
              </span>
              <span>{formatCurrency(availability.totalPrice)}</span>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-2.5 text-base font-extrabold text-neutral-900">
              <span>Total</span>
              <span>{formatCurrency(availability.totalPrice)}</span>
            </div>
          </div>
        )}

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
          <ShieldCheck className="h-3.5 w-3.5 text-brand" />
          <span>
            {listing.instantBook
              ? 'Instant confirmation with conflict protection'
              : 'Host reviews and confirms within 24 hours'}
          </span>
        </p>
      </form>
    </div>
  );
};
