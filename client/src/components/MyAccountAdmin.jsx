import React, { useEffect, useState } from 'react';
import axios from '../lib/api';
import { useAuth } from '../contexts/AuthContext.jsx';
import { StaffCardSection, StaffInfoPill, StaffPageShell } from './staff/WorkspacePrimitives.jsx';

const MyAccountAdmin = () => {
  const { user, refreshSessionWithToken } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user]);

  const role = String(user?.role || '').toLowerCase();
  const roleLabel = role === 'admin' ? 'Admin' : 'Manager';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFeedback('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Full name is required.');
      return;
    }

    if (!trimmedEmail) {
      setError('Email address is required.');
      return;
    }

    if (!currentPassword) {
      setError('Enter your current password to confirm these changes.');
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    try {
      setSaving(true);
      const response = await axios.put('/auth/me/credentials', {
        name: trimmedName,
        email: trimmedEmail,
        currentPassword,
        ...(newPassword ? { newPassword } : {}),
      });

      if (response.data?.token && typeof refreshSessionWithToken === 'function') {
        await refreshSessionWithToken(response.data.token);
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback('Your sign-in email and account credentials have been updated.');
    } catch (err) {
      setError(err.response?.data?.msg || err.response?.data?.message || 'Unable to update account credentials.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StaffPageShell
      eyebrow="Personal Security"
      title="My Account"
      description="Change your own display name, sign-in email address, or staff password securely."
    >
      {feedback && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-[#0B5D3B]">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="max-w-2xl">
        <StaffCardSection
          title="Sign-In Credentials"
          description="Your current session stays active after saving. Use the updated email or password the next time you sign in."
          actions={<StaffInfoPill tone={role === 'admin' ? 'dark' : 'warm'}>{roleLabel}</StaffInfoPill>}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="admin-account-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#4A5A53]">
                  Full Name
                </label>
                <input
                  id="admin-account-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-account-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#4A5A53]">
                  Sign-In Email
                </label>
                <input
                  id="admin-account-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[#E4E8E5] bg-[#F7F8F6] p-4 space-y-4">
              <div>
                <label htmlFor="admin-current-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#081B26]">
                  Current Password *
                </label>
                <input
                  id="admin-current-password"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Required to authorize changes"
                  className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3.5 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="admin-new-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#4A5A53]">
                    New Password (Optional)
                  </label>
                  <input
                    id="admin-new-password"
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Leave blank to keep current"
                    className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3.5 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="admin-confirm-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#4A5A53]">
                    Confirm New Password
                  </label>
                  <input
                    id="admin-confirm-password"
                    type="password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3.5 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#081B26] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#0B5D3B] disabled:opacity-60"
              >
                {saving ? 'Updating...' : 'Save Account Changes'}
              </button>
            </div>
          </form>
        </StaffCardSection>
      </div>
    </StaffPageShell>
  );
};

export default MyAccountAdmin;
