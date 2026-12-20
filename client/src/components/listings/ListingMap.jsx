import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import { Link } from 'react-router-dom';
import { formatCurrency, getListingImageUrl } from '../../utils/formatters';

const FitBoundsHelper = ({ listings, singleCenter }) => {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (singleCenter) {
      map.setView([singleCenter.lat, singleCenter.lng], 13);
      return;
    }

    if (!listings || listings.length === 0) return;

    const validCoords = listings
      .filter(
        (l) =>
          typeof l.coordinates?.lat === 'number' &&
          typeof l.coordinates?.lng === 'number'
      )
      .map((l) => [l.coordinates.lat, l.coordinates.lng]);

    if (validCoords.length === 1) {
      map.setView(validCoords[0], 11);
    } else if (validCoords.length > 1) {
      map.fitBounds(validCoords, { padding: [45, 45], maxZoom: 12 });
    }
  }, [listings, singleCenter, map]);

  return null;
};

const createPriceIcon = (price, isActive) =>
  L.divIcon({
    className: 'price-marker-icon',
    html: `<div class="price-marker-pill ${isActive ? 'active' : ''}">${formatCurrency(price)}</div>`,
    iconSize: [70, 30],
    iconAnchor: [35, 15],
  });

const createPinIcon = () =>
  L.divIcon({
    className: 'price-marker-icon',
    html: `<div style="width:36px;height:36px;border-radius:9999px;background:#FF385C;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:14px;">★</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });

export const ListingMap = ({
  listings = [],
  activeListingId = null,
  singleListing = null,
  heightClass = 'h-[420px]',
}) => {
  const [tileError, setTileError] = useState(false);
  const rawCartoKey = (import.meta.env.VITE_CARTO_API_KEY || '').trim();
  const isPlaceholderKey =
    !rawCartoKey ||
    rawCartoKey === 'your_carto_api_key_here' ||
    rawCartoKey === 'your_actual_carto_api_key';
  const cartoTileUrl = `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(rawCartoKey)}`;

  const defaultCenter = singleListing?.coordinates
    ? [singleListing.coordinates.lat, singleListing.coordinates.lng]
    : listings[0]?.coordinates
    ? [listings[0].coordinates.lat, listings[0].coordinates.lng]
    : [34.0356, -118.6894];

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 ${heightClass}`}
    >
      {(tileError || isPlaceholderKey) && (
        <div className="absolute left-3 right-3 top-3 z-[500] flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/95 px-3.5 py-2.5 text-xs text-amber-900 shadow-md backdrop-blur-xs">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">
              {tileError
                ? 'Map tiles could not be loaded'
                : 'CARTO API key required for full basemap tiles'}
            </p>
            <p className="mt-0.5 text-amber-800">
              {!isPlaceholderKey
                ? 'Please verify your CARTO API key (VITE_CARTO_API_KEY) and network connection.'
                : 'Replace the placeholder VITE_CARTO_API_KEY in client/.env with your real CARTO API key and restart Vite.'}
            </p>
          </div>
        </div>
      )}
      <MapContainer
        center={defaultCenter}
        zoom={singleListing ? 13 : 4}
        scrollWheelZoom={false}
        className="h-full w-full z-10"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={cartoTileUrl}
          subdomains="abcd"
          maxZoom={20}
          eventHandlers={{
            tileerror: () => setTileError(true),
            tileload: () => setTileError(false),
          }}
        />

        <FitBoundsHelper
          listings={listings}
          singleCenter={singleListing?.coordinates || null}
        />

        {singleListing?.coordinates ? (
          <>
            <Circle
              center={[
                singleListing.coordinates.lat,
                singleListing.coordinates.lng,
              ]}
              radius={1100}
              pathOptions={{
                color: '#FF385C',
                fillColor: '#FF385C',
                fillOpacity: 0.14,
                weight: 1.5,
              }}
            />
            <Marker
              position={[
                singleListing.coordinates.lat,
                singleListing.coordinates.lng,
              ]}
              icon={createPinIcon()}
            >
              <Popup>
                <div className="min-w-[180px] text-xs">
                  <p className="font-bold text-neutral-900">
                    {singleListing.location}
                  </p>
                  <p className="mt-0.5 text-neutral-500">
                    Approximate property neighborhood
                  </p>
                </div>
              </Popup>
            </Marker>
          </>
        ) : (
          listings.map((item) => {
            if (
              typeof item.coordinates?.lat !== 'number' ||
              typeof item.coordinates?.lng !== 'number'
            ) {
              return null;
            }
            return (
              <Marker
                key={item._id}
                position={[item.coordinates.lat, item.coordinates.lng]}
                icon={createPriceIcon(
                  item.pricePerNight,
                  activeListingId === item._id
                )}
              >
                <Popup>
                  <Link
                    to={`/listings/${item._id}`}
                    className="block w-52 overflow-hidden rounded-lg text-neutral-900 no-underline"
                  >
                    <img
                      src={getListingImageUrl(item)}
                      alt={item.title}
                      className="h-28 w-full rounded-md object-cover"
                    />
                    <div className="pt-2">
                      <p className="truncate text-xs font-bold text-neutral-900">
                        {item.title}
                      </p>
                      <p className="truncate text-[11px] text-neutral-500">
                        {item.location}
                      </p>
                      <p className="mt-1 text-xs font-extrabold text-neutral-900">
                        {formatCurrency(item.pricePerNight)}{' '}
                        <span className="font-normal text-neutral-500">
                          / night
                        </span>
                      </p>
                    </div>
                  </Link>
                </Popup>
              </Marker>
            );
          })
        )}
      </MapContainer>
    </div>
  );
};
