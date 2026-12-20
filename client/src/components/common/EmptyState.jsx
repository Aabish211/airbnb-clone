import { SearchX } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = SearchX,
  title = 'Nothing found',
  description = 'Try adjusting your filters or search criteria.',
  action,
}) => (
  <div className="flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-neutral-50/60 px-6 py-16 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200">
      <Icon className="h-7 w-7 text-neutral-500" />
    </div>
    <h3 className="text-lg font-semibold text-neutral-900">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm text-neutral-500">{description}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);
