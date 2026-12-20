import { Star } from 'lucide-react';

export const StarRating = ({ value = 0, size = 'sm', showValue = true, count }) => {
  const numeric = Number(value) || 0;
  const iconSize = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <div className="inline-flex items-center gap-1">
      <Star className={`${iconSize} fill-neutral-900 text-neutral-900`} />
      {showValue && (
        <span className="text-sm font-semibold text-neutral-900">
          {numeric > 0 ? numeric.toFixed(2).replace(/\.00$/, '') : 'New'}
        </span>
      )}
      {typeof count === 'number' && count > 0 && (
        <span className="text-sm text-neutral-500">({count})</span>
      )}
    </div>
  );
};
