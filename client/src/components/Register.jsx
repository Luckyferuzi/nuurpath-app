import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import GoogleLoginButton, { isGoogleAuthConfigured } from './GoogleLoginButton.jsx';
import { PublicPageShell } from './PublicPageShell.jsx';

const inputClass =
  'w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] placeholder:text-[#7A8791] focus:border-[#0B5694] focus:outline-none focus:ring-2 focus:ring-[#0B5694]/15';

const Register = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [emailNotice, setEmailNotice] = useState('');

  const navigate = useNavigate();
  const { register, user, isAuthenticated } = useAuth();
  const { name, email, password, confirmPassword } = formData;

  useEffect(() => {
    if (isAuthenticated) {
      navigate(['admin', 'manager'].includes(String(user?.role || '').toLowerCase()) ? '/admin' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate, user?.role]);

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setEmailNotice('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const result = await register(name, email, password);

    if (result.success) {
      if (result.message) {
        setSuccessMessage(result.message);
        setEmailNotice(result.emailNotice || '');
        setLoading(false);
      } else {
        navigate('/dashboard');
      }
    } else {
      setError(result.error || 'Registration failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <PublicPageShell background="stone" contentClassName="py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-[0_18px_50px_rgba(8,27,38,0.08)] lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#081B26] p-10 text-white lg:flex">
          <img
            src="/hero-travel.jpg"
            alt="NuurPath Global Halal Travel & Visas"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#081B26]/85 via-[#081B26]/80 to-[#081B26]/95" aria-hidden="true" />
          <div className="relative z-10">
            <span className="inline-block rounded-full bg-[#0B5694] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
              Join NuurPath
            </span>
            <h2 className="font-display mt-4 text-3xl font-semibold leading-tight text-white">
              Plan pilgrimage, family holidays, flights & visas with calm clarity.
            </h2>
          </div>
          <ul className="relative z-10 space-y-2.5 text-sm text-slate-200">
            <li>✓ Save favourite Umrah, Hajj & tour packages</li>
            <li>✓ Receive updates on quotes & document status</li>
            <li>✓ Dedicated support without automated card traps</li>
          </ul>
        </aside>

        <div className="p-7 sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9A7422]">Traveler Account</p>
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#081B26]">Create your account</h1>
          <p className="mt-2 text-sm leading-6 text-[#52626D]">
            Save programmes, follow up on inquiries, and keep your travel records in one place.
          </p>

          {successMessage ? (
            <div className="mt-6 space-y-4 rounded-2xl bg-emerald-50 p-5 text-sm text-[#0B5D3B]">
              <p className="font-medium">{successMessage}</p>
              {emailNotice && <p className="text-xs">{emailNotice}</p>}
              <Link to="/login" className="inline-block rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold text-white">
                Continue to Sign In
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={onSubmit} className="mt-6 space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Full Name</span>
                  <input type="text" name="name" value={name} onChange={onChange} required className={inputClass} />
                </label>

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
                      minLength="6"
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

                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Confirm Password</span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={confirmPassword}
                    onChange={onChange}
                    required
                    minLength="6"
                    className={inputClass}
                  />
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#081B26] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#0B5D3B] disabled:opacity-60"
                >
                  {loading ? 'Creating account...' : 'Create Account'}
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

              <p className="mt-6 border-t border-[#F0F2F0] pt-5 text-center text-sm text-[#52626D]">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-[#0B5D3B] hover:underline">
                  Sign In
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </PublicPageShell>
  );
};

export default Register;
