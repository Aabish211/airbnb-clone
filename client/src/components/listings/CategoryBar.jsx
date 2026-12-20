import {
  Building,
  Building2,
  Castle,
  Compass,
  Home,
  Hotel,
  Palmtree,
  SlidersHorizontal,
  Trees,
  Warehouse,
  Waves,
} from 'lucide-react';

const CATEGORIES = [
  { label: 'All', icon: Compass },
  { label: 'Villa', icon: Castle },
  { label: 'Cabin', icon: Trees },
  { label: 'Beachfront', icon: Waves },
  { label: 'Loft', icon: Warehouse },
  { label: 'Apartment', icon: Building2 },
  { label: 'House', icon: Home },
  { label: 'Cottage', icon: Building },
  { label: 'Treehouse', icon: Palmtree },
  { label: 'Boutique Hotel', icon: Hotel },
];

export const CategoryBar = ({
  selectedCategory = 'All',
  onSelectCategory,
  onOpenFilters,
  activeFilterCount = 0,
}) => (
  <div className="flex items-center justify-between gap-4 border-b border-neutral-200/80 pb-3">
    <div className="no-scrollbar flex flex-1 items-center gap-6 overflow-x-auto py-1">
      {CATEGORIES.map(({ label, icon: Icon }) => {
        const isActive = selectedCategory === label;
        return (
          <button
            key={label}
            type="button"
            onClick={() => onSelectCategory(label)}
            className={`group flex shrink-0 flex-col items-center gap-1.5 border-b-2 pb-2 text-xs font-semibold transition ${
              isActive
                ? 'border-neutral-900 text-neutral-900'
                : 'border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-900'
            }`}
          >
            <Icon
              className={`h-5 w-5 transition ${
                isActive ? 'text-brand' : 'text-neutral-500 group-hover:text-neutral-900'
              }`}
            />
            <span>{label}</span>
          </button>
        );
      })}
    </div>

    {onOpenFilters && (
      <button
        type="button"
        onClick={onOpenFilters}
        className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-bold text-neutral-800 shadow-xs transition hover:border-neutral-900"
      >
        <SlidersHorizontal className="h-4 w-4" />
        <span>Filters</span>
        {activeFilterCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">
            {activeFilterCount}
          </span>
        )}
      </button>
    )}
  </div>
);
