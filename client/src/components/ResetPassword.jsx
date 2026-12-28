import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from '../lib/api';
import { PublicPageShell } from './PublicPageShell.jsx';

const inputClass =
  'w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] focus:border-[#0B5694] focus:outline-none focus:ring-2 focus:ring-[#0B5694]/15';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setMessage('');
    setError('');

    try {
      const res = await axios.post(`/auth/reset-password/${token}`, { password });
      setMessage(res.data.msg);
      setTimeout(() => navigate('/login'), 3000);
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
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#081B26]">Set a new password</h1>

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

          {!message && (
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">New Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength="6"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Confirm Password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength="6"
                  className={inputClass}
                />
              </label>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#081B26] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#0B5D3B] disabled:opacity-60"
              >
                {loading ? 'Resetting...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicPageShell>
  );
};

export default ResetPassword;
