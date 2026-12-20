import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FALLBACK_PROPERTY_IMAGE } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';
import { StarRating } from '../common/StarRating';

export const ListingCard = ({ listing, onMouseEnter, onMouseLeave }) => {
  const images =
    listing.images?.length > 0
      ? listing.images.map((img) => (typeof img === 'string' ? img : img.url))
      : [FALLBACK_PROPERTY_IMAGE];

  const [imageIndex, setImageIndex] = useState(0);

  const handlePrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <Link
      to={`/listings/${listing._id}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      {/* Image Carousel */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
        <img
          src={images[imageIndex] || FALLBACK_PROPERTY_IMAGE}
          alt={listing.title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
          }}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-neutral-900 shadow-xs backdrop-blur-xs">
            {listing.propertyType}
          </span>
          {listing.isFeatured && (
            <span className="rounded-full bg-neutral-900/90 px-2.5 py-1 text-xs font-semibold text-white shadow-xs">
              Featured
            </span>
          )}
        </div>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous photo"
              className="absolute left-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 opacity-0 shadow-md transition hover:scale-105 hover:bg-white group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photo"
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 opacity-0 shadow-md transition hover:scale-105 hover:bg-white group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5">
              {images.slice(0, 5).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === imageIndex ? 'w-3 bg-white' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1 text-xs font-semibold text-neutral-500">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
              <span className="truncate">{listing.location}</span>
            </div>
            <StarRating
              value={listing.averageRating}
              count={listing.reviewCount}
            />
          </div>

          <h3 className="mt-1.5 line-clamp-1 text-base font-bold text-neutral-900">
            {listing.title}
          </h3>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-500">
            {listing.description}
          </p>
        </div>

        <div className="mt-3 flex items-baseline justify-between border-t border-neutral-100 pt-3">
          <p className="text-sm text-neutral-500">
            <span className="text-base font-extrabold text-neutral-900">
              {formatCurrency(listing.pricePerNight)}
            </span>{' '}
            / night
          </p>
          <span className="text-xs font-medium text-neutral-500">
            Up to {listing.maxGuests} guests
          </span>
        </div>
      </div>
    </Link>
  );
};
