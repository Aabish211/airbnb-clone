import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NotFoundPage = () => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-light text-brand">
      <Compass className="h-8 w-8" />
    </div>
    <h1 className="mt-4 text-3xl font-extrabold text-neutral-900">
      Page not found
    </h1>
    <p className="mt-2 max-w-md text-sm text-neutral-500">
      The page or listing you are looking for does not exist or has been moved.
    </p>
    <Link
      to="/"
      className="mt-6 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white hover:bg-brand-dark"
    >
      Return Home
    </Link>
  </div>
);
