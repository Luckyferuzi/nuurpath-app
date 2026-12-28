import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from '../lib/api';
import {
  StaffCardSection,
  StaffEmptyState,
  StaffInfoPill,
  StaffPageShell,
} from './staff/WorkspacePrimitives.jsx';

function reorderServices(services, startIndex, endIndex) {
  const updated = [...services];
  const [movedService] = updated.splice(startIndex, 1);
  updated.splice(endIndex, 0, movedService);
  return updated;
}

const defaultFormData = {
  title: '',
  description: '',
  icon: '',
};

const ManageServices = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [formData, setFormData] = useState(defaultFormData);
  const [submitting, setSubmitting] = useState(false);
  const [reorderingId, setReorderingId] = useState(null);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axios.get('/services');
      setServices(Array.isArray(response.data) ? response.data : []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to load services.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const filteredServices = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return services;
    return services.filter((service) =>
      [service.title, service.description, service.icon].some((field) =>
        String(field || '').toLowerCase().includes(term)
      )
    );
  }, [services, searchTerm]);

  const openCreateModal = () => {
    setEditingServiceId(null);
    setFormData(defaultFormData);
    setError('');
    setShowModal(true);
  };

  const openEditModal = (service) => {
    setEditingServiceId(service.id);
    setFormData({
      title: service.title || '',
      description: service.description || '',
      icon: service.icon || '',
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setFeedback('');

    try {
      if (editingServiceId) {
        await axios.put(`/services/${editingServiceId}`, formData);
        setFeedback('Service updated.');
      } else {
        await axios.post('/services', formData);
        setFeedback('Service created.');
      }
      setShowModal(false);
      await fetchServices();
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Unable to save service.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (service) => {
    if (!window.confirm(`Delete "${service.title}"?`)) return;
    try {
      setError('');
      await axios.delete(`/services/${service.id}`);
      setFeedback(`Deleted "${service.title}".`);
      await fetchServices();
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to delete service.');
    }
  };

  const handleMove = async (serviceId, direction) => {
    const currentIndex = services.findIndex((s) => s.id === serviceId);
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (currentIndex === -1 || targetIndex < 0 || targetIndex >= services.length) return;

    const previousServices = services;
    const reordered = reorderServices(services, currentIndex, targetIndex);
    setServices(reordered);
    setReorderingId(serviceId);
    setError('');

    try {
      await axios.put('/services/reorder', { orderedIds: reordered.map((s) => s.id) });
      setFeedback('Public display order updated.');
    } catch (err) {
      setServices(previousServices);
      setError(err.response?.data?.msg || 'Failed to update order.');
    } finally {
      setReorderingId(null);
    }
  };

  return (
    <StaffPageShell
      eyebrow="Catalog"
      title="Visas & Services"
      description="Manage public visa, passport, ticketing, and travel support listings shown to customers."
      actions={(
        <>
          <Link
            to="/admin/service-inquiries"
            className="rounded-full border border-[#E4E8E5] bg-white px-4 py-2 text-xs font-semibold text-[#081B26] hover:border-[#081B26]"
          >
            View Requests
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#0D2B3E]"
          >
            + Add Service
          </button>
        </>
      )}
    >
      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-[#0B5D3B]">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {error && !showModal && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <StaffCardSection>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6D7C75]">
            {services.length} listed service{services.length === 1 ? '' : 's'}
          </p>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search services..."
            className="w-full rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none sm:w-72"
          />
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#4A5A53]">Loading services...</div>
          ) : filteredServices.length === 0 ? (
            <StaffEmptyState
              title="No services listed"
              description="Add visa processing, passport support, or custom advisory items to show customers."
              action={(
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold text-white"
                >
                  + Add Service
                </button>
              )}
            />
          ) : (
            <div className="divide-y divide-[#E4E8E5]">
              {filteredServices.map((service) => {
                const index = services.findIndex((s) => s.id === service.id);
                const isFirst = index === 0;
                const isLast = index === services.length - 1;

                return (
                  <div
                    key={service.id}
                    className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#9A7422]">#{index + 1}</span>
                        <h3 className="font-display text-xl font-semibold text-[#081B26]">{service.title}</h3>
                        {service.icon ? (
                          <StaffInfoPill tone="accent">{service.icon}</StaffInfoPill>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm leading-6 text-[#52626D]">{service.description}</p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {!searchTerm && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleMove(service.id, 'up')}
                            disabled={isFirst || reorderingId === service.id}
                            className="rounded-lg border border-[#E4E8E5] bg-white px-2.5 py-1 text-xs font-semibold text-[#081B26] hover:border-[#081B26] disabled:opacity-40"
                            title="Move up"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(service.id, 'down')}
                            disabled={isLast || reorderingId === service.id}
                            className="rounded-lg border border-[#E4E8E5] bg-white px-2.5 py-1 text-xs font-semibold text-[#081B26] hover:border-[#081B26] disabled:opacity-40"
                            title="Move down"
                          >
                            ↓
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(service)}
                        className="rounded-full border border-[#E4E8E5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#081B26] hover:border-[#081B26]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(service)}
                        className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </StaffCardSection>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B26]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E4E8E5] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#081B26]">
                {editingServiceId ? 'Edit Service' : 'Add Service'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-xs font-semibold text-[#4A5A53] hover:text-[#081B26]"
              >
                Close
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#081B26]">Service Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Visa Assistance"
                  className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm focus:border-[#081B26] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#081B26]">Tag / Icon Label</label>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData((p) => ({ ...p, icon: e.target.value }))}
                  placeholder="Passport, Plane, Visa"
                  className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm focus:border-[#081B26] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#081B26]">Description *</label>
                <textarea
                  rows={4}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Clear explanation of what travelers receive..."
                  className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm focus:border-[#081B26] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-full border border-[#E4E8E5] px-4 py-2 text-xs font-semibold text-[#4A5A53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#0D2B3E] disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingServiceId ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffPageShell>
  );
};

export default ManageServices;
