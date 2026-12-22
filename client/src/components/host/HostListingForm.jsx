import { ImagePlus, Loader2, MapPin, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { uploadService } from '../../services/uploadService';
import { AMENITIES, PROPERTY_TYPES } from '../../utils/constants';
import { getErrorMessage } from '../../utils/formatters';

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
];
const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024;
const MAX_LISTING_IMAGES = 8;

const isValidImageUrl = (rawUrl) => {
  const url = String(rawUrl || '').trim();
  if (!url) return false;
  if (url.startsWith('/uploads/')) {
    return url.length > '/uploads/'.length;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const LOCATION_PRESETS = [
  { label: 'Malibu, CA', location: 'Malibu, California', lat: 34.0356, lng: -118.6894 },
  { label: 'Goa, India', location: 'Goa, India', lat: 15.5736, lng: 73.7407 },
  { label: 'New York, NY', location: 'New York, United States', lat: 40.7243, lng: -74.0001 },
  { label: 'Paris, France', location: 'Paris, France', lat: 48.8566, lng: 2.3522 },
  { label: 'Kyoto, Japan', location: 'Kyoto, Japan', lat: 35.0037, lng: 135.7785 },
];

export const HostListingForm = ({
  initialData = null,
  onSubmit,
  onCancel,
  saving = false,
}) => {
  const [form, setForm] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    propertyType: initialData?.propertyType || 'Villa',
    location: initialData?.location || '',
    address: initialData?.address || '',
    lat: initialData?.coordinates?.lat ?? 34.0356,
    lng: initialData?.coordinates?.lng ?? -118.6894,
    pricePerNight: initialData?.pricePerNight || 180,
    maxGuests: initialData?.maxGuests || 4,
    bedrooms: initialData?.bedrooms ?? 2,
    bathrooms: initialData?.bathrooms ?? 1,
    amenities: initialData?.amenities || ['WiFi', 'Kitchen'],
    images: initialData?.images || [],
    instantBook: initialData?.instantBook ?? true,
  });

  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleToggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setError('');

    if (form.images.length + files.length > MAX_LISTING_IMAGES) {
      setError(`You can upload a maximum of ${MAX_LISTING_IMAGES} property images.`);
      return;
    }

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setError('Only JPEG, PNG, WebP, and AVIF image files are allowed.');
        return;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        setError('Each uploaded image must be 4 MB or smaller.');
        return;
      }
    }

    setUploading(true);
    try {
      await uploadService.uploadImages(files, 'listings', {
        onImageUploaded: (uploadedBatch) => {
          setForm((prev) => ({
            ...prev,
            images: [...prev.images, ...uploadedBatch],
          }));
        },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to upload images.'));
    } finally {
      setUploading(false);
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;

    if (!isValidImageUrl(url)) {
      setError(
        'Please enter a valid HTTP/HTTPS image URL or a local /uploads/ path.'
      );
      return;
    }

    if (form.images.length >= MAX_LISTING_IMAGES) {
      setError(`You can add a maximum of ${MAX_LISTING_IMAGES} property images.`);
      return;
    }

    setError('');
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, { url, publicId: '' }],
    }));
    setImageUrlInput('');
  };

  const handleRemoveImage = (idx) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const applyPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      location: prev.location || preset.location,
      lat: preset.lat,
      lng: preset.lng,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 5) {
      setError('Title must be at least 5 characters.');
      return;
    }
    if (form.description.trim().length < 20) {
      setError('Description must be at least 20 characters.');
      return;
    }
    if (form.images.length === 0) {
      setError('Please upload or add at least one property image URL.');
      return;
    }

    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        propertyType: form.propertyType,
        location: form.location.trim(),
        address: form.address.trim(),
        coordinates: {
          lat: Number(form.lat),
          lng: Number(form.lng),
        },
        pricePerNight: Number(form.pricePerNight),
        maxGuests: Number(form.maxGuests),
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        amenities: form.amenities,
        images: form.images,
        instantBook: form.instantBook,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save property listing.'));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
            Property Title *
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Sunlit Cliffside Villa with Infinity Pool"
            className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
            Property Type *
          </label>
          <select
            value={form.propertyType}
            onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
          >
            {PROPERTY_TYPES.filter((t) => t !== 'All').map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
            Price Per Night (USD) *
          </label>
          <input
            type="number"
            min="1"
            required
            value={form.pricePerNight}
            onChange={(e) =>
              setForm({ ...form, pricePerNight: e.target.value })
            }
            className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
            Location (City, Country/State) *
          </label>
          <input
            type="text"
            required
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="e.g. Malibu, California"
            className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
            Street Address *
          </label>
          <input
            type="text"
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="e.g. 24180 Pacific Coast Hwy"
            className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Coordinates with quick city presets */}
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-neutral-800">
            <MapPin className="h-3.5 w-3.5 text-brand" />
            Map Coordinates
          </span>
          <div className="flex flex-wrap gap-1.5">
            {LOCATION_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 ring-1 ring-neutral-200 hover:ring-neutral-900"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
              Latitude
            </label>
            <input
              type="number"
              step="any"
              required
              value={form.lat}
              onChange={(e) => setForm({ ...form, lat: e.target.value })}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-neutral-500">
              Longitude
            </label>
            <input
              type="number"
              step="any"
              required
              value={form.lng}
              onChange={(e) => setForm({ ...form, lng: e.target.value })}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Capacity */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
            Max Guests *
          </label>
          <input
            type="number"
            min="1"
            max="30"
            required
            value={form.maxGuests}
            onChange={(e) => setForm({ ...form, maxGuests: e.target.value })}
            className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
            Bedrooms *
          </label>
          <input
            type="number"
            min="0"
            max="30"
            required
            value={form.bedrooms}
            onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
            className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
            Bathrooms *
          </label>
          <input
            type="number"
            min="0.5"
            step="0.5"
            max="30"
            required
            value={form.bathrooms}
            onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
            className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600">
          Description *
        </label>
        <textarea
          rows={4}
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Describe the architecture, neighborhood highlights, and guest experience..."
          className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
        />
      </div>

      {/* Amenities */}
      <div>
        <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-600">
          Amenities
        </label>
        <div className="flex flex-wrap gap-2">
          {AMENITIES.map((amenity) => {
            const active = form.amenities.includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                onClick={() => handleToggleAmenity(amenity)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-neutral-900 bg-neutral-900 text-white'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-900'
                }`}
              >
                {amenity}
              </button>
            );
          })}
        </div>
      </div>

      {/* Images Upload + URL Input */}
      <div className="space-y-3 rounded-2xl border border-neutral-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-600">
              Property Photos *
            </span>
            <p className="text-[11px] text-neutral-500">
              Up to {MAX_LISTING_IMAGES} photos • JPEG, PNG, WebP, or AVIF (max 4 MB each)
            </p>
          </div>
          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-neutral-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-neutral-800 ${
              uploading || form.images.length >= MAX_LISTING_IMAGES
                ? 'pointer-events-none opacity-50'
                : ''
            }`}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            <span>{uploading ? 'Uploading...' : 'Upload Files'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              onChange={handleFileUpload}
              disabled={uploading || form.images.length >= MAX_LISTING_IMAGES}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddImageUrl();
              }
            }}
            placeholder="Or paste an image URL (https://... or /uploads/...)"
            className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddImageUrl}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-neutral-300 px-3.5 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add URL
          </button>
        </div>

        {form.images.length > 0 && (
          <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
            {form.images.map((img, idx) => {
              const url = typeof img === 'string' ? img : img.url;
              return (
                <div
                  key={`${url}-${idx}`}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100"
                >
                  <img
                    src={url}
                    alt={`Property preview ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    aria-label="Remove image"
                    className="absolute right-1.5 top-1.5 rounded-full bg-black/75 p-1.5 text-white opacity-100 shadow-sm transition hover:bg-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Instant Book Toggle */}
      <label className="flex items-center gap-3 rounded-xl border border-neutral-200 px-4 py-3 text-sm">
        <input
          type="checkbox"
          checked={form.instantBook}
          onChange={(e) => setForm({ ...form, instantBook: e.target.checked })}
          className="h-4 w-4 accent-brand"
        />
        <div>
          <span className="font-semibold text-neutral-900">
            Enable Instant Book
          </span>
          <p className="text-xs text-neutral-500">
            Guests book immediately when dates are free; turn off to approve requests manually.
          </p>
        </div>
      </label>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-neutral-200 pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving || uploading}
          className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:opacity-60"
        >
          {saving
            ? 'Saving...'
            : initialData
            ? 'Update Listing'
            : 'Publish Listing'}
        </button>
      </div>
    </form>
  );
};
