import { ChevronLeft, ChevronRight, List, Map as MapIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { ListingGridSkeleton } from '../components/common/LoadingSpinner';
import { CategoryBar } from '../components/listings/CategoryBar';
import { FilterModal } from '../components/listings/FilterModal';
import { ListingCard } from '../components/listings/ListingCard';
import { ListingMap } from '../components/listings/ListingMap';
import { SearchBar } from '../components/listings/SearchBar';
import { listingService } from '../services/listingService';
import { SORT_OPTIONS } from '../utils/constants';
import { getErrorMessage } from '../utils/formatters';

export const ExplorePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const [hoveredListingId, setHoveredListingId] = useState(null);
  const requestIdRef = useRef(0);

  const filters = useMemo(
    () => ({
      search: searchParams.get('search') || '',
      propertyType: searchParams.get('propertyType') || 'All',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      guests: searchParams.get('guests') || '',
      checkIn: searchParams.get('checkIn') || '',
      checkOut: searchParams.get('checkOut') || '',
      amenities: searchParams.get('amenities')
        ? searchParams.get('amenities').split(',').filter(Boolean)
        : [],
      sort: searchParams.get('sort') || 'featured',
      page: Number(searchParams.get('page')) || 1,
    }),
    [searchParams]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.minPrice) count += 1;
    if (filters.maxPrice) count += 1;
    if (filters.guests) count += 1;
    if (filters.amenities.length > 0) count += filters.amenities.length;
    if (filters.propertyType !== 'All') count += 1;
    return count;
  }, [filters]);

  const updateUrlParams = useCallback(
    (patch, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(patch).forEach(([key, value]) => {
        if (
          value === undefined ||
          value === null ||
          value === '' ||
          value === 'All' ||
          (Array.isArray(value) && value.length === 0)
        ) {
          next.delete(key);
        } else if (Array.isArray(value)) {
          next.set(key, value.join(','));
        } else {
          next.set(key, String(value));
        }
      });
      if (resetPage && patch.page === undefined) {
        next.delete('page');
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const fetchListings = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError('');
    try {
      const data = await listingService.getListings({
        ...filters,
        amenities: filters.amenities.join(','),
        limit: 8,
      });
      if (requestId !== requestIdRef.current) return;
      setListings(data.listings || []);
      setPagination(
        data.pagination || {
          page: 1,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        }
      );
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(getErrorMessage(err, 'Failed to fetch listings.'));
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [filters]);

  useEffect(() => {
    fetchListings();
    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchListings]);

  const resetAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Search Bar */}
      <div className="mb-6 flex justify-center">
        <SearchBar
          key={`${filters.search}-${filters.checkIn}-${filters.checkOut}-${filters.guests}`}
          initialValues={filters}
          onSearch={(values) => updateUrlParams(values)}
          compact
        />
      </div>

      {/* Category Bar + Filter Trigger */}
      <CategoryBar
        selectedCategory={filters.propertyType}
        onSelectCategory={(cat) => updateUrlParams({ propertyType: cat })}
        onOpenFilters={() => setFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Result Header + Sort + Map Toggle */}
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-extrabold text-neutral-900">
            {loading
              ? 'Searching stays...'
              : `${pagination.total} ${
                  pagination.total === 1 ? 'stay' : 'stays'
                } available`}
            {filters.search ? ` in "${filters.search}"` : ''}
          </h1>
          {(filters.checkIn || filters.checkOut || activeFilterCount > 0) && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-0.5 text-xs font-semibold text-brand hover:underline"
            >
              Reset all search & filters
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Sort listings"
            value={filters.sort}
            onChange={(e) => updateUrlParams({ sort: e.target.value })}
            className="rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 focus:border-neutral-900 focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowMap((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-neutral-800"
          >
            {showMap ? (
              <>
                <List className="h-4 w-4" />
                <span>Hide Map</span>
              </>
            ) : (
              <>
                <MapIcon className="h-4 w-4" />
                <span>Show Map</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6">
          <ErrorAlert message={error} onRetry={fetchListings} />
        </div>
      )}

      {/* Main Split Layout: Listings Grid + Sticky Interactive Map */}
      <div
        className={`grid grid-cols-1 gap-6 ${
          showMap ? 'lg:grid-cols-12' : ''
        }`}
      >
        <div className={showMap ? 'lg:col-span-7' : ''}>
          {loading ? (
            <ListingGridSkeleton count={6} />
          ) : listings.length === 0 ? (
            <EmptyState
              title="No stays match your search"
              description="Try clearing a few filters, expanding your price range, or searching another destination."
              action={
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
                >
                  Clear all filters
                </button>
              }
            />
          ) : (
            <>
              <div
                className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${
                  showMap ? 'xl:grid-cols-2' : 'lg:grid-cols-3 xl:grid-cols-4'
                }`}
              >
                {listings.map((listing) => (
                  <ListingCard
                    key={listing._id}
                    listing={listing}
                    onMouseEnter={() => setHoveredListingId(listing._id)}
                    onMouseLeave={() => setHoveredListingId(null)}
                  />
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={!pagination.hasPrevPage}
                    onClick={() =>
                      updateUrlParams({ page: pagination.page - 1 }, false)
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 px-3.5 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>

                  {Array.from(
                    { length: pagination.totalPages },
                    (_, i) => i + 1
                  ).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => updateUrlParams({ page: pageNum }, false)}
                      className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                        pageNum === pagination.page
                          ? 'bg-neutral-900 text-white'
                          : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={!pagination.hasNextPage}
                    onClick={() =>
                      updateUrlParams({ page: pagination.page + 1 }, false)
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 px-3.5 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {showMap && (
          <div className="lg:col-span-5">
            <div className="sticky top-24">
              <ListingMap
                listings={listings}
                activeListingId={hoveredListingId}
                heightClass="h-[460px] lg:h-[calc(100vh-130px)]"
              />
            </div>
          </div>
        )}
      </div>

      <FilterModal
        isOpen={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        filters={filters}
        onApply={(draft) => updateUrlParams(draft)}
        onReset={resetAllFilters}
      />
    </div>
  );
};
