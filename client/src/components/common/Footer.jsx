import { Compass, Globe, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer = () => (
  <footer className="border-t border-neutral-200 bg-neutral-50">
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
        <div className="space-y-3">
          <Link to="/" className="inline-flex items-center gap-2 text-brand">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
              <Compass className="h-4 w-4" />
            </div>
            <span className="text-lg font-extrabold text-neutral-900">
              stay<span className="text-brand">scape</span>
            </span>
          </Link>
          <p className="text-sm leading-relaxed text-neutral-600">
            Curated architectural stays, coastal villas, and mountain cabins
            built for modern travelers and independent hosts.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
            Explore
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-neutral-600">
            <li>
              <Link to="/explore" className="hover:text-neutral-900">
                All Properties
              </Link>
            </li>
            <li>
              <Link
                to="/explore?propertyType=Villa"
                className="hover:text-neutral-900"
              >
                Luxury Villas
              </Link>
            </li>
            <li>
              <Link
                to="/explore?propertyType=Cabin"
                className="hover:text-neutral-900"
              >
                Mountain Cabins
              </Link>
            </li>
            <li>
              <Link
                to="/explore?propertyType=Beachfront"
                className="hover:text-neutral-900"
              >
                Beachfront Retreats
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
            Hosting
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-neutral-600">
            <li>
              <Link to="/host" className="hover:text-neutral-900">
                Host Studio
              </Link>
            </li>
            <li>
              <Link to="/register?role=host" className="hover:text-neutral-900">
                Become a Host
              </Link>
            </li>
            <li>
              <Link to="/dashboard" className="hover:text-neutral-900">
                Manage Bookings
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
            Platform Guarantees
          </h4>
          <ul className="mt-4 space-y-3 text-sm text-neutral-600">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand" />
              Conflict-free instant availability
            </li>
            <li className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-brand" />
              Verified guest reviews & ratings
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-neutral-200 pt-6 text-xs text-neutral-500 sm:flex-row">
        <p>© {new Date().getFullYear()} StayScape Inc. Full-Stack Accommodation Platform.</p>
        <p>Built with React, Express, MongoDB & Leaflet Maps</p>
      </div>
    </div>
  </footer>
);
