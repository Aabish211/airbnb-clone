import {
  ArrowLeft,
  Bath,
  BedDouble,
  Check,
  Images,
  MapPin,
  Shield,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookingWidget } from '../components/booking/BookingWidget';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Modal } from '../components/common/Modal';
import { StarRating } from '../components/common/StarRating';
import { ListingMap } from '../components/listings/ListingMap';
import { ReviewForm } from '../components/reviews/ReviewForm';
import { ReviewList } from '../components/reviews/ReviewList';
import { useAuth } from '../hooks/useAuth';
import { listingService } from '../services/listingService';
import { reviewService } from '../services/reviewService';
import { FALLBACK_PROPERTY_IMAGE } from '../utils/constants';
import { formatDate, getErrorMessage } from '../utils/formatters';

export const ListingDetailPage = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [listing, setListing] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [eligibility, setEligibility] = useState({
    eligible: false,
    eligibleBookings: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState(null);

  const loadProperty = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const requests = [
        listingService.getListingById(id),
        reviewService.getListingReviews(id),
      ];
      if (isAuthenticated) {
        requests.push(reviewService.checkEligibility(id));
      }

      const [listingRes, reviewsRes, eligRes] = await Promise.all(requests);
      setListing(listingRes.listing);
      setReviews(reviewsRes.reviews || []);
      if (eligRes) {
        setEligibility({
          eligible: Boolean(eligRes.eligible),
          eligibleBookings: eligRes.eligibleBookings || [],
        });
      } else {
        setEligibility({ eligible: false, eligibleBookings: [] });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load property details.'));
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    loadProperty();
  }, [loadProperty]);

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await reviewService.deleteReview(reviewId);
      await loadProperty();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete review.'));
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading property details..." />;
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorAlert
          message={error || 'Property listing not found.'}
          onRetry={loadProperty}
        />
        <Link
          to="/explore"
          className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-neutral-800 hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to explore
        </Link>
      </div>
    );
  }

  const images =
    listing.images?.length > 0
      ? listing.images.map((i) => (typeof i === 'string' ? i : i.url))
      : [FALLBACK_PROPERTY_IMAGE];

  const host = listing.hostId || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <Link
        to="/explore"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-500 hover:text-neutral-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Stays
      </Link>

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">
            {listing.propertyType}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
            {listing.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-neutral-600">
            <StarRating
              value={listing.averageRating}
              count={listing.reviewCount}
            />
            <span className="flex items-center gap-1 font-medium">
              <MapPin className="h-4 w-4 text-brand" />
              {listing.location}
            </span>
          </div>
        </div>
      </div>

      {/* Photo Gallery */}
      <div className="relative mt-6 grid grid-cols-1 gap-3 overflow-hidden rounded-3xl md:grid-cols-4 md:grid-rows-2 md:h-[440px]">
        <div
          className={`relative overflow-hidden bg-neutral-100 ${
            images.length > 1 ? 'md:col-span-2 md:row-span-2' : 'md:col-span-4 md:row-span-2'
          }`}
        >
          <img
            src={images[0]}
            alt={listing.title}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
            }}
            className="h-full w-full cursor-pointer object-cover transition duration-500 hover:scale-105"
            onClick={() => setGalleryOpen(true)}
          />
        </div>

        {images.slice(1, 5).map((imgUrl, idx) => (
          <div
            key={`${imgUrl}-${idx}`}
            className="hidden overflow-hidden bg-neutral-100 md:block"
          >
            <img
              src={imgUrl}
              alt={`${listing.title} photo ${idx + 2}`}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
              }}
              className="h-full w-full cursor-pointer object-cover transition duration-500 hover:scale-105"
              onClick={() => setGalleryOpen(true)}
            />
          </div>
        ))}

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white/95 px-4 py-2 text-xs font-bold text-neutral-900 shadow-md backdrop-blur-xs transition hover:bg-white"
          >
            <Images className="h-4 w-4" />
            Show all {images.length} photos
          </button>
        )}
      </div>

      {/* Main Content + Booking Sidebar */}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7 xl:col-span-8">
          {/* Host & Key Facts */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-6">
            <div>
              <h2 className="text-xl font-bold text-neutral-900">
                Hosted by {host.name || 'StayScape Host'}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-neutral-600">
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-neutral-500" />
                  {listing.maxGuests} guests
                </span>
                <span className="flex items-center gap-1.5">
                  <BedDouble className="h-4 w-4 text-neutral-500" />
                  {listing.bedrooms}{' '}
                  {listing.bedrooms === 1 ? 'bedroom' : 'bedrooms'}
                </span>
                <span className="flex items-center gap-1.5">
                  <Bath className="h-4 w-4 text-neutral-500" />
                  {listing.bathrooms}{' '}
                  {listing.bathrooms === 1 ? 'bath' : 'baths'}
                </span>
              </div>
            </div>

            {host.profilePicture ? (
              <img
                src={host.profilePicture}
                alt={host.name}
                className="h-14 w-14 rounded-full object-cover ring-2 ring-neutral-100"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-900 text-lg font-bold text-white">
                {(host.name || 'H').charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="border-b border-neutral-200 pb-8">
            <h3 className="text-lg font-bold text-neutral-900">
              About this space
            </h3>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-neutral-700">
              {listing.description}
            </p>
            {host.bio && (
              <div className="mt-5 rounded-2xl bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600">
                <span className="font-bold text-neutral-900">
                  About {host.name}:{' '}
                </span>
                {host.bio}{' '}
                {host.createdAt && (
                  <span className="text-neutral-400">
                    • Hosting since {formatDate(host.createdAt, { month: 'short', year: 'numeric' })}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Amenities */}
          {listing.amenities?.length > 0 && (
            <div className="border-b border-neutral-200 pb-8">
              <h3 className="text-lg font-bold text-neutral-900">
                What this place offers
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {listing.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center gap-2.5 rounded-xl border border-neutral-200/80 bg-neutral-50/50 px-3.5 py-2.5 text-sm font-medium text-neutral-800"
                  >
                    <Check className="h-4 w-4 shrink-0 text-brand" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Approximate Map Location */}
          <div className="border-b border-neutral-200 pb-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">
                  Where you&apos;ll be
                </h3>
                <p className="text-sm text-neutral-500">
                  {listing.location} • Approximate neighborhood shown for privacy
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500">
                <Shield className="h-3.5 w-3.5 text-brand" />
                Exact address shared after confirmation
              </span>
            </div>
            <ListingMap singleListing={listing} heightClass="h-[340px]" />
          </div>

          {/* Reviews */}
          <ReviewList
            reviews={reviews}
            averageRating={listing.averageRating}
            reviewCount={listing.reviewCount}
            canWriteReview={eligibility.eligible}
            onWriteReview={() => {
              setEditingReview(null);
              setReviewModalOpen(true);
            }}
            onEditReview={(rev) => {
              setEditingReview(rev);
              setReviewModalOpen(true);
            }}
            onDeleteReview={handleDeleteReview}
          />
        </div>

        {/* Sticky Booking Widget */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-24">
            <BookingWidget listing={listing} />
          </div>
        </div>
      </div>

      {/* All Photos Modal */}
      <Modal
        isOpen={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        title={`Photos — ${listing.title}`}
        maxWidth="max-w-4xl"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {images.map((url, idx) => (
            <img
              key={`${url}-${idx}`}
              src={url}
              alt={`${listing.title} gallery ${idx + 1}`}
              className="aspect-[4/3] w-full rounded-2xl object-cover"
            />
          ))}
        </div>
      </Modal>

      {/* Write / Edit Review Modal */}
      <Modal
        isOpen={reviewModalOpen}
        onClose={() => {
          setReviewModalOpen(false);
          setEditingReview(null);
        }}
        title={editingReview ? 'Edit Your Review' : 'Write a Review'}
        maxWidth="max-w-lg"
      >
        <ReviewForm
          eligibleBookings={eligibility.eligibleBookings}
          existingReview={
            editingReview
              ? { ...editingReview, listingId: { title: listing.title } }
              : null
          }
          onCancel={() => {
            setReviewModalOpen(false);
            setEditingReview(null);
          }}
          onSuccess={async () => {
            setReviewModalOpen(false);
            setEditingReview(null);
            await loadProperty();
          }}
        />
      </Modal>
    </div>
  );
};
