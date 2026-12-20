import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  FlaskConical,
  MapPin,
  MessageSquarePlus,
  Star,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Modal } from '../components/common/Modal';
import { ReviewForm } from '../components/reviews/ReviewForm';
import { useAuth } from '../hooks/useAuth';
import { bookingService } from '../services/bookingService';
import { reviewService } from '../services/reviewService';
import {
  formatCurrency,
  formatDate,
  getErrorMessage,
  getListingImageUrl,
  handleListingImageError,
} from '../utils/formatters';

const STATUS_BADGES = {
  Confirmed: 'bg-emerald-100 text-emerald-800',
  Pending: 'bg-amber-100 text-amber-800',
  Cancelled: 'bg-neutral-200 text-neutral-700',
};

const PAYMENT_BADGES = {
  Paid: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  Unpaid: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  Failed: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  PayAtProperty: 'bg-neutral-100 text-neutral-700 ring-1 ring-neutral-200',
};

export const GuestDashboardPage = () => {
  const { user, updateProfile, becomeHost, isHost } = useAuth();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [reviewBooking, setReviewBooking] = useState(null);
  const [editingReview, setEditingReview] = useState(null);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    profilePicture: user?.profilePicture || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [upgradingHost, setUpgradingHost] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bookingsRes, reviewsRes] = await Promise.all([
        bookingService.getMyBookings(),
        reviewService.getMyReviews(),
      ]);
      setBookings(bookingsRes.bookings || []);
      setMyReviews(reviewsRes.reviews || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        bio: user.bio || '',
        profilePicture: user.profilePicture || '',
      });
    }
  }, [user]);

  const now = new Date();
  const { upcoming, past, cancelled } = useMemo(() => {
    const referenceDate = new Date();
    const up = [];
    const pa = [];
    const ca = [];
    bookings.forEach((b) => {
      if (b.status === 'Cancelled') {
        ca.push(b);
      } else if (new Date(b.checkOut) > referenceDate) {
        up.push(b);
      } else {
        pa.push(b);
      }
    });
    return { upcoming: up, past: pa, cancelled: ca };
  }, [bookings]);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this reservation?')) {
      return;
    }
    setError('');
    setActionMsg('');
    try {
      await bookingService.cancelBooking(bookingId, 'Cancelled by guest');
      setActionMsg('Reservation cancelled successfully.');
      await loadDashboard();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not cancel booking.'));
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Delete this review permanently?')) {
      return;
    }
    setError('');
    setActionMsg('');
    try {
      await reviewService.deleteReview(reviewId);
      setActionMsg('Review deleted.');
      await loadDashboard();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete review.'));
    }
  };

  const handleDevCompleteBooking = async (bookingId) => {
    setError('');
    setActionMsg('');
    try {
      const res = await bookingService.devCompleteBooking(bookingId);
      setActionMsg(
        res.message ||
          'DEV ONLY: Stay marked as completed. Check Completed Stays to write a review.'
      );
      await loadDashboard();
      setActiveTab('past');
    } catch (err) {
      setError(
        getErrorMessage(err, 'Could not simulate booking completion.')
      );
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setError('');
    setActionMsg('');
    try {
      await updateProfile(profileForm);
      setActionMsg('Profile updated successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleBecomeHost = async () => {
    if (upgradingHost) return;
    setUpgradingHost(true);
    setError('');
    setActionMsg('');
    try {
      await becomeHost();
      setActionMsg(
        'Your account has been upgraded to Host! You can now open Host Studio.'
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Could not upgrade account to Host.'));
    } finally {
      setUpgradingHost(false);
    }
  };

  const displayedBookings =
    activeTab === 'upcoming'
      ? upcoming
      : activeTab === 'past'
      ? past
      : cancelled;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900 sm:text-3xl">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage your upcoming stays, completed trip reviews, and account profile.
          </p>
        </div>

        {!isHost ? (
          <button
            type="button"
            onClick={handleBecomeHost}
            disabled={upgradingHost}
            className="rounded-xl border border-neutral-900 px-4 py-2.5 text-xs font-bold text-neutral-900 transition hover:bg-neutral-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {upgradingHost ? 'Upgrading...' : 'Upgrade to Host Account'}
          </button>
        ) : (
          <Link
            to="/host"
            className="rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-neutral-800"
          >
            Go to Host Studio →
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-neutral-200 pb-4">
        {[
          { id: 'upcoming', label: `Upcoming (${upcoming.length})` },
          { id: 'past', label: `Completed Stays (${past.length})` },
          { id: 'cancelled', label: `Cancelled (${cancelled.length})` },
          { id: 'reviews', label: `My Reviews (${myReviews.length})` },
          { id: 'profile', label: 'Profile Settings' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              activeTab === tab.id
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-5">
          <ErrorAlert message={error} onRetry={loadDashboard} />
        </div>
      )}

      {actionMsg && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Tab Content */}
      <div className="mt-6">
        {loading ? (
          <LoadingSpinner label="Loading your trips..." />
        ) : activeTab === 'profile' ? (
          <form
            onSubmit={handleProfileSave}
            className="max-w-xl space-y-4 rounded-3xl border border-neutral-200 bg-white p-6 shadow-xs"
          >
            <div className="flex items-center gap-2 text-base font-bold text-neutral-900">
              <UserCheck className="h-5 w-5 text-brand" />
              <span>Account Information</span>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
                Full Name
              </label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, name: e.target.value })
                }
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
                Phone Number
              </label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, phone: e.target.value })
                }
                placeholder="+1 (555) 000-0000"
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
                Profile Avatar URL
              </label>
              <input
                type="url"
                value={profileForm.profilePicture}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    profilePicture: e.target.value,
                  })
                }
                placeholder="https://..."
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
                Bio
              </label>
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bio: e.target.value })
                }
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        ) : activeTab === 'reviews' ? (
          myReviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="No reviews submitted yet"
              description="Once you complete a stay, you can rate and review the property from Completed Stays."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {myReviews.map((review) => (
                <div
                  key={review._id}
                  className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      to={`/listings/${review.listingId?._id}`}
                      className="font-bold text-neutral-900 hover:text-brand"
                    >
                      {review.listingId?.title || 'Property'}
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-bold">
                        <Star className="h-3.5 w-3.5 fill-brand text-brand" />
                        {review.rating}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingReview(review)}
                        aria-label="Edit review"
                        className="rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(review._id)}
                        aria-label="Delete review"
                        className="rounded-full p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {formatDate(review.createdAt)}
                  </p>
                  <p className="mt-3 text-sm text-neutral-700">
                    {review.comment}
                  </p>
                  {review.images?.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {review.images.map((img, idx) => (
                        <img
                          key={`${img.url}-${idx}`}
                          src={typeof img === 'string' ? img : img.url}
                          alt={`Review attachment ${idx + 1}`}
                          onError={handleListingImageError}
                          className="aspect-square w-full rounded-xl object-cover"
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : displayedBookings.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title={`No ${activeTab} bookings`}
            description="Explore curated stays worldwide and reserve your next getaway."
            action={
              <Link
                to="/explore"
                className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
              >
                Explore Stays
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {displayedBookings.map((booking) => {
              const listing = booking.listingId || {};
              const canPay =
                booking.status === 'Pending' &&
                booking.paymentMode !== 'pay_at_property' &&
                booking.paymentStatus !== 'Paid' &&
                new Date(booking.checkOut) > now;
              const canCancel =
                booking.status !== 'Cancelled' &&
                new Date(booking.checkOut) > now;
              const canReview =
                booking.status === 'Confirmed' &&
                new Date(booking.checkOut) <= now &&
                !booking.review;

              return (
                <div
                  key={booking._id}
                  className="flex flex-col gap-5 rounded-3xl border border-neutral-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                >
                  <Link
                    to={`/listings/${listing._id}`}
                    className="h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-neutral-100 sm:w-52"
                  >
                    <img
                      src={getListingImageUrl(listing)}
                      alt={listing.title}
                      onError={handleListingImageError}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            STATUS_BADGES[booking.status] || 'bg-neutral-100'
                          }`}
                        >
                          {booking.status}
                        </span>
                        {booking.paymentStatus && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              PAYMENT_BADGES[booking.paymentStatus] ||
                              'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {booking.paymentStatus === 'PayAtProperty'
                              ? 'Pay at Property'
                              : `Payment: ${booking.paymentStatus}`}
                          </span>
                        )}
                      </div>
                      <span className="text-base font-extrabold text-neutral-900">
                        {formatCurrency(booking.totalPrice)}
                      </span>
                    </div>

                    <Link
                      to={`/listings/${listing._id}`}
                      className="block truncate text-lg font-bold text-neutral-900 hover:text-brand"
                    >
                      {listing.title || 'Property'}
                    </Link>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-brand" />
                        {listing.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-neutral-400" />
                        {formatDate(booking.checkIn)} →{' '}
                        {formatDate(booking.checkOut)} ({booking.nights}{' '}
                        {booking.nights === 1 ? 'night' : 'nights'})
                      </span>
                      <span>
                        {booking.guests}{' '}
                        {booking.guests === 1 ? 'guest' : 'guests'}
                      </span>
                    </div>

                    {booking.transactionId && (
                      <p className="font-mono text-[11px] text-neutral-500">
                        Transaction ID: {booking.transactionId}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {canPay && (
                        <Link
                          to={`/checkout/${booking._id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Complete Payment
                        </Link>
                      )}

                      {import.meta.env.DEV &&
                        booking.status === 'Confirmed' &&
                        new Date(booking.checkOut) > now && (
                          <button
                            type="button"
                            onClick={() => handleDevCompleteBooking(booking._id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
                          >
                            <FlaskConical className="h-3.5 w-3.5" />
                            [DEV] Simulate Completed Stay
                          </button>
                        )}

                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(booking._id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel Booking
                        </button>
                      )}

                      {canReview && (
                        <button
                          type="button"
                          onClick={() => setReviewBooking(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          Write a Review
                        </button>
                      )}

                      {booking.review && (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-neutral-700">
                          <Star className="h-3.5 w-3.5 fill-neutral-800 text-neutral-800" />
                          Reviewed ({booking.review.rating}/5)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Review Modal */}
      <Modal
        isOpen={Boolean(reviewBooking || editingReview)}
        onClose={() => {
          setReviewBooking(null);
          setEditingReview(null);
        }}
        title={editingReview ? 'Edit your review' : 'Review your completed stay'}
        maxWidth="max-w-lg"
      >
        {(reviewBooking || editingReview) && (
          <ReviewForm
            booking={reviewBooking}
            existingReview={editingReview}
            onCancel={() => {
              setReviewBooking(null);
              setEditingReview(null);
            }}
            onSuccess={async () => {
              const wasEdit = Boolean(editingReview);
              setReviewBooking(null);
              setEditingReview(null);
              setActionMsg(
                wasEdit
                  ? 'Your review has been updated!'
                  : 'Your review has been published!'
              );
              await loadDashboard();
            }}
          />
        )}
      </Modal>
    </div>
  );
};
