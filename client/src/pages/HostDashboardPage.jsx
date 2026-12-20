import {
  Building2,
  CalendarCheck,
  Check,
  DollarSign,
  Edit3,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Modal } from '../components/common/Modal';
import { HostListingForm } from '../components/host/HostListingForm';
import { bookingService } from '../services/bookingService';
import { listingService } from '../services/listingService';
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

export const HostDashboardPage = () => {
  const [activeTab, setActiveTab] = useState('listings');
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [savingListing, setSavingListing] = useState(false);

  const loadHostData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listingsRes, bookingsRes] = await Promise.all([
        listingService.getMyListings(),
        bookingService.getHostBookings(),
      ]);
      setListings(listingsRes.listings || []);
      setBookings(bookingsRes.bookings || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load Host Studio data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHostData();
  }, [loadHostData]);

  const metrics = useMemo(() => {
    const totalRevenue = bookings
      .filter((b) => b.status === 'Confirmed')
      .reduce((sum, b) => sum + (b.totalPrice || 0), 0);
    const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
    const ratedListings = listings.filter((l) => l.averageRating > 0);
    const avgRating =
      ratedListings.length > 0
        ? ratedListings.reduce((sum, l) => sum + l.averageRating, 0) /
          ratedListings.length
        : 0;

    return {
      totalListings: listings.length,
      totalRevenue,
      pendingCount,
      confirmedCount: bookings.filter((b) => b.status === 'Confirmed').length,
      avgRating,
    };
  }, [listings, bookings]);

  const handleSaveListing = async (payload) => {
    setSavingListing(true);
    setError('');
    setActionMsg('');
    try {
      if (editingListing) {
        await listingService.updateListing(editingListing._id, payload);
        setActionMsg('Listing updated successfully.');
      } else {
        await listingService.createListing(payload);
        setActionMsg('New listing published!');
      }
      setFormModalOpen(false);
      setEditingListing(null);
      await loadHostData();
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not save property listing.');
      setError(msg);
      throw err;
    } finally {
      setSavingListing(false);
    }
  };

  const handleDeleteListing = async (listingId) => {
    if (
      !window.confirm(
        'Delete this listing permanently? This cannot be undone.'
      )
    ) {
      return;
    }
    setError('');
    setActionMsg('');
    try {
      await listingService.deleteListing(listingId);
      setActionMsg('Listing deleted.');
      await loadHostData();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete listing.'));
    }
  };

  const handleBookingStatus = async (bookingId, status) => {
    setError('');
    setActionMsg('');
    try {
      await bookingService.updateBookingStatus(bookingId, status);
      setActionMsg(
        status === 'Confirmed'
          ? 'Booking request confirmed!'
          : 'Booking cancelled.'
      );
      await loadHostData();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update booking status.'));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900 sm:text-3xl">
            Host Studio
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage your properties, approve reservations, and monitor performance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingListing(null);
            setFormModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Listing</span>
        </button>
      </div>

      {/* KPI Metrics */}
      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-500">
            <span>Active Listings</span>
            <Building2 className="h-4 w-4 text-brand" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-neutral-900">
            {metrics.totalListings}
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-500">
            <span>Confirmed Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-neutral-900">
            {formatCurrency(metrics.totalRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-500">
            <span>Bookings ({metrics.pendingCount} pending)</span>
            <CalendarCheck className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-neutral-900">
            {metrics.confirmedCount}{' '}
            <span className="text-sm font-semibold text-neutral-500">
              confirmed
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-500">
            <span>Average Rating</span>
            <Star className="h-4 w-4 fill-neutral-900 text-neutral-900" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-neutral-900">
            {metrics.avgRating > 0 ? metrics.avgRating.toFixed(2) : 'New'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex gap-2 border-b border-neutral-200 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('listings')}
          className={`rounded-full px-4 py-2 text-xs font-bold transition ${
            activeTab === 'listings'
              ? 'bg-neutral-900 text-white'
              : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
          }`}
        >
          My Properties ({listings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`rounded-full px-4 py-2 text-xs font-bold transition ${
            activeTab === 'bookings'
              ? 'bg-neutral-900 text-white'
              : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
          }`}
        >
          Received Bookings ({bookings.length})
          {metrics.pendingCount > 0 && (
            <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-[10px] text-white">
              {metrics.pendingCount}
            </span>
          )}
        </button>
      </div>

      {error && (
        <div className="mt-5">
          <ErrorAlert message={error} onRetry={loadHostData} />
        </div>
      )}

      {actionMsg && (
        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          {actionMsg}
        </div>
      )}

      {/* Tab Content */}
      <div className="mt-6">
        {loading ? (
          <LoadingSpinner label="Loading Host Studio..." />
        ) : activeTab === 'listings' ? (
          listings.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No properties listed yet"
              description="Publish your first villa, cabin, or apartment to start welcoming guests."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setEditingListing(null);
                    setFormModalOpen(true);
                  }}
                  className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
                >
                  Create your first listing
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {listings.map((item) => (
                <div
                  key={item._id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-card"
                >
                  <Link
                    to={`/listings/${item._id}`}
                    className="relative aspect-[4/3] bg-neutral-100"
                  >
                    <img
                      src={getListingImageUrl(item)}
                      alt={item.title}
                      onError={handleListingImageError}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-neutral-900 shadow-xs">
                      {item.propertyType}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-neutral-500">
                        <span className="truncate font-semibold">
                          {item.location}
                        </span>
                        <span className="flex items-center gap-1 font-bold text-neutral-900">
                          <Star className="h-3.5 w-3.5 fill-neutral-900" />
                          {item.averageRating > 0
                            ? item.averageRating.toFixed(1)
                            : 'New'}
                        </span>
                      </div>
                      <Link
                        to={`/listings/${item._id}`}
                        className="mt-1 block truncate text-base font-bold text-neutral-900 hover:text-brand"
                      >
                        {item.title}
                      </Link>
                      <p className="mt-1 text-sm font-extrabold text-neutral-900">
                        {formatCurrency(item.pricePerNight)}{' '}
                        <span className="text-xs font-normal text-neutral-500">
                          / night
                        </span>
                      </p>

                      {/* Per-listing performance stats */}
                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-neutral-50 p-2.5 text-xs">
                        <div>
                          <span className="text-neutral-500">Bookings: </span>
                          <span className="font-bold text-neutral-900">
                            {item.stats?.confirmedBookings || 0}
                          </span>
                        </div>
                        <div>
                          <span className="text-neutral-500">Revenue: </span>
                          <span className="font-bold text-emerald-700">
                            {formatCurrency(item.stats?.revenue || 0)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-neutral-100 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingListing(item);
                          setFormModalOpen(true);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-neutral-300 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item._id)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No reservations received yet"
            description="When guests book your properties, their stay details and requests will appear here."
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div
                key={booking._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                        STATUS_BADGES[booking.status] || 'bg-neutral-100'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="text-sm font-bold text-neutral-900">
                      {booking.listingId?.title}
                    </span>
                  </div>

                  <p className="text-xs text-neutral-600">
                    Guest:{' '}
                    <span className="font-semibold text-neutral-900">
                      {booking.guestId?.name}
                    </span>{' '}
                    ({booking.guestId?.email}) • {booking.guests}{' '}
                    {booking.guests === 1 ? 'guest' : 'guests'}
                  </p>

                  <p className="text-xs text-neutral-600">
                    Dates: {formatDate(booking.checkIn)} →{' '}
                    {formatDate(booking.checkOut)} ({booking.nights}{' '}
                    {booking.nights === 1 ? 'night' : 'nights'}) •{' '}
                    <span className="font-bold text-neutral-900">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </p>

                  {booking.specialRequests && (
                    <p className="text-xs italic text-neutral-500">
                      Note: &ldquo;{booking.specialRequests}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {booking.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleBookingStatus(booking._id, 'Confirmed')
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {booking.status !== 'Cancelled' &&
                    new Date(booking.checkOut) > new Date() && (
                      <button
                        type="button"
                        onClick={() =>
                          handleBookingStatus(booking._id, 'Cancelled')
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        <X className="h-3.5 w-3.5" />
                        {booking.status === 'Pending' ? 'Decline' : 'Cancel'}
                      </button>
                    )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Property Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingListing(null);
        }}
        title={editingListing ? 'Edit Property Listing' : 'Create New Listing'}
        maxWidth="max-w-3xl"
      >
        <HostListingForm
          initialData={editingListing}
          saving={savingListing}
          onSubmit={handleSaveListing}
          onCancel={() => {
            setFormModalOpen(false);
            setEditingListing(null);
          }}
        />
      </Modal>
    </div>
  );
};
