import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import NotificationBell from './NotificationBell';

const baseCustomerLinks = [
  { to: '/', label: 'Home' },
  { to: '/packages', label: 'Packages' },
  { to: '/book-flight', label: 'Flights' },
  { to: '/services/request', label: 'Visas & Passports' },
  { to: '/about', label: 'About' },
  { to: '/stories', label: 'Stories', requiresStories: true },
  { to: '/contact', label: 'Contact' },
];

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { siteConfig, mediaPosts, mediaPostsLoading } = usePublicContent();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isStaffUser = ['admin', 'manager'].includes(String(user?.role || '').toLowerCase());
  const customerLinks = baseCustomerLinks.filter((link) => {
    if (!link.requiresStories) return true;
    return mediaPostsLoading || (Array.isArray(mediaPosts) && mediaPosts.length > 0);
  });

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleLogout = () => {
    logout();
    setIsMenuOpen(false);
    navigate('/');
  };

  const brandShort = siteConfig?.brand?.shortName || 'NuurPath';

  return (
    <header className="sticky top-0 z-50 border-b border-[#E4E8E5] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[74px] lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-3 text-left">
          <img
            src="/nuurpath-logo-clean.png"
            alt={brandShort}
            className="h-12 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.src = '/nuurpath-logo.png';
            }}
          />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {customerLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `px-3.5 py-2 text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'font-semibold text-[#9A7422]'
                    : 'text-[#0D1B24]/80 hover:text-[#0B5D3B]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated ? (
            <>
              <NavLink
                to="/wishlist"
                className={({ isActive }) =>
                  `px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                    isActive ? 'text-[#0B5D3B]' : 'text-[#52626D] hover:text-[#0D1B24]'
                  }`
                }
              >
                Saved
              </NavLink>
              <NotificationBell />
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `rounded-md border px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                    isActive
                      ? 'border-[#081B26] bg-[#081B26] text-white'
                      : 'border-[#D7DFDA] bg-white text-[#0D1B24] hover:border-[#081B26]'
                  }`
                }
              >
                My Account
              </NavLink>
              {isStaffUser && (
                <Link
                  to="/admin"
                  className="rounded-md bg-[#C49A3D] px-3.5 py-2 text-[13px] font-semibold text-[#081B26] transition-colors hover:bg-[#b58c32]"
                >
                  Staff Desk
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="px-2 py-1.5 text-[13px] font-medium text-[#52626D] transition-colors hover:text-[#0D1B24]"
                type="button"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-md bg-[#081B26] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0F2B3C]"
            >
              Sign In
            </Link>
          )}
        </div>

        <button
          onClick={() => setIsMenuOpen((current) => !current)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E8E5] bg-white text-[#0D1B24] transition-colors hover:bg-[#F7F8F6] lg:hidden"
          aria-label="Toggle navigation"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-nav-drawer"
          type="button"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.8}
              d={isMenuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 7h16M4 12h16M4 17h16'}
            />
          </svg>
        </button>
      </div>

      {isMenuOpen && (
        <>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setIsMenuOpen(false)}
            className="fixed inset-x-0 bottom-0 top-[68px] z-40 bg-[#081B26]/45 backdrop-blur-xs lg:hidden"
          />
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="fixed inset-x-0 top-[68px] z-50 max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-[#E4E8E5] bg-white px-4 pb-6 pt-3 shadow-2xl lg:hidden"
          >
            <div className="divide-y divide-[#F0F2F0]">
              {customerLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setIsMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-2 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'font-semibold text-[#0B5D3B]'
                        : 'text-[#0D1B24] hover:text-[#0B5694]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{link.label}</span>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-[#C49A3D]' : 'bg-transparent'}`}
                        aria-hidden="true"
                      />
                    </>
                  )}
                </NavLink>
              ))}
            </div>

            <div className="mt-4 border-t border-[#E4E8E5] pt-4">
              {isAuthenticated ? (
                <div className="grid gap-2.5">
                  <Link
                    to="/dashboard"
                    onClick={() => setIsMenuOpen(false)}
                    className="rounded-lg bg-[#081B26] px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    My Account
                  </Link>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/wishlist"
                      onClick={() => setIsMenuOpen(false)}
                      className="rounded-lg border border-[#E4E8E5] px-3 py-2 text-center text-sm font-medium text-[#0D1B24]"
                    >
                      Saved
                    </Link>
                    <button
                      onClick={handleLogout}
                      type="button"
                      className="rounded-lg border border-[#E4E8E5] px-3 py-2 text-center text-sm font-medium text-[#52626D]"
                    >
                      Sign Out
                    </button>
                  </div>
                  {isStaffUser && (
                    <Link
                      to="/admin"
                      onClick={() => setIsMenuOpen(false)}
                      className="rounded-lg bg-[#C49A3D] px-4 py-2.5 text-center text-sm font-semibold text-[#081B26]"
                    >
                      Staff Desk
                    </Link>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-lg bg-[#081B26] px-4 py-3 text-center text-sm font-semibold text-white"
                >
                  Account Sign In
                </Link>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F7F8F6] px-3.5 py-2.5 text-xs text-[#52626D]">
                <span>Dar es Salaam &amp; Bukoba</span>
                <Link
                  to="/book-consultation"
                  onClick={() => setIsMenuOpen(false)}
                  className="font-semibold text-[#0B5D3B] hover:underline"
                >
                  Speak to an advisor →
                </Link>
              </div>
            </div>
          </nav>
        </>
      )}
    </header>
  );
};

export default Navbar;
