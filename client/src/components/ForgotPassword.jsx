import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from '../lib/api';
import { PublicPageShell } from './PublicPageShell.jsx';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      const res = await axios.post('/auth/forgot-password', { email });
      setMessage(res.data.msg);
    } catch (err) {
      setError(err.response?.data?.msg || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicPageShell background="stone" contentClassName="py-14 sm:py-20">
      <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white shadow-[0_14px_40px_rgba(8,27,38,0.08)]">
        <div className="p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9A7422]">Password Recovery</p>
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#081B26]">Forgot Password</h1>
          <p className="mt-2 text-sm text-[#52626D]">
            Enter the email linked to your account to receive reset instructions.
          </p>

          {message && (
            <div className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-[#0B5D3B]">
              {message}
            </div>
          )}
          {error && (
            <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Email Address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] focus:border-[#0B5694] focus:outline-none focus:ring-2 focus:ring-[#0B5694]/15"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#081B26] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#0B5D3B] disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>

          <p className="mt-6 border-t border-[#F0F2F0] pt-4 text-center text-sm">
            <Link to="/login" className="font-medium text-[#0B5694] hover:underline">
              ← Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </PublicPageShell>
  );
};

export default ForgotPassword;
