import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../lib/api';

const StaffPortalHeader = () => {
    const { user, isAuthenticated, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const role = String(user?.role || '').toLowerCase();
    const isStaffUser = ['admin', 'manager'].includes(role);
    const onSetupPage = location.pathname === '/staff/setup';
    const [setupAvailable, setSetupAvailable] = useState(false);

    useEffect(() => {
      if (isAuthenticated || onSetupPage) {
        return undefined;
      }

      let active = true;
      api
        .get('/auth/admin-setup/status')
        .then((response) => {
          if (active) {
            setSetupAvailable(Boolean(response.data?.setupAvailable));
          }
        })
        .catch(() => {
          if (active) {
            setSetupAvailable(false);
          }
        });

      return () => {
        active = false;
      };
    }, [isAuthenticated, onSetupPage]);

    const handleLogout = () => {
        logout();
        navigate('/staff/login');
    };

    return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#081B26] text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C49A3D] sm:text-xs sm:tracking-[0.35em]">NuurPath</p>
          <h1 className="font-display truncate text-lg font-semibold tracking-wide sm:text-xl">Staff Portal</h1>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-xs sm:gap-3 sm:text-sm">
          {isAuthenticated && isStaffUser ? (
            <>
              <span className="hidden rounded-full border border-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 sm:inline-flex">
                {role}
              </span>
              <Link
                to="/admin"
                className="whitespace-nowrap rounded-full border border-white/15 px-3.5 py-2 font-semibold text-white transition-colors hover:bg-white/10 sm:px-4"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="whitespace-nowrap rounded-full bg-[#C49A3D] px-3.5 py-2 font-semibold text-[#081B26] transition-colors hover:bg-[#d6ad50] sm:px-4"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              {!onSetupPage && setupAvailable && (
                <Link
                  to="/staff/setup"
                  className="whitespace-nowrap rounded-full border border-white/15 px-3.5 py-2 font-semibold text-white transition-colors hover:bg-white/10 sm:px-4"
                >
                  First Admin Setup
                </Link>
              )}
              <Link
                to="/"
                className="whitespace-nowrap rounded-full bg-[#C49A3D] px-4 py-2 font-semibold text-[#081B26] transition-colors hover:bg-[#d6ad50]"
              >
                Back Home
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
    );
};

export default StaffPortalHeader;
