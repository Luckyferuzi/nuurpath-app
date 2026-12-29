import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import {
  getStaffPageMeta,
  getStaffWorkspaceSections,
  isStaffWorkspaceItemActive,
} from '../lib/staffWorkspace.js';
import StaffNotificationInbox from './staff/StaffNotificationInbox.jsx';
import { useStaffNotifications } from '../contexts/StaffNotificationsContext.jsx';

const StaffWorkspaceLayout = () => {
  const { user, logout } = useAuth();
  const { unreadCount } = useStaffNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role = String(user?.role || '').toLowerCase();
  const roleLabel = role === 'admin' ? 'Admin' : 'Manager';
  const navigationSections = getStaffWorkspaceSections(role);
  const pageMeta = getStaffPageMeta(location.pathname);
  const displayName = user?.name || user?.email || 'Staff User';
  const activeSection = navigationSections.find((section) => (
    section.items.some((item) => isStaffWorkspaceItemActive(location.pathname, item.to, item.matchPaths))
  )) || navigationSections[0];

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/staff/login');
  };

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-[#081B26]">
      {mobileMenuOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-[#081B26]/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <div className="mx-auto flex min-h-screen max-w-[1600px] items-start">
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-[264px] max-w-[84vw] transform border-r border-white/10 bg-[#081B26] text-white shadow-2xl transition-transform duration-300 lg:sticky lg:top-0 lg:inset-y-auto lg:left-auto lg:h-screen lg:max-w-none lg:translate-x-0 lg:shadow-none ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-full flex-col">
            <StaffNotificationInbox />

            <nav className="flex-1 overflow-y-auto px-3 py-4">
              {navigationSections.map((section) => (
                <div key={section.id} className="mb-5">
                  <div className="px-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
                    {section.label}
                  </div>
                  <div className="mt-2 space-y-1">
                    {section.items.map((item) => {
                      const isActive = isStaffWorkspaceItemActive(location.pathname, item.to, item.matchPaths);

                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className={`block rounded-xl px-3.5 py-2.5 text-sm transition ${
                            isActive
                              ? 'bg-[#C49A3D] font-semibold text-[#081B26] shadow-sm'
                              : 'font-medium text-white/80 hover:bg-white/8 hover:text-white'
                          }`}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="border-t border-white/10 px-4 py-4">
              <div className="flex gap-2">
                <Link
                  to="/"
                  className="flex-1 rounded-full border border-white/20 px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  Public Site
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 rounded-full bg-[#C49A3D] px-3 py-2 text-xs font-semibold text-[#081B26] transition hover:bg-[#d6ad50]"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-[#E4E8E5] bg-white/95 backdrop-blur">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] text-[#081B26] lg:hidden"
                  aria-label="Open navigation"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M4 7h16M4 12h16M4 17h16" />
                  </svg>
                </button>
                <div className="flex min-w-0 items-center gap-2 text-xs">
                  <span className="hidden font-semibold uppercase tracking-[0.16em] text-[#9A7422] sm:inline">
                    {activeSection?.label || 'Workspace'}
                  </span>
                  <span className="hidden text-[#CBD4CE] sm:inline" aria-hidden="true">/</span>
                  <span className="truncate font-semibold text-[#081B26]">{pageMeta.title}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to="/admin/notifications"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E8E5] bg-[#F7F8F6] px-3 py-1.5 text-xs font-semibold text-[#081B26] transition hover:border-[#081B26] lg:hidden"
                >
                  <span>Alerts</span>
                  {unreadCount > 0 && (
                    <span className="inline-flex min-w-[1.1rem] items-center justify-center rounded-full bg-[#C49A3D] px-1 text-[10px] font-bold text-[#081B26]">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/admin/account"
                  title="My Account — update email or password"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E4E8E5] bg-[#F7F8F6] px-3 py-1.5 text-xs font-medium text-[#4A5A53] transition hover:border-[#081B26]"
                >
                  <span className="hidden max-w-[180px] truncate sm:inline text-[#081B26]">{displayName}</span>
                  <span className="rounded-full bg-[#081B26] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white">
                    {roleLabel}
                  </span>
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default StaffWorkspaceLayout;
