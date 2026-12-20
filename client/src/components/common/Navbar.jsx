import {
  Building2,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/formatters';

export const Navbar = () => {
  const { user, isAuthenticated, isHost, logout, becomeHost } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [switchingHost, setSwitchingHost] = useState(false);
  const [hostError, setHostError] = useState('');
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  const handleHostAction = async () => {
    if (switchingHost) return;
    setMenuOpen(false);
    setHostError('');
    if (!isAuthenticated) {
      navigate('/register?role=host');
      return;
    }
    if (isHost) {
      navigate('/host');
      return;
    }
    try {
      setSwitchingHost(true);
      await becomeHost();
      navigate('/host');
    } catch (err) {
      setHostError(getErrorMessage(err, 'Could not switch to host mode.'));
    } finally {
      setSwitchingHost(false);
    }
  };

  return (
    <header className="sticky top-0 z-[1050] border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-brand transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-neutral-900">
            stay<span className="text-brand">scape</span>
          </span>
        </Link>

        {/* Center Navigation Links */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `rounded-full px-4 py-2 text-sm font-semibold transition ${
                isActive
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-900'
              }`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/explore"
            className={({ isActive }) =>
              `rounded-full px-4 py-2 text-sm font-semibold transition ${
                isActive
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-900'
              }`
            }
          >
            Explore Stays
          </NavLink>
          {isAuthenticated && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-neutral-100 text-neutral-900'
                    : 'text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-900'
                }`
              }
            >
              My Trips
            </NavLink>
          )}
          {isHost && (
            <NavLink
              to="/host"
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-brand-light text-brand'
                    : 'text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-900'
                }`
              }
            >
              Host Studio
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleHostAction}
            disabled={switchingHost}
            className="hidden rounded-full px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 sm:inline-flex"
          >
            {isHost ? 'Manage Listings' : 'Switch to Hosting'}
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Open account menu"
              className="flex items-center gap-2.5 rounded-full border border-neutral-300 bg-white py-1.5 pl-3 pr-2 shadow-xs transition hover:shadow-md"
            >
              {menuOpen ? (
                <X className="h-4 w-4 text-neutral-700" />
              ) : (
                <Menu className="h-4 w-4 text-neutral-700" />
              )}
              {user?.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-xs font-bold text-white">
                  {user ? user.name?.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
                </div>
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2.5 w-64 origin-top-right rounded-2xl border border-neutral-200 bg-white py-2 shadow-xl">
                {isAuthenticated ? (
                  <>
                    <div className="border-b border-neutral-100 px-4 py-3">
                      <p className="truncate text-sm font-bold text-neutral-900">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-neutral-500">
                        {user.email}
                      </p>
                      <span className="mt-1.5 inline-block rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-700">
                        {user.role}
                      </span>
                    </div>

                    <div className="py-1">
                      <NavLink
                        to="/"
                        end
                        onClick={() => setMenuOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-4 py-2.5 text-sm font-medium ${
                            isActive
                              ? 'bg-neutral-50 font-semibold text-neutral-900'
                              : 'text-neutral-700 hover:bg-neutral-50'
                          }`
                        }
                      >
                        <Home className="h-4 w-4 text-neutral-500" />
                        Home
                      </NavLink>
                      <Link
                        to="/explore"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        <Compass className="h-4 w-4 text-neutral-500" />
                        Explore Stays
                      </Link>
                      <Link
                        to="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        <LayoutDashboard className="h-4 w-4 text-neutral-500" />
                        Guest Dashboard & Trips
                      </Link>
                      <button
                        type="button"
                        onClick={handleHostAction}
                        disabled={switchingHost}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                      >
                        <Building2 className="h-4 w-4 text-neutral-500" />
                        {isHost ? 'Host Dashboard' : 'Become a Host'}
                      </button>
                    </div>

                    <div className="border-t border-neutral-100 pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Log out
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="py-1">
                    <Link
                      to="/register"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm font-bold text-neutral-900 hover:bg-neutral-50"
                    >
                      Sign up
                    </Link>
                    <Link
                      to="/login"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      Log in
                    </Link>
                    <div className="my-1 border-t border-neutral-100" />
                    <NavLink
                      to="/"
                      end
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-4 py-2.5 text-sm ${
                          isActive
                            ? 'bg-neutral-50 font-semibold text-neutral-900'
                            : 'text-neutral-700 hover:bg-neutral-50'
                        }`
                      }
                    >
                      <Home className="h-4 w-4 text-neutral-500" />
                      Home
                    </NavLink>
                    <Link
                      to="/explore"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50"
                    >
                      <Sparkles className="h-4 w-4 text-brand" />
                      Explore Destinations
                    </Link>
                    <Link
                      to="/register?role=host"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50"
                    >
                      Host your property
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {hostError && (
        <div
          role="alert"
          className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 sm:px-2 lg:px-4">
            <span>{hostError}</span>
            <button
              type="button"
              onClick={() => setHostError('')}
              aria-label="Dismiss error"
              className="rounded p-0.5 text-red-600 hover:bg-red-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
