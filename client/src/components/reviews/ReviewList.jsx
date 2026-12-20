import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  MessageSquarePlus,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { StarRating } from '../common/StarRating';

export const ReviewList = ({
  reviews = [],
  averageRating = 0,
  reviewCount = 0,
  canWriteReview = false,
  onWriteReview,
  onEditReview,
  onDeleteReview,
}) => {
  const { user } = useAuth();
  const [lightbox, setLightbox] = useState(null); // { images: [], index: number }

  const openLightbox = (images, index) => {
    setLightbox({ images, index });
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <StarRating
            value={averageRating}
            count={reviewCount}
            size="lg"
          />
          <h2 className="text-xl font-bold text-neutral-900">
            {reviewCount > 0
              ? `${reviewCount} ${reviewCount === 1 ? 'Review' : 'Reviews'}`
              : 'No reviews yet'}
          </h2>
        </div>

        {canWriteReview && onWriteReview && (
          <button
            type="button"
            onClick={onWriteReview}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-brand-dark"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>Write a Review</span>
          </button>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-sm text-neutral-600">
          Be the first guest to review this stay after completing a booking.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {reviews.map((review) => {
            const author = review.userId || {};
            const isOwner =
              user &&
              (author._id === user._id || review.userId === user._id);
            const canDelete = isOwner || user?.role === 'admin';
            const reviewImages = (review.images || []).map((img) =>
              typeof img === 'string' ? img : img.url
            );
            const wasEdited =
              review.updatedAt &&
              review.createdAt &&
              new Date(review.updatedAt).getTime() -
                new Date(review.createdAt).getTime() >
                5000;

            return (
              <div
                key={review._id}
                className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {author.profilePicture ? (
                        <img
                          src={author.profilePicture}
                          alt={author.name}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-900 text-sm font-bold text-white">
                          {(author.name || 'G').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-bold text-neutral-900">
                          {author.name || 'Verified Guest'}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {formatDate(review.createdAt)}
                          {wasEdited ? ' • Edited' : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-0.5 rounded-full bg-neutral-100 px-2.5 py-1">
                        <Star className="h-3.5 w-3.5 fill-neutral-900 text-neutral-900" />
                        <span className="text-xs font-bold text-neutral-900">
                          {review.rating}
                        </span>
                      </div>

                      {isOwner && onEditReview && (
                        <button
                          type="button"
                          onClick={() => onEditReview(review)}
                          aria-label="Edit review"
                          className="rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                      )}

                      {canDelete && onDeleteReview && (
                        <button
                          type="button"
                          onClick={() => onDeleteReview(review._id)}
                          aria-label="Delete review"
                          className="rounded-full p-1.5 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-neutral-700">
                    {review.comment}
                  </p>

                  {/* Responsive Review Photo Gallery */}
                  {reviewImages.length > 0 && (
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {reviewImages.map((url, idx) => (
                        <button
                          key={`${url}-${idx}`}
                          type="button"
                          onClick={() => openLightbox(reviewImages, idx)}
                          className="group relative aspect-square overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100"
                        >
                          <img
                            src={url}
                            alt={`Guest photo ${idx + 1}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Preview Modal */}
      <Modal
        isOpen={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        title={
          lightbox
            ? `Review Photo ${lightbox.index + 1} of ${lightbox.images.length}`
            : ''
        }
        maxWidth="max-w-3xl"
      >
        {lightbox && (
          <div className="relative flex flex-col items-center">
            <img
              src={lightbox.images[lightbox.index]}
              alt="Full size review photo"
              className="max-h-[65vh] w-full rounded-2xl object-contain bg-neutral-900"
            />
            {lightbox.images.length > 1 && (
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) => ({
                      ...prev,
                      index:
                        prev.index === 0
                          ? prev.images.length - 1
                          : prev.index - 1,
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 px-3.5 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) => ({
                      ...prev,
                      index:
                        prev.index === prev.images.length - 1
                          ? 0
                          : prev.index + 1,
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 px-3.5 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
};
