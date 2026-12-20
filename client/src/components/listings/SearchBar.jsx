import { Calendar, MapPin, Search, Users } from 'lucide-react';
import { useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { toDateParam } from '../../utils/formatters';

const parseLocalDateParam = (value) => {
  if (!value) return null;
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const SearchBar = ({
  initialValues = {},
  onSearch,
  compact = false,
}) => {
  const [search, setSearch] = useState(initialValues.search || '');
  const [checkIn, setCheckIn] = useState(() =>
    parseLocalDateParam(initialValues.checkIn)
  );
  const [checkOut, setCheckOut] = useState(() =>
    parseLocalDateParam(initialValues.checkOut)
  );
  const [guests, setGuests] = useState(Number(initialValues.guests) || 1);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch({
      search: search.trim(),
      checkIn: checkIn ? toDateParam(checkIn) : '',
      checkOut: checkOut ? toDateParam(checkOut) : '',
      guests: guests > 1 ? guests : '',
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`w-full rounded-3xl border border-neutral-200 bg-white p-2 shadow-search transition hover:shadow-lg ${
        compact ? 'max-w-4xl' : 'max-w-5xl'
      }`}
    >
      <div className="grid grid-cols-1 items-center divide-y divide-neutral-200 md:grid-cols-12 md:divide-y-0">
        {/* Destination */}
        <div className="flex items-center gap-3 px-4 py-2.5 md:col-span-6 md:border-b md:border-r md:border-neutral-200 lg:col-span-4 lg:border-b-0">
          <MapPin className="h-4 w-4 shrink-0 text-brand" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="search-destination"
              className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800"
            >
              Where
            </label>
            <input
              id="search-destination"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search destinations (e.g. Malibu, Goa)"
              className="w-full bg-transparent text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Check-in */}
        <div className="flex items-center gap-2.5 px-4 py-2.5 md:col-span-6 md:border-b md:border-neutral-200 lg:col-span-3 lg:border-b-0 lg:border-r">
          <Calendar className="h-4 w-4 shrink-0 text-neutral-400" />
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800">
              Check in
            </span>
            <DatePicker
              selected={checkIn}
              onChange={(date) => {
                setCheckIn(date);
                if (checkOut && date && checkOut <= date) {
                  setCheckOut(null);
                }
              }}
              selectsStart
              startDate={checkIn}
              endDate={checkOut}
              minDate={new Date()}
              placeholderText="Add dates"
              dateFormat="MMM d"
              className="w-full bg-transparent text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Check-out */}
        <div className="flex items-center gap-2.5 px-4 py-2.5 md:col-span-6 md:border-r md:border-neutral-200 lg:col-span-2">
          <Calendar className="h-4 w-4 shrink-0 text-neutral-400" />
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800">
              Check out
            </span>
            <DatePicker
              selected={checkOut}
              onChange={(date) => setCheckOut(date)}
              selectsEnd
              startDate={checkIn}
              endDate={checkOut}
              minDate={
                checkIn
                  ? new Date(
                      checkIn.getFullYear(),
                      checkIn.getMonth(),
                      checkIn.getDate() + 1
                    )
                  : new Date()
              }
              placeholderText="Add dates"
              dateFormat="MMM d"
              className="w-full bg-transparent text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Guests & Submit */}
        <div className="flex items-center justify-between gap-2 py-2 pl-4 pr-2 md:col-span-6 lg:col-span-3">
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-neutral-400" />
            <div>
              <label
                htmlFor="search-guests"
                className="block text-[11px] font-bold uppercase tracking-wider text-neutral-800"
              >
                Guests
              </label>
              <select
                id="search-guests"
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="bg-transparent text-sm font-medium text-neutral-900 focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? 'guest' : 'guests'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark active:scale-95"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
        </div>
      </div>
    </form>
  );
};
