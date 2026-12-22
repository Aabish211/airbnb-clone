import { ImagePlus, Loader2, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { reviewService } from '../../services/reviewService';
import { uploadService } from '../../services/uploadService';
import { formatDate, getErrorMessage } from '../../utils/formatters';

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
];
const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024;
const MAX_REVIEW_IMAGES = 6;

export const ReviewForm = ({
  booking = null,
  eligibleBookings = [],
  existingReview = null,
  onSuccess,
  onCancel,
}) => {
  const isEditing = Boolean(existingReview);
  const initialBookingId =
    booking?._id ||
    eligibleBookings[0]?._id ||
    existingReview?.bookingId ||
    '';

  const [selectedBookingId, setSelectedBookingId] = useState(initialBookingId);
  const [rating, setRating] = useState(existingReview?.rating || 5);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState(existingReview?.comment || '');
  const [images, setImages] = useState(existingReview?.images || []);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setError('');

    if (images.length + files.length > MAX_REVIEW_IMAGES) {
      setError(`You can attach up to ${MAX_REVIEW_IMAGES} photos per review.`);
      return;
    }

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setError('Only JPEG, PNG, WebP, and AVIF images are allowed.');
        return;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        setError('Each uploaded photo must be 4 MB or smaller.');
        return;
      }
    }

    setUploading(true);
    try {
      await uploadService.uploadImages(files, 'reviews', {
        onImageUploaded: (uploadedBatch) => {
          setImages((prev) => [...prev, ...uploadedBatch]);
        },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to upload review photos.'));
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = (indexToRemove) => {
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmed = comment.trim();
    if (trimmed.length < 5) {
      setError('Please write at least 5 characters about your stay.');
      return;
    }

    if (!isEditing && !selectedBookingId) {
      setError('Please select a completed booking to review.');
      return;
    }

    setSubmitting(true);
    try {
      const data = isEditing
        ? await reviewService.updateReview(existingReview._id, {
            rating,
            comment: trimmed,
            images,
          })
        : await reviewService.createReview({
            bookingId: selectedBookingId,
            rating,
            comment: trimmed,
            images,
          });
      onSuccess(data.review);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const targetTitle =
    booking?.listingId?.title ||
    eligibleBookings[0]?.listingId?.title ||
    existingReview?.listingId?.title ||
    'this property';

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <p className="text-sm font-semibold text-neutral-700">
          {isEditing ? 'Editing review for ' : 'Reviewing '}
          <span className="font-bold text-neutral-900">{targetTitle}</span>
        </p>
      </div>

      {/* Select completed stay when multiple eligible bookings exist */}
      {!isEditing && eligibleBookings.length > 1 && (
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-600">
            Select Completed Stay
          </label>
          <select
            value={selectedBookingId}
            onChange={(e) => setSelectedBookingId(e.target.value)}
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
          >
            {eligibleBookings.map((b) => (
              <option key={b._id} value={b._id}>
                {formatDate(b.checkIn)} → {formatDate(b.checkOut)} ({b.nights}{' '}
                {b.nights === 1 ? 'night' : 'nights'})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Interactive 5-Star Rating */}
      <div>
        <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-600">
          Overall Rating
        </label>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= (hovered || rating);
            return (
              <button
                key={star}
                type="button"
                aria-label={`Rate ${star} stars`}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHovered(star)}
                onMouseLeave={() => setHovered(0)}
                className="p-1 transition hover:scale-110"
              >
                <Star
                  className={`h-7 w-7 ${
                    active
                      ? 'fill-brand text-brand'
                      : 'text-neutral-300'
                  }`}
                />
              </button>
            );
          })}
          <span className="ml-2 text-sm font-bold text-neutral-800">
            {rating} / 5
          </span>
        </div>
      </div>

      {/* Review Textarea */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-600">
            Share your experience
          </label>
          <span className="text-[11px] text-neutral-400">
            {comment.length} / 1500
          </span>
        </div>
        <textarea
          rows={4}
          required
          maxLength={1500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="What did you enjoy about the space, location, host hospitality, and comfort?"
          className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
        />
      </div>

      {/* Multi-Image Upload & Preview */}
      <div className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-700">
              Add Photos (Optional)
            </p>
            <p className="text-[11px] text-neutral-500">
              Up to {MAX_REVIEW_IMAGES} photos • JPEG, PNG, WebP, or AVIF (max 4 MB each)
            </p>
          </div>

          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-neutral-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-neutral-800 ${
              uploading || images.length >= MAX_REVIEW_IMAGES
                ? 'pointer-events-none opacity-50'
                : ''
            }`}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            <span>{uploading ? 'Uploading...' : 'Upload Photos'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              disabled={uploading || images.length >= MAX_REVIEW_IMAGES}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 pt-1 sm:grid-cols-4">
            {images.map((img, idx) => {
              const url = typeof img === 'string' ? img : img.url;
              return (
                <div
                  key={`${url}-${idx}`}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-neutral-200 bg-white"
                >
                  <img
                    src={url}
                    alt={`Review attachment ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    aria-label="Remove uploaded image"
                    className="absolute right-1.5 top-1.5 rounded-full bg-black/75 p-1.5 text-white shadow-sm transition hover:bg-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting || uploading}
          className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          {submitting
            ? isEditing
              ? 'Saving...'
              : 'Submitting...'
            : isEditing
            ? 'Save Changes'
            : 'Submit Review'}
        </button>
      </div>
    </form>
  );
};
