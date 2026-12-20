import { ArrowRight, Building2, MapPin, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { ListingGridSkeleton } from '../components/common/LoadingSpinner';
import { CategoryBar } from '../components/listings/CategoryBar';
import { ListingCard } from '../components/listings/ListingCard';
import { SearchBar } from '../components/listings/SearchBar';
import { listingService } from '../services/listingService';
import { FALLBACK_PROPERTY_IMAGE } from '../utils/constants';
import { formatCurrency, getErrorMessage } from '../utils/formatters';

export const HomePage = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [listings, setListings] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const listingsRequestIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    const fetchMeta = async () => {
      try {
        const metaRes = await listingService.getMeta();
        if (active) {
          setDestinations(metaRes.popularDestinations || []);
        }
      } catch {
        // Non-blocking: listings section handles primary error alerts
      }
    };
    fetchMeta();
    return () => {
      active = false;
    };
  }, []);

  const fetchHomeListings = useCallback(async (category) => {
    const requestId = ++listingsRequestIdRef.current;
    setLoading(true);
    setError('');
    try {
      const listingsRes = await listingService.getListings({
        propertyType: category,
        limit: 8,
        sort: 'featured',
      });
      if (requestId !== listingsRequestIdRef.current) return;
      setListings(listingsRes.listings || []);
    } catch (err) {
      if (requestId !== listingsRequestIdRef.current) return;
      setError(getErrorMessage(err, 'Unable to load properties right now.'));
    } finally {
      if (requestId === listingsRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchHomeListings(selectedCategory);
    return () => {
      listingsRequestIdRef.current += 1;
    };
  }, [selectedCategory, fetchHomeListings]);

  const handleSearch = (params) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val) query.set(key, val);
    });
    navigate(`/explore?${query.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-neutral-200/80 bg-gradient-to-b from-neutral-50 via-white to-white">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pb-16 lg:pt-14">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3.5 py-1 text-xs font-bold text-brand">
              <Sparkles className="h-3.5 w-3.5" />
              Curated Homes & Architectural Retreats
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl">
              Find stays that feel{' '}
              <span className="text-brand">distinctly yours</span>
            </h1>
            <p className="mt-4 text-base text-neutral-600 sm:text-lg">
              Book verified villas, mountain cabins, and urban lofts worldwide
              with real-time availability and instant conflict protection.
            </p>
          </div>

          <div className="mt-8 flex justify-center">
            <SearchBar onSearch={handleSearch} />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-neutral-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand" />
              Conflict-free instant booking
            </span>
            <span className="flex items-center gap-1.5">
              <Star className="h-4 w-4 text-brand" />
              Verified guest reviews
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-brand" />
              Interactive map discovery
            </span>
          </div>
        </div>
      </section>

      {/* Category Bar + Featured Stays */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <CategoryBar
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        <div className="mt-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-neutral-900">
              {selectedCategory === 'All'
                ? 'Featured Stays'
                : `${selectedCategory} Stays`}
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Handpicked properties with verified availability and transparent pricing.
            </p>
          </div>
          <Link
            to={
              selectedCategory === 'All'
                ? '/explore'
                : `/explore?propertyType=${encodeURIComponent(selectedCategory)}`
            }
            className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:text-brand-dark"
          >
            <span>Explore all</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6">
          {error && (
            <ErrorAlert
              message={error}
              onRetry={() => fetchHomeListings(selectedCategory)}
            />
          )}

          {loading ? (
            <ListingGridSkeleton count={8} />
          ) : listings.length === 0 ? (
            <EmptyState
              title={`No ${selectedCategory} properties found`}
              description="Try exploring another property category or view all available destinations."
              action={
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-neutral-800"
                >
                  Show all stays
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {listings.map((listing) => (
                <ListingCard key={listing._id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Popular Destinations */}
      {destinations.length > 0 && (
        <section className="border-t border-neutral-200/80 bg-neutral-50/70 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-neutral-900">
                  Popular Destinations
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Jump directly into sought-after cities and coastal hideaways.
                </p>
              </div>
              <Link
                to="/explore"
                className="text-sm font-bold text-neutral-800 hover:text-brand"
              >
                View map →
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {destinations.map((dest) => (
                <Link
                  key={dest.location}
                  to={`/explore?search=${encodeURIComponent(dest.location)}`}
                  className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-3 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <img
                    src={dest.image || FALLBACK_PROPERTY_IMAGE}
                    alt={dest.location}
                    className="h-20 w-24 shrink-0 rounded-xl object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-bold text-neutral-900">
                      {dest.location}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-neutral-500">
                      {dest.count} {dest.count === 1 ? 'property' : 'properties'}
                    </p>
                    <p className="mt-1.5 text-xs font-bold text-brand">
                      Avg. {formatCurrency(dest.avgPrice)} / night
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Host CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-neutral-900 px-8 py-10 text-white shadow-xl md:flex-row md:items-center md:px-12">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-light">
              <Building2 className="h-3.5 w-3.5 text-brand" />
              StayScape Hosting
            </span>
            <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              Share your space with travelers worldwide
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-300">
              Publish listings in minutes, upload property photos, track
              booking requests, and monitor revenue from your dedicated Host Studio.
            </p>
          </div>
          <Link
            to="/host"
            className="shrink-0 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
          >
            Open Host Studio
          </Link>
        </div>
      </section>
    </div>
  );
};
