import { useEffect, useState } from 'react';
import { AMENITIES, PROPERTY_TYPES, SORT_OPTIONS } from '../../utils/constants';
import { Modal } from '../common/Modal';

export const FilterModal = ({ isOpen, onClose, filters, onApply, onReset }) => {
  const [draft, setDraft] = useState(filters);

  useEffect(() => {
    setDraft(filters);
  }, [filters, isOpen]);

  const toggleAmenity = (amenity) => {
    const current = draft.amenities || [];
    const next = current.includes(amenity)
      ? current.filter((a) => a !== amenity)
      : [...current, amenity];
    setDraft({ ...draft, amenities: next });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply(draft);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Filters & Sorting">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Price Range */}
        <div>
          <h3 className="text-sm font-bold text-neutral-900">
            Price range (per night)
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-500">
                Minimum ($)
              </label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={draft.minPrice || ''}
                onChange={(e) =>
                  setDraft({ ...draft, minPrice: e.target.value })
                }
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-500">
                Maximum ($)
              </label>
              <input
                type="number"
                min="0"
                placeholder="1000"
                value={draft.maxPrice || ''}
                onChange={(e) =>
                  setDraft({ ...draft, maxPrice: e.target.value })
                }
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Property Type & Guests */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-neutral-900">
              Property type
            </label>
            <select
              value={draft.propertyType || 'All'}
              onChange={(e) =>
                setDraft({ ...draft, propertyType: e.target.value })
              }
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
            >
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-neutral-900">
              Min guests
            </label>
            <select
              value={draft.guests || ''}
              onChange={(e) => setDraft({ ...draft, guests: e.target.value })}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
            >
              <option value="">Any</option>
              {[1, 2, 3, 4, 6, 8, 10].map((num) => (
                <option key={num} value={num}>
                  {num}+ guests
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-neutral-900">
              Sort by
            </label>
            <select
              value={draft.sort || 'featured'}
              onChange={(e) => setDraft({ ...draft, sort: e.target.value })}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm focus:border-neutral-900 focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Amenities */}
        <div>
          <h3 className="text-sm font-bold text-neutral-900">Amenities</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {AMENITIES.map((amenity) => {
              const selected = (draft.amenities || []).includes(amenity);
              return (
                <button
                  key={amenity}
                  type="button"
                  onClick={() => toggleAmenity(amenity)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    selected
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

        <div className="flex items-center justify-between border-t border-neutral-200 pt-4">
          <button
            type="button"
            onClick={() => {
              onReset();
              onClose();
            }}
            className="text-sm font-semibold text-neutral-700 underline hover:text-neutral-900"
          >
            Clear all filters
          </button>
          <button
            type="submit"
            className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
          >
            Show results
          </button>
        </div>
      </form>
    </Modal>
  );
};
