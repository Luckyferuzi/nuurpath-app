import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios, { resolveBackendUrl } from '../lib/api';
import { StaffCardSection, StaffEmptyState, StaffFilterPills, StaffInfoPill, StaffPageShell } from './staff/WorkspacePrimitives.jsx';

const PACKAGE_TYPE_OPTIONS = [
  'Umrah',
  'Hajj',
  'Holiday',
  'Flight Support',
  'Family Travel',
  'Business Travel',
  'Custom Package',
];

const EMPTY_FORM = {
  title: '',
  description: '',
  price: '',
  destination: '',
  duration: '',
  type: 'Umrah',
  itinerary: '',
  isFeatured: false,
  featuredOrder: '',
};

function getPkgId(pkg) {
  return pkg?._id || pkg?.id;
}

function isPilgrimageType(type) {
  const val = String(type || '').toLowerCase();
  return val.includes('umrah') || val.includes('hajj');
}

function parseItinerary(value) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item, idx) => ({
      id: item?.id || `day-${Date.now()}-${idx}`,
      day: item?.day || idx + 1,
      title: item?.title || '',
      location: item?.location || '',
      description: item?.description || '',
      image: item?.image || '',
    }));
  } catch {
    return [];
  }
}

function parseStops(value) {
  if (!Array.isArray(value)) return [];
  return value.map((stop, idx) => ({
    id: stop?.id || `stop-${Date.now()}-${idx}`,
    order: stop?.order || idx + 1,
    city: stop?.city || '',
    stayLabel: stop?.stayLabel || '',
    accommodation: stop?.accommodation || '',
    notes: stop?.notes || '',
    image: stop?.image || '',
  }));
}

const ManagePackages = () => {
  const [packages, setPackages] = useState([]);
  const [orderDraft, setOrderDraft] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');
  const [journeyStops, setJourneyStops] = useState([]);
  const [itineraryDays, setItineraryDays] = useState([]);
  const [showRouteSection, setShowRouteSection] = useState(false);
  const [showItinerarySection, setShowItinerarySection] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [uploadingDayIndex, setUploadingDayIndex] = useState(null);

  const fetchPackages = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axios.get('/packages');
      const list = Array.isArray(res.data) ? res.data : [];
      setPackages(list);
      setOrderDraft(list);
    } catch (err) {
      console.error('Error loading packages:', err);
      setError('Failed to load packages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const hasOrderChanges = useMemo(
    () => orderDraft.map(getPkgId).join(',') !== packages.map(getPkgId).join(','),
    [orderDraft, packages],
  );

  const filteredPackages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orderDraft.filter((pkg) => {
      if (filter === 'pilgrimage' && !isPilgrimageType(pkg.type)) return false;
      if (filter === 'travel' && isPilgrimageType(pkg.type)) return false;
      if (filter === 'featured' && !pkg.isFeatured) return false;
      if (!q) return true;
      return [pkg.title, pkg.destination, pkg.type, pkg.duration].filter(Boolean).join(' ').toLowerCase().includes(q);
    });
  }, [orderDraft, filter, search]);

  const filterCounts = useMemo(() => ([
    { value: 'all', label: 'All', count: orderDraft.length },
    { value: 'pilgrimage', label: 'Hajj & Umrah', count: orderDraft.filter((p) => isPilgrimageType(p.type)).length },
    { value: 'travel', label: 'Travel & Tours', count: orderDraft.filter((p) => !isPilgrimageType(p.type)).length },
    { value: 'featured', label: 'Featured', count: orderDraft.filter((p) => p.isFeatured).length },
  ]), [orderDraft]);

  const openCreateDrawer = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setImageFile(null);
    setExistingImageUrl('');
    setJourneyStops([]);
    setItineraryDays([]);
    setShowRouteSection(false);
    setShowItinerarySection(false);
    setError('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (pkg) => {
    const parsedStops = parseStops(pkg.journeyStops);
    const parsedDays = parseItinerary(pkg.itinerary);
    setEditingId(getPkgId(pkg));
    setFormData({
      title: pkg.title || '',
      description: pkg.description || '',
      price: pkg.price ?? '',
      destination: pkg.destination || '',
      duration: pkg.duration || '',
      type: pkg.type || 'Umrah',
      itinerary: pkg.itinerary || '',
      isFeatured: Boolean(pkg.isFeatured),
      featuredOrder: pkg.featuredOrder ?? '',
    });
    setImageFile(null);
    setExistingImageUrl(Array.isArray(pkg.images) && pkg.images.length > 0 ? resolveBackendUrl(pkg.images[0]) : '');
    setJourneyStops(parsedStops);
    setItineraryDays(parsedDays);
    setShowRouteSection(parsedStops.length > 0);
    setShowItinerarySection(parsedDays.length > 0);
    setError('');
    setDrawerOpen(true);
  };

  const moveRow = (id, direction) => {
    setOrderDraft((prev) => {
      const idx = prev.findIndex((item) => getPkgId(item) === id);
      if (idx < 0) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSaveOrder = async () => {
    try {
      setSavingOrder(true);
      setFeedback('');
      const payload = orderDraft.map((pkg, index) => ({
        id: getPkgId(pkg),
        displayOrder: index + 1,
        isFeatured: Boolean(pkg.isFeatured),
        featuredOrder: pkg.isFeatured ? (pkg.featuredOrder || index + 1) : null,
      }));
      await axios.put('/packages/reorder', { packages: payload });
      await fetchPackages();
      setFeedback('Package display order saved.');
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to save package order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleToggleFeatured = async (pkg) => {
    const id = getPkgId(pkg);
    const nextFeatured = !pkg.isFeatured;
    try {
      setFeedback('');
      await axios.put(`/packages/${id}`, {
        isFeatured: nextFeatured ? 'true' : 'false',
        featuredOrder: nextFeatured ? (pkg.featuredOrder || 1) : '',
      });
      await fetchPackages();
      setFeedback(`${pkg.title} ${nextFeatured ? 'added to' : 'removed from'} featured highlights.`);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to update featured flag.');
    }
  };

  const handleDelete = async (pkg) => {
    if (!window.confirm(`Delete package "${pkg.title}"?`)) return;
    try {
      await axios.delete(`/packages/${getPkgId(pkg)}`);
      await fetchPackages();
      setFeedback(`Deleted "${pkg.title}".`);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to delete package.');
    }
  };

  const handleDayImageUpload = async (index, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setUploadingDayIndex(index);
      const fd = new FormData();
      fd.append('image', file);
      const res = await axios.post('/packages/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setItineraryDays((prev) =>
        prev.map((d, idx) => (idx === index ? { ...d, image: res.data?.url || '' } : d)),
      );
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to upload itinerary image.');
    } finally {
      setUploadingDayIndex(null);
      event.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim() || !String(formData.price).trim() || !formData.destination.trim() || !formData.duration.trim()) {
      setError('Please complete title, destination, duration, price, and description.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      const finalItinerary = itineraryDays.length > 0
        ? JSON.stringify(itineraryDays.map((day, idx) => ({
            day: idx + 1,
            title: day.title,
            description: day.description,
            location: day.location || '',
            image: day.image || '',
          })))
        : formData.itinerary;

      const finalStops = JSON.stringify(journeyStops.map((stop, idx) => ({
        order: idx + 1,
        city: stop.city,
        stayLabel: stop.stayLabel || '',
        accommodation: stop.accommodation || '',
        notes: stop.notes || '',
        image: stop.image || '',
      })));

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        price: formData.price,
        destination: formData.destination.trim(),
        duration: formData.duration.trim(),
        type: formData.type,
        itinerary: finalItinerary,
        journeyStops: finalStops,
        isFeatured: formData.isFeatured ? 'true' : 'false',
      };
      if (formData.isFeatured && formData.featuredOrder !== '') {
        payload.featuredOrder = formData.featuredOrder;
      }

      if (imageFile) {
        const fd = new FormData();
        Object.entries(payload).forEach(([k, v]) => fd.append(k, v));
        fd.append('image', imageFile);
        if (editingId) await axios.put(`/packages/${editingId}`, fd);
        else await axios.post('/packages', fd);
      } else if (editingId) {
        await axios.put(`/packages/${editingId}`, payload);
      } else {
        await axios.post('/packages', payload);
      }

      setDrawerOpen(false);
      await fetchPackages();
      setFeedback(editingId ? 'Package updated successfully.' : 'Package created successfully.');
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to save package.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StaffPageShell
      eyebrow="Catalog"
      title="Packages"
      description="Create, edit, feature, and order Hajj, Umrah, and Halal Travel packages."
      actions={
        <>
          {hasOrderChanges && (
            <button
              type="button"
              onClick={handleSaveOrder}
              disabled={savingOrder}
              className="rounded-full bg-[#0B5D3B] px-5 py-2 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
            >
              {savingOrder ? 'Saving Order...' : 'Save Order Changes'}
            </button>
          )}
          <Link
            to="/admin/package-bookings"
            className="rounded-full border border-[#E4E8E5] bg-white px-4 py-2 text-xs font-semibold text-[#081B26] hover:border-[#081B26]"
          >
            View Requests
          </Link>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#0D2B3E]"
          >
            + New Package
          </button>
        </>
      }
    >
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-[#0B5D3B] flex justify-between items-center">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="text-xs underline">Dismiss</button>
        </div>
      )}

      {error && !drawerOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <StaffCardSection>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <StaffFilterPills options={filterCounts} value={filter} onChange={setFilter} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search packages..."
            className="w-full md:w-64 rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#4A5A53]">Loading packages...</div>
          ) : filteredPackages.length === 0 ? (
            <StaffEmptyState
              title="No packages found"
              description="Create your first Hajj, Umrah, or Halal Travel package to display on the website."
              action={
                <button type="button" onClick={openCreateDrawer} className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold text-white">
                  Create Package
                </button>
              }
            />
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {filteredPackages.map((pkg) => {
                  const id = getPkgId(pkg);
                  const pilgrimage = isPilgrimageType(pkg.type);
                  const thumb = Array.isArray(pkg.images) && pkg.images[0] ? resolveBackendUrl(pkg.images[0]) : '';
                  return (
                    <div key={id} className="rounded-xl border border-[#E4E8E5] bg-white p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        {thumb ? (
                          <img src={thumb} alt={pkg.title} className="h-14 w-16 rounded-lg object-cover border border-[#E4E8E5] shrink-0" />
                        ) : (
                          <div className="h-14 w-16 rounded-lg bg-[#F7F8F6] border border-[#E4E8E5] shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StaffInfoPill tone={pilgrimage ? 'accent' : 'info'}>{pkg.type}</StaffInfoPill>
                            <span className="text-xs font-semibold text-[#0B5D3B]">
                              ${Number(pkg.price || 0).toLocaleString()}
                            </span>
                          </div>
                          <div className="mt-1 font-semibold text-[#081B26]">{pkg.title}</div>
                          <div className="text-xs text-[#6D7C75]">
                            {[pkg.destination, pkg.duration].filter(Boolean).join(' · ')}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E8E5] pt-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(pkg)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            pkg.isFeatured
                              ? 'bg-amber-50 text-[#9A7422] border border-[#C49A3D]/40'
                              : 'bg-[#F7F8F6] text-[#6D7C75] border border-[#E4E8E5]'
                          }`}
                        >
                          {pkg.isFeatured ? `Featured #${pkg.featuredOrder || 1}` : 'Set Featured'}
                        </button>
                        <div className="inline-flex items-center gap-1.5">
                          {filter === 'all' && !search && (
                            <>
                              <button
                                type="button"
                                onClick={() => moveRow(id, -1)}
                                className="rounded border border-[#E4E8E5] bg-white px-2 py-1 text-xs"
                                title="Move up"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                onClick={() => moveRow(id, 1)}
                                className="rounded border border-[#E4E8E5] bg-white px-2 py-1 text-xs"
                                title="Move down"
                              >
                                ↓
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditDrawer(pkg)}
                            className="rounded-full border border-[#E4E8E5] bg-white px-3 py-1 text-xs font-semibold text-[#081B26]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(pkg)}
                            className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700"
                          >
                            Delete
                          </button>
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
                      <th className="py-3 pr-2">Order</th>
                      <th className="py-3 pr-3">Package</th>
                      <th className="py-3 pr-3">Category</th>
                      <th className="py-3 pr-3">Destination</th>
                      <th className="py-3 pr-3">Price</th>
                      <th className="py-3 pr-3">Featured</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E8E5]">
                    {filteredPackages.map((pkg) => {
                      const id = getPkgId(pkg);
                      const pilgrimage = isPilgrimageType(pkg.type);
                      const thumb = Array.isArray(pkg.images) && pkg.images[0] ? resolveBackendUrl(pkg.images[0]) : '';
                      return (
                        <tr key={id} className="hover:bg-[#F7F8F6]/70">
                          <td className="py-3 pr-2 whitespace-nowrap">
                            {filter === 'all' && !search && (
                              <div className="inline-flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => moveRow(id, -1)}
                                  className="rounded border border-[#E4E8E5] bg-white px-2 py-0.5 text-xs hover:border-[#081B26]"
                                  title="Move up"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveRow(id, 1)}
                                  className="rounded border border-[#E4E8E5] bg-white px-2 py-0.5 text-xs hover:border-[#081B26]"
                                  title="Move down"
                                >
                                  ↓
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-3">
                              {thumb ? (
                                <img src={thumb} alt={pkg.title} className="h-11 w-14 rounded-lg object-cover border border-[#E4E8E5] shrink-0" />
                              ) : (
                                <div className="h-11 w-14 rounded-lg bg-[#F7F8F6] border border-[#E4E8E5] shrink-0" />
                              )}
                              <div>
                                <div className="font-semibold text-[#081B26]">{pkg.title}</div>
                                <div className="text-xs text-[#6D7C75]">{pkg.duration}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <StaffInfoPill tone={pilgrimage ? 'accent' : 'info'}>{pkg.type}</StaffInfoPill>
                          </td>
                          <td className="py-3 pr-3 text-[#4A5A53]">{pkg.destination}</td>
                          <td className="py-3 pr-3 font-semibold text-[#0B5D3B]">
                            ${Number(pkg.price || 0).toLocaleString()}
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleFeatured(pkg)}
                              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                pkg.isFeatured
                                  ? 'bg-amber-50 text-[#9A7422] border border-[#C49A3D]/40'
                                  : 'bg-[#F7F8F6] text-[#6D7C75] border border-[#E4E8E5] hover:text-[#081B26]'
                              }`}
                            >
                              {pkg.isFeatured ? `Featured #${pkg.featuredOrder || 1}` : 'Set Featured'}
                            </button>
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => openEditDrawer(pkg)}
                                className="rounded-full border border-[#E4E8E5] bg-white px-3.5 py-1 text-xs font-semibold text-[#081B26] hover:border-[#081B26]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(pkg)}
                                className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                              >
                                Delete
                              </button>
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
      </StaffCardSection>

      {/* Create / Edit Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#081B26]/45 backdrop-blur-xs">
          <div className="h-full w-full max-w-2xl overflow-y-auto bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E4E8E5] bg-white px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9A7422]">
                  {editingId ? 'Edit Offering' : 'New Offering'}
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#081B26]">
                  {editingId ? formData.title || 'Update Package' : 'Create Travel Package'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full border border-[#E4E8E5] px-4 py-1.5 text-xs font-semibold text-[#4A5A53] hover:text-[#081B26]"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-6">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Package Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g., Ramadhan Umrah 2026 or Zanzibar Halal Family Escape"
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Category *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2.5 text-sm"
                  >
                    {PACKAGE_TYPE_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Starting Price (USD) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData((p) => ({ ...p, price: e.target.value }))}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Destination *</label>
                  <input
                    type="text"
                    required
                    value={formData.destination}
                    onChange={(e) => setFormData((p) => ({ ...p, destination: e.target.value }))}
                    placeholder="Makkah & Madinah, Istanbul, Zanzibar..."
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Duration *</label>
                  <input
                    type="text"
                    required
                    value={formData.duration}
                    onChange={(e) => setFormData((p) => ({ ...p, duration: e.target.value }))}
                    placeholder="e.g., 10 Nights / 11 Days"
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={formData.description}
                    onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-wrap items-center gap-6 rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-4 py-3">
                  <label className="flex items-center gap-2 text-sm font-medium text-[#081B26]">
                    <input
                      type="checkbox"
                      checked={formData.isFeatured}
                      onChange={(e) =>
                        setFormData((p) => ({
                          ...p,
                          isFeatured: e.target.checked,
                          featuredOrder: e.target.checked ? p.featuredOrder || 1 : '',
                        }))
                      }
                    />
                    Feature on homepage
                  </label>
                  {formData.isFeatured && (
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-semibold text-[#4A5A53]">Display Position:</label>
                      <input
                        type="number"
                        min="1"
                        value={formData.featuredOrder}
                        onChange={(e) => setFormData((p) => ({ ...p, featuredOrder: e.target.value }))}
                        className="w-20 rounded-lg border border-[#E4E8E5] bg-white px-2.5 py-1 text-sm"
                      />
                    </div>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Cover Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-[#4A5A53]"
                  />
                  {existingImageUrl && !imageFile && (
                    <img src={existingImageUrl} alt="Current cover" className="mt-2 h-24 w-36 rounded-lg object-cover border border-[#E4E8E5]" />
                  )}
                </div>
              </div>

              {/* Optional Multi-City Route Stops */}
              <div className="rounded-2xl border border-[#E4E8E5]">
                <button
                  type="button"
                  onClick={() => setShowRouteSection((s) => !s)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#081B26]"
                >
                  <span>Route Stops & Stays ({journeyStops.length})</span>
                  <span className="text-xs text-[#0B5694]">{showRouteSection ? 'Hide' : 'Configure'}</span>
                </button>
                {showRouteSection && (
                  <div className="space-y-3 border-t border-[#E4E8E5] p-4 bg-[#F7F8F6]">
                    {journeyStops.map((stop, idx) => (
                      <div key={stop.id} className="rounded-xl border border-[#E4E8E5] bg-white p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#9A7422]">Stop {idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => setJourneyStops((p) => p.filter((_, i) => i !== idx))}
                            className="text-xs text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="City (e.g., Madinah)"
                            value={stop.city}
                            onChange={(e) => setJourneyStops((p) => p.map((s, i) => (i === idx ? { ...s, city: e.target.value } : s)))}
                            className="rounded-lg border border-[#E4E8E5] px-2.5 py-1.5 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Stay duration (e.g., 4 Nights)"
                            value={stop.stayLabel}
                            onChange={(e) => setJourneyStops((p) => p.map((s, i) => (i === idx ? { ...s, stayLabel: e.target.value } : s)))}
                            className="rounded-lg border border-[#E4E8E5] px-2.5 py-1.5 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Hotel / Accommodation"
                            value={stop.accommodation}
                            onChange={(e) => setJourneyStops((p) => p.map((s, i) => (i === idx ? { ...s, accommodation: e.target.value } : s)))}
                            className="rounded-lg border border-[#E4E8E5] px-2.5 py-1.5 text-sm sm:col-span-2"
                          />
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setJourneyStops((p) => [...p, { id: `stop-${Date.now()}`, city: '', stayLabel: '', accommodation: '', notes: '' }])}
                      className="rounded-full border border-[#081B26] px-4 py-1.5 text-xs font-semibold text-[#081B26]"
                    >
                      + Add City Stop
                    </button>
                  </div>
                )}
              </div>

              {/* Optional Day-by-Day Itinerary */}
              <div className="rounded-2xl border border-[#E4E8E5]">
                <button
                  type="button"
                  onClick={() => setShowItinerarySection((s) => !s)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#081B26]"
                >
                  <span>Day-by-Day Itinerary ({itineraryDays.length} days)</span>
                  <span className="text-xs text-[#0B5694]">{showItinerarySection ? 'Hide' : 'Configure'}</span>
                </button>
                {showItinerarySection && (
                  <div className="space-y-3 border-t border-[#E4E8E5] p-4 bg-[#F7F8F6]">
                    {itineraryDays.map((day, idx) => (
                      <div key={day.id} className="rounded-xl border border-[#E4E8E5] bg-white p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#0B5D3B]">Day {idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => setItineraryDays((p) => p.filter((_, i) => i !== idx))}
                            className="text-xs text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="Day title"
                            value={day.title}
                            onChange={(e) => setItineraryDays((p) => p.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d)))}
                            className="rounded-lg border border-[#E4E8E5] px-2.5 py-1.5 text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Location"
                            value={day.location}
                            onChange={(e) => setItineraryDays((p) => p.map((d, i) => (i === idx ? { ...d, location: e.target.value } : d)))}
                            className="rounded-lg border border-[#E4E8E5] px-2.5 py-1.5 text-sm"
                          />
                          <textarea
                            rows={2}
                            placeholder="Activities & schedule"
                            value={day.description}
                            onChange={(e) => setItineraryDays((p) => p.map((d, i) => (i === idx ? { ...d, description: e.target.value } : d)))}
                            className="rounded-lg border border-[#E4E8E5] px-2.5 py-1.5 text-sm sm:col-span-2"
                          />
                          <div className="sm:col-span-2 flex items-center gap-3 text-xs">
                            <input type="file" accept="image/*" onChange={(e) => handleDayImageUpload(idx, e)} />
                            {uploadingDayIndex === idx && <span className="text-[#0B5694]">Uploading...</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setItineraryDays((p) => [...p, { id: `day-${Date.now()}`, title: '', location: '', description: '', image: '' }])}
                      className="rounded-full border border-[#081B26] px-4 py-1.5 text-xs font-semibold text-[#081B26]"
                    >
                      + Add Day
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E4E8E5] pt-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-full border border-[#E4E8E5] px-5 py-2.5 text-xs font-semibold text-[#4A5A53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[#081B26] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#0D2B3E] disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffPageShell>
  );
};

export default ManagePackages;
