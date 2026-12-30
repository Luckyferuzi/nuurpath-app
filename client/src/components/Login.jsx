import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useStaffPortalTapTrigger } from '../hooks/useStaffPortalTapTrigger.js';
import GoogleLoginButton, { isGoogleAuthConfigured } from './GoogleLoginButton.jsx';
import { PublicPageShell } from './PublicPageShell.jsx';

const inputClass =
  'w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] placeholder:text-[#7A8791] focus:border-[#0B5694] focus:outline-none focus:ring-2 focus:ring-[#0B5694]/15';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const { login, user, isAuthenticated } = useAuth();
  const handleAccountBadgeTap = useStaffPortalTapTrigger();
  const { email, password } = formData;

  useEffect(() => {
    if (isAuthenticated) {
      navigate(['admin', 'manager'].includes(String(user?.role || '').toLowerCase()) ? '/admin' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate, user?.role]);

  const onChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);

    if (result.success) {
      navigate(['admin', 'manager'].includes(String(result.user?.role || '').toLowerCase()) ? '/admin' : '/dashboard');
    } else if (result.redirectTo) {
      navigate(result.redirectTo, { state: { email } });
    } else {
      setError(result.error || 'Sign-in failed. Please check your details and try again.');
      setLoading(false);
    }
  };

  return (
    <PublicPageShell background="stone" contentClassName="py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-[0_18px_50px_rgba(8,27,38,0.08)] lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#081B26] p-10 text-white lg:flex">
          <img
            src="/hero-makkah.jpg"
            alt="NuurPath Sacred Journeys & Halal Travel"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#081B26]/85 via-[#081B26]/80 to-[#081B26]/95" aria-hidden="true" />
          <div className="relative z-10">
            <span className="inline-block rounded-full bg-[#0B5D3B] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
              Traveler Portal
            </span>
            <h2 className="font-display mt-4 text-3xl font-semibold leading-tight text-white">
              Every journey request, saved package, and direct advisor message in one place.
            </h2>
          </div>
          <ul className="relative z-10 space-y-2.5 text-sm text-slate-200">
            <li>✓ Follow Hajj, Umrah & holiday booking progress</li>
            <li>✓ Check flight quotes & visa readiness notes</li>
            <li>✓ Continue directly with our Dar es Salaam & Bukoba team</li>
          </ul>
        </aside>

        <div className="p-7 sm:p-10">
          <p
            onClick={handleAccountBadgeTap}
            className="inline-block select-none touch-manipulation py-1 -my-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#9A7422]"
          >
            Traveler Account
          </p>
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#081B26]">Sign in to NuurPath</h1>
          <p className="mt-2 text-sm leading-6 text-[#52626D]">
            Track your package, flight, and visa inquiries, save programmes, and message our team.
          </p>

          {error && (
            <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Email Address</span>
              <input type="email" name="email" value={email} onChange={onChange} required className={inputClass} />
            </label>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-[#081B26]">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={password}
                  onChange={onChange}
                  required
                  className={`${inputClass} pr-16`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#52626D] hover:text-[#081B26]"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#081B26] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#0B5D3B] disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {isGoogleAuthConfigured && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-[#7A8791]">
                <span className="h-px flex-1 bg-[#E4E8E5]" />
                <span>or continue with</span>
                <span className="h-px flex-1 bg-[#E4E8E5]" />
              </div>

              <GoogleLoginButton onErrorMessage={setError} />
            </>
          )}

          <div className="mt-6 space-y-2 border-t border-[#F0F2F0] pt-5 text-center text-sm text-[#52626D]">
            <p>
              <Link to="/forgot-password" className="font-medium text-[#0B5694] hover:underline">
                Forgot your password?
              </Link>
            </p>
            <p>
              New to NuurPath?{' '}
              <Link to="/register" className="font-semibold text-[#0B5D3B] hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </PublicPageShell>
  );
};

export default Login;
