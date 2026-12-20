import { Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ label = 'Loading...', fullScreen = false }) => {
  if (fullScreen) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-9 w-9 animate-spin text-brand" />
        <p className="text-sm font-medium text-neutral-500">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2.5 py-8">
      <Loader2 className="h-6 w-6 animate-spin text-brand" />
      <span className="text-sm font-medium text-neutral-500">{label}</span>
    </div>
  );
};

export const ListingGridSkeleton = ({ count = 8 }) => (
  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="animate-pulse space-y-3">
        <div className="aspect-[4/3] w-full rounded-2xl bg-neutral-200" />
        <div className="flex justify-between">
          <div className="h-4 w-2/3 rounded bg-neutral-200" />
          <div className="h-4 w-10 rounded bg-neutral-200" />
        </div>
        <div className="h-3.5 w-1/2 rounded bg-neutral-100" />
        <div className="h-4 w-1/3 rounded bg-neutral-200" />
      </div>
    ))}
  </div>
);
