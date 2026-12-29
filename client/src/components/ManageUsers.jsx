import React, { useCallback, useEffect, useState } from 'react';
import axios from '../lib/api';
import { useAuth } from '../contexts/AuthContext.jsx';
import { formatAdminDate } from '../lib/staffRequestUtils.js';
import { StaffCardSection, StaffEmptyState, StaffFilterPills, StaffInfoPill, StaffPageShell } from './staff/WorkspacePrimitives.jsx';

function getRoleBadgeTone(role) {
  const normalized = String(role || '').toLowerCase();
  if (normalized === 'admin') return 'dark';
  if (normalized === 'manager') return 'warm';
  return 'neutral';
}

function getRoleLabel(role) {
  const normalized = String(role || '').toLowerCase();
  if (normalized === 'admin') return 'Admin';
  if (normalized === 'manager') return 'Manager';
  return 'Customer';
}

const ManageUsers = () => {
  const { user: currentUser, refreshSessionWithToken } = useAuth();
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState({ all: 0, staff: 0, customers: 0, manager: 0, admin: 0 });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  const [roleFilter, setRoleFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'user' });
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async (page = currentPage, search = searchQuery, role = roleFilter) => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      params.set('page', String(page));
      if (search.trim()) params.set('search', search.trim());
      if (role && role !== 'all') params.set('role', role);

      const response = await axios.get(`/users?${params.toString()}`);
      const data = response.data || {};
      setUsers(Array.isArray(data.users) ? data.users : []);
      setCurrentPage(data.currentPage || page);
      setTotalPages(Math.max(1, data.totalPages || 1));
      setTotalUsers(data.totalUsers || 0);
      if (data.counts) {
        setCounts(data.counts);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load accounts.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, roleFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
      setCurrentPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    fetchUsers(currentPage, searchQuery, roleFilter);
  }, [currentPage, searchQuery, roleFilter, fetchUsers]);

  const filterOptions = [
    { value: 'all', label: 'All Accounts', count: counts.all },
    { value: 'staff', label: 'Staff', count: counts.staff },
    { value: 'customers', label: 'Customers', count: counts.customers },
    { value: 'manager', label: 'Managers', count: counts.manager },
    { value: 'admin', label: 'Admins', count: counts.admin },
  ];

  const openModalForCreate = (defaultRole = 'user') => {
    setEditingId(null);
    setFormData({ name: '', email: '', password: '', role: defaultRole });
    setError('');
    setShowModal(true);
  };

  const openModalForEdit = (account) => {
    setEditingId(account.id);
    setFormData({
      name: account.name || '',
      email: account.email || '',
      password: '',
      role: String(account.role || 'user').toLowerCase(),
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setFeedback('');
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        role: formData.role,
      };
      if (formData.password) {
        payload.password = formData.password;
      }

      if (editingId) {
        const res = await axios.put(`/users/${editingId}`, payload);
        if (res.data?.token && typeof refreshSessionWithToken === 'function') {
          await refreshSessionWithToken(res.data.token);
        } else if (currentUser?.id && String(editingId) === String(currentUser.id) && typeof refreshSessionWithToken === 'function') {
          await refreshSessionWithToken(null);
        }
        setFeedback('Account updated.');
      } else {
        await axios.post('/users', payload);
        setFeedback('Account created.');
      }
      setShowModal(false);
      await fetchUsers(currentPage, searchQuery, roleFilter);
    } catch (err) {
      setError(err.response?.data?.msg || err.response?.data?.message || 'Unable to save account.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (account) => {
    if (currentUser?.id && String(account.id) === String(currentUser.id)) {
      setError('You cannot delete your own active session account.');
      return;
    }
    if (!window.confirm(`Delete account "${account.name || account.email}"?`)) return;

    try {
      await axios.delete(`/users/${account.id}`);
      setFeedback(`Deleted ${account.email}.`);
      await fetchUsers(currentPage, searchQuery, roleFilter);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to delete account.');
    }
  };

  return (
    <StaffPageShell
      eyebrow="Team & Access"
      title="Accounts"
      description={`Manage ${counts.all} registered accounts (${counts.staff} staff members and ${counts.customers} customers).`}
      actions={
        <>
          <button
            type="button"
            onClick={() => openModalForCreate('manager')}
            className="rounded-full border border-[#E4E8E5] bg-white px-4 py-2 text-xs font-semibold text-[#081B26] hover:border-[#081B26]"
          >
            + Add Manager
          </button>
          <button
            type="button"
            onClick={() => openModalForCreate('user')}
            className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#0D2B3E]"
          >
            + Add Customer
          </button>
        </>
      }
    >
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-[#0B5D3B] flex justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="text-xs underline">Dismiss</button>
        </div>
      )}

      {error && !showModal && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <StaffCardSection>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <StaffFilterPills
            options={filterOptions}
            value={roleFilter}
            onChange={(nextRole) => {
              setRoleFilter(nextRole);
              setCurrentPage(1);
            }}
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search all users by name or email..."
            className="w-full md:w-72 rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#4A5A53]">Loading accounts...</div>
          ) : users.length === 0 ? (
            <StaffEmptyState
              title="No matching accounts"
              description="Adjust your search or role filter."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setRoleFilter('all');
                    setCurrentPage(1);
                  }}
                  className="rounded-full border border-[#E4E8E5] px-4 py-2 text-xs font-semibold text-[#081B26]"
                >
                  Clear Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {users.map((account) => {
                  const isSelf = currentUser?.id && String(account.id) === String(currentUser.id);
                  return (
                    <div key={account.id} className="rounded-xl border border-[#E4E8E5] bg-white p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#081B26]">
                            {account.name || 'Unnamed User'}
                            {isSelf && <span className="ml-1.5 text-xs text-[#9A7422]">(You)</span>}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-[#4A5A53]">{account.email}</div>
                        </div>
                        <StaffInfoPill tone={getRoleBadgeTone(account.role)}>{getRoleLabel(account.role)}</StaffInfoPill>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E4E8E5] pt-2.5">
                        <span className="text-[11px] text-[#6D7C75]">Joined {formatAdminDate(account.createdAt)}</span>
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => openModalForEdit(account)}
                            className="rounded-full border border-[#E4E8E5] bg-white px-3 py-1 text-xs font-semibold text-[#081B26]"
                          >
                            Edit
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => handleDelete(account)}
                              className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E8E5] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D7C75]">
                      <th className="py-3 pr-3">Name</th>
                      <th className="py-3 pr-3">Email</th>
                      <th className="py-3 pr-3">Role</th>
                      <th className="py-3 pr-3">Created</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E8E5]">
                    {users.map((account) => {
                      const isSelf = currentUser?.id && String(account.id) === String(currentUser.id);
                      return (
                        <tr key={account.id} className="hover:bg-[#F7F8F6]/70">
                          <td className="py-3 pr-3 font-semibold text-[#081B26]">
                            {account.name || 'Unnamed User'}
                            {isSelf && <span className="ml-2 text-xs text-[#9A7422]">(You)</span>}
                          </td>
                          <td className="py-3 pr-3 text-[#4A5A53]">{account.email}</td>
                          <td className="py-3 pr-3">
                            <StaffInfoPill tone={getRoleBadgeTone(account.role)}>{getRoleLabel(account.role)}</StaffInfoPill>
                          </td>
                          <td className="py-3 pr-3 text-xs text-[#6D7C75]">{formatAdminDate(account.createdAt)}</td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => openModalForEdit(account)}
                                className="rounded-full border border-[#E4E8E5] bg-white px-3.5 py-1 text-xs font-semibold text-[#081B26] hover:border-[#081B26]"
                              >
                                Edit
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(account)}
                                  className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {totalPages > 1 && (
          <div className="mt-5 flex items-center justify-between border-t border-[#E4E8E5] pt-4 text-xs text-[#4A5A53]">
            <span>
              Page {currentPage} of {totalPages} ({totalUsers} matching)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-[#E4E8E5] px-4 py-1.5 font-semibold text-[#081B26] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-full border border-[#E4E8E5] px-4 py-1.5 font-semibold text-[#081B26] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </StaffCardSection>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B26]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E4E8E5] pb-3 mb-4">
              <h2 className="font-display text-2xl font-semibold text-[#081B26]">
                {editingId ? 'Edit Account' : 'Create Account'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-xs font-semibold text-[#4A5A53]">
                Close
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#081B26]">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#081B26]">Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#081B26]">
                  Password {editingId ? '(Leave blank to keep current)' : '*'}
                </label>
                <input
                  type="password"
                  required={!editingId}
                  minLength={6}
                  value={formData.password}
                  onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                  className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#081B26]">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData((p) => ({ ...p, role: e.target.value }))}
                  className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                >
                  <option value="user">Customer</option>
                  <option value="manager">Manager</option>
                  {editingId && <option value="admin">Admin</option>}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-full border border-[#E4E8E5] px-4 py-2 text-xs font-semibold text-[#4A5A53]">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#0D2B3E] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffPageShell>
  );
};

export default ManageUsers;
