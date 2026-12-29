import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext.jsx';
import {
  getOperationalStatusLabel,
  getOperationalStatusOptions,
} from '../../lib/operationalPipeline.js';
import {
  getStaffDisplayName,
  getStaffRoleLabel,
  isOwnedByCurrentStaff,
} from '../../lib/staffOwnership.js';
import {
  matchesCreatedAtWindow,
  STAFF_TIME_WINDOW_OPTIONS,
} from '../../lib/staffFilters.js';
import {
  formatAdminDate,
  formatAdminDateTime,
  openProtectedStaffFile,
} from '../../lib/staffRequestUtils.js';
import {
  buildConsultationLeadFollowUpMessage,
  buildDirectWhatsAppUrl,
  buildFlightLeadFollowUpMessage,
  buildPackageLeadFollowUpMessage,
  buildServiceLeadFollowUpMessage,
} from '../../lib/whatsapp.js';
import {
  StaffCardSection,
  StaffDetailRow,
  StaffEmptyState,
  StaffInfoPill,
  StaffPageShell,
  StaffSectionTabs,
  StaffStatusPill,
} from './WorkspacePrimitives.jsx';

const QUICK_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'new', label: 'New' },
  { value: 'mine', label: 'My queue' },
  { value: 'unassigned', label: 'Unassigned' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'documents', label: 'Waiting documents' },
  { value: 'follow-up', label: 'In follow-up' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'closed', label: 'Closed' },
];

const DEPT_CONFIG = {
  packages: {
    label: 'Package',
    tone: 'accent',
    updateUrl: (id) => `/package-bookings/${id}`,
    deleteUrl: (id) => `/package-bookings/${id}`,
  },
  flights: {
    label: 'Flight',
    tone: 'info',
    updateUrl: (id) => `/flights/${id}`,
    deleteUrl: (id) => `/flights/${id}`,
  },
  services: {
    label: 'Visa / Service',
    tone: 'warm',
    updateUrl: (id) => `/services/inquiries/${id}`,
    deleteUrl: null,
  },
  consultations: {
    label: 'Consultation',
    tone: 'dark',
    updateUrl: (id) => `/appointments/private/${id}`,
    deleteUrl: (id) => `/appointments/private/${id}`,
  },
};

function normalizePackageItem(b) {
  const missingDocs = Array.isArray(b?.missingInformation)
    ? b.missingInformation.length > 0
    : Boolean(b?.isWaitingForDocuments);
  return {
    uid: `packages-${b.id}`,
    id: b.id,
    type: 'packages',
    customerName: b.contactName || b.user?.name || 'Customer',
    customerEmail: b.contactEmail || b.user?.email || '',
    customerPhone: b.contactPhone || b.user?.contactInfo || '',
    subject: b.packageTitle || b.package?.title || b.packageTitleSnapshot || 'Package Request',
    subtext: `${b.passengers || 1} traveler(s)${b.departureCity || b.locationFrom ? ` · From ${b.departureCity || b.locationFrom}` : ''}`,
    scheduleLabel: b.travelDate ? formatAdminDate(b.travelDate) : 'Date TBD',
    status: getOperationalStatusLabel(b.status),
    assignedStaff: b.assignedStaff || null,
    assignedStaffId: b.assignedStaffId || b.assignedStaff?.id || null,
    isUnassigned: Boolean(b.isUnassigned ?? !(b.assignedStaffId || b.assignedStaff?.id)),
    isOverdueFollowUp: Boolean(b.isOverdueFollowUp),
    isWaitingForDocuments: Boolean(b.isWaitingForDocuments || missingDocs),
    createdAt: b.createdAt,
    daysSinceLastAction: b.daysSinceLastAction,
    adminNotes: b.adminNotes || '',
    lastUpdatedBy: b.lastUpdatedBy || null,
    raw: b,
  };
}

function normalizeFlightItem(f) {
  return {
    uid: `flights-${f.id}`,
    id: f.id,
    type: 'flights',
    customerName: f.contactName || f.user?.name || 'Traveler',
    customerEmail: f.contactEmail || f.user?.email || '',
    customerPhone: f.contactPhone || f.user?.contactInfo || '',
    subject: `${f.from || 'Origin'} → ${f.to || 'Destination'}`,
    subtext: `${f.tripType || (f.returnDate ? 'Round Trip' : 'One Way')} · ${f.passengers || 1} pax · ${f.travelClass || 'Economy'}`,
    scheduleLabel: f.departureDate ? formatAdminDate(f.departureDate) : 'Flexible',
    status: getOperationalStatusLabel(f.status),
    assignedStaff: f.assignedStaff || null,
    assignedStaffId: f.assignedStaffId || f.assignedStaff?.id || null,
    isUnassigned: Boolean(f.isUnassigned ?? !(f.assignedStaffId || f.assignedStaff?.id)),
    isOverdueFollowUp: Boolean(f.isOverdueFollowUp),
    isWaitingForDocuments: false,
    createdAt: f.createdAt,
    daysSinceLastAction: f.daysSinceLastAction,
    adminNotes: f.adminNotes || '',
    lastUpdatedBy: f.lastUpdatedBy || null,
    raw: f,
  };
}

function normalizeServiceItem(s) {
  const docText = String(s.documentReadiness || s.documentStatus || '').toLowerCase();
  const status = getOperationalStatusLabel(s.status);
  const waitingDocs =
    status === 'Docs Requested' ||
    docText.includes('missing') ||
    docText.includes('need') ||
    docText.includes('expired') ||
    Boolean(s.isWaitingForDocuments);

  return {
    uid: `services-${s.id}`,
    id: s.id,
    type: 'services',
    customerName: s.contactName || s.user?.name || 'Client',
    customerEmail: s.contactEmail || s.user?.email || '',
    customerPhone: s.contactPhone || s.user?.contactInfo || '',
    subject: s.service?.title || s.serviceType || 'Visa & Passport Support',
    subtext: [s.country, s.applicants ? `${s.applicants} applicant(s)` : '', s.urgency].filter(Boolean).join(' · ') || 'Service inquiry',
    scheduleLabel: s.preferredDate ? formatAdminDate(s.preferredDate) : 'ASAP',
    status,
    assignedStaff: s.assignedStaff || null,
    assignedStaffId: s.assignedStaffId || s.assignedStaff?.id || null,
    isUnassigned: Boolean(s.isUnassigned ?? !(s.assignedStaffId || s.assignedStaff?.id)),
    isOverdueFollowUp: Boolean(s.isOverdueFollowUp),
    isWaitingForDocuments: waitingDocs,
    createdAt: s.createdAt,
    daysSinceLastAction: s.daysSinceLastAction,
    adminNotes: s.adminNotes || '',
    lastUpdatedBy: s.lastUpdatedBy || null,
    raw: s,
  };
}

function normalizeConsultationItem(c) {
  return {
    uid: `consultations-${c.id}`,
    id: c.id,
    type: 'consultations',
    customerName: c.name || c.user?.name || 'Client',
    customerEmail: c.email || c.user?.email || '',
    customerPhone: c.phone || c.user?.contactInfo || '',
    subject: 'Private Consultation',
    subtext: c.description ? (c.description.length > 68 ? `${c.description.slice(0, 65)}...` : c.description) : '1-on-1 Advisory Session',
    scheduleLabel: [c.date, c.time].filter(Boolean).join(' · ') || 'Unscheduled',
    status: getOperationalStatusLabel(c.status),
    assignedStaff: c.assignedStaff || null,
    assignedStaffId: c.assignedStaffId || c.assignedStaff?.id || null,
    isUnassigned: Boolean(c.isUnassigned ?? !(c.assignedStaffId || c.assignedStaff?.id)),
    isOverdueFollowUp: Boolean(c.isOverdueFollowUp),
    isWaitingForDocuments: false,
    createdAt: c.createdAt,
    daysSinceLastAction: c.daysSinceLastAction,
    adminNotes: c.adminNotes || '',
    lastUpdatedBy: c.lastUpdatedBy || null,
    raw: c,
  };
}

function buildWhatsAppFollowUpUrl(item) {
  if (!item?.customerPhone) return '';
  const r = item.raw || {};
  let msg = '';

  if (item.type === 'packages') {
    msg = buildPackageLeadFollowUpMessage({
      contactName: item.customerName,
      requestId: item.id,
      packageTitle: item.subject,
      status: item.status,
      travelDate: r.travelDate,
      passengers: r.passengers,
    });
  } else if (item.type === 'flights') {
    msg = buildFlightLeadFollowUpMessage({
      contactName: item.customerName,
      requestId: item.id,
      status: item.status,
      from: r.from,
      to: r.to,
      departureDate: r.departureDate,
      returnDate: r.returnDate,
    });
  } else if (item.type === 'services') {
    msg = buildServiceLeadFollowUpMessage({
      contactName: item.customerName,
      requestId: item.id,
      status: item.status,
      serviceTitle: item.subject,
      country: r.country,
    });
  } else {
    msg = buildConsultationLeadFollowUpMessage({
      contactName: item.customerName,
      requestId: item.id,
      status: item.status,
      date: r.date,
      time: r.time,
    });
  }

  return buildDirectWhatsAppUrl(item.customerPhone, msg);
}

function matchesQuickFilter(item, filter, currentUserId) {
  const status = item.status;
  switch (filter) {
    case 'new':
      return status === 'New';
    case 'mine':
      return isOwnedByCurrentStaff({ assignedStaffId: item.assignedStaffId, assignedStaff: item.assignedStaff }, currentUserId);
    case 'unassigned':
      return item.isUnassigned;
    case 'overdue':
      return item.isOverdueFollowUp;
    case 'documents':
      return item.isWaitingForDocuments;
    case 'follow-up':
      return ['Contacted', 'Qualified', 'Quoted', 'WhatsApp Follow-up', 'Docs Received'].includes(status);
    case 'confirmed':
      return status === 'Confirmed Offline';
    case 'completed':
      return status === 'Completed';
    case 'closed':
      return ['Cancelled', 'Lost'].includes(status);
    default:
      return true;
  }
}

function escapeCsvCell(value) {
  const text = String(value ?? '').replace(/"/g, '""');
  return `"${text}"`;
}

const RequestsWorkspace = ({ defaultTab = 'all' }) => {
  const { user } = useAuth();
  const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
  const currentUserId = user?.id;

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [items, setItems] = useState([]);
  const [packages, setPackages] = useState([]);
  const [staffDirectory, setStaffDirectory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFeedback, setStatusFeedback] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [quickFilter, setQuickFilter] = useState('all');
  const [timeWindow, setTimeWindow] = useState('all');

  const [selectedUid, setSelectedUid] = useState('');
  const [inspectorForm, setInspectorForm] = useState({
    status: 'New',
    assignedStaffId: '',
    adminNotes: '',
  });
  const [savingInspector, setSavingInspector] = useState(false);
  const [openingDoc, setOpeningDoc] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addMode, setAddMode] = useState('package');
  const [addForm, setAddForm] = useState({
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    packageId: '',
    travelDate: '',
    passengers: 1,
    date: '',
    time: '10:00',
    description: '',
    status: 'New',
    assignedStaffId: '',
    adminNotes: '',
  });
  const [savingAdd, setSavingAdd] = useState(false);

  useEffect(() => {
    setActiveTab(defaultTab || 'all');
  }, [defaultTab]);

  const loadWorkspaceData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [pkgRes, fltRes, srvRes, conRes, catalogRes, staffRes] = await Promise.all([
        axios.get('/package-bookings'),
        axios.get('/flights'),
        axios.get('/services/inquiries'),
        axios.get('/appointments/private'),
        axios.get('/packages').catch(() => ({ data: [] })),
        axios.get('/admin/staff-directory').catch(() => ({ data: [] })),
      ]);

      const pkgList = Array.isArray(pkgRes.data) ? pkgRes.data : pkgRes.data?.bookings || [];
      const fltList = Array.isArray(fltRes.data) ? fltRes.data : [];
      const srvList = Array.isArray(srvRes.data) ? srvRes.data : [];
      const conList = Array.isArray(conRes.data) ? conRes.data : [];

      const combined = [
        ...pkgList.map(normalizePackageItem),
        ...fltList.map(normalizeFlightItem),
        ...srvList.map(normalizeServiceItem),
        ...conList.map(normalizeConsultationItem),
      ].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

      setItems(combined);
      setPackages(Array.isArray(catalogRes.data) ? catalogRes.data : []);
      setStaffDirectory(Array.isArray(staffRes.data) ? staffRes.data : []);
    } catch (err) {
      console.error('Failed to load requests workspace:', err);
      setError('Unable to load customer requests right now. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const selectedItem = useMemo(
    () => items.find((item) => item.uid === selectedUid) || null,
    [items, selectedUid],
  );

  useEffect(() => {
    if (selectedItem) {
      setInspectorForm({
        status: selectedItem.status || 'New',
        assignedStaffId: selectedItem.assignedStaffId ? String(selectedItem.assignedStaffId) : '',
        adminNotes: selectedItem.adminNotes || '',
      });
    }
  }, [selectedItem]);

  const tabCounts = useMemo(() => ({
    all: items.length,
    packages: items.filter((i) => i.type === 'packages').length,
    flights: items.filter((i) => i.type === 'flights').length,
    services: items.filter((i) => i.type === 'services').length,
    consultations: items.filter((i) => i.type === 'consultations').length,
  }), [items]);

  const departmentTabs = [
    { value: 'all', label: 'All Requests', count: tabCounts.all },
    { value: 'packages', label: 'Packages', count: tabCounts.packages },
    { value: 'flights', label: 'Flights', count: tabCounts.flights },
    { value: 'services', label: 'Visas & Services', count: tabCounts.services },
    { value: 'consultations', label: 'Consultations', count: tabCounts.consultations },
  ];

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return items.filter((item) => {
      if (activeTab !== 'all' && item.type !== activeTab) return false;
      if (!matchesQuickFilter(item, quickFilter, currentUserId)) return false;
      if (!matchesCreatedAtWindow(item.createdAt, timeWindow)) return false;

      if (!query) return true;

      const haystack = [
        item.customerName,
        item.customerEmail,
        item.customerPhone,
        item.subject,
        item.subtext,
        item.adminNotes,
        item.status,
        String(item.id),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [items, activeTab, quickFilter, timeWindow, searchTerm, currentUserId]);

  const handleSaveInspector = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;

    const cfg = DEPT_CONFIG[selectedItem.type];
    try {
      setSavingInspector(true);
      setStatusFeedback('');
      await axios.put(cfg.updateUrl(selectedItem.id), {
        status: inspectorForm.status,
        assignedStaffId: inspectorForm.assignedStaffId === '' ? null : Number(inspectorForm.assignedStaffId),
        adminNotes: inspectorForm.adminNotes,
      });
      await loadWorkspaceData();
      setStatusFeedback(`Updated ${cfg.label} #${selectedItem.id}.`);
    } catch (err) {
      setStatusFeedback(err.response?.data?.msg || err.response?.data?.message || 'Unable to save request update.');
    } finally {
      setSavingInspector(false);
    }
  };

  const handleClaimItem = async (item) => {
    if (!currentUserId || !item) return;
    const cfg = DEPT_CONFIG[item.type];
    try {
      setSavingInspector(true);
      await axios.put(cfg.updateUrl(item.id), { assignedStaffId: currentUserId });
      await loadWorkspaceData();
      setStatusFeedback(`Assigned ${cfg.label} #${item.id} to you.`);
    } catch (err) {
      setStatusFeedback(err.response?.data?.msg || 'Unable to assign request.');
    } finally {
      setSavingInspector(false);
    }
  };

  const handleDeleteItem = async (item) => {
    if (!isAdmin || !item) return;
    const cfg = DEPT_CONFIG[item.type];
    if (!cfg.deleteUrl) return;
    if (!window.confirm(`Delete ${cfg.label} #${item.id} for ${item.customerName}?`)) return;

    try {
      setSavingInspector(true);
      await axios.delete(cfg.deleteUrl(item.id));
      setSelectedUid('');
      await loadWorkspaceData();
      setStatusFeedback(`Deleted ${cfg.label} #${item.id}.`);
    } catch (err) {
      setStatusFeedback(err.response?.data?.msg || 'Unable to delete request.');
    } finally {
      setSavingInspector(false);
    }
  };

  const handleViewPassport = async (url, download = false) => {
    if (!url) return;
    try {
      setOpeningDoc(true);
      await openProtectedStaffFile(url, { download });
    } catch (err) {
      setStatusFeedback('Could not open passport document.');
    } finally {
      setOpeningDoc(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Department', 'ID', 'Customer', 'Email', 'Phone', 'Summary', 'Schedule', 'Status', 'Owner', 'Created'];
    const rows = filteredItems.map((item) => [
      DEPT_CONFIG[item.type].label,
      item.id,
      item.customerName,
      item.customerEmail,
      item.customerPhone,
      item.subject,
      item.scheduleLabel,
      item.status,
      getStaffDisplayName(item.assignedStaff) || 'Unassigned',
      formatAdminDateTime(item.createdAt),
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nuurpath-requests-${activeTab}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      setSavingAdd(true);
      setStatusFeedback('');

      if (addMode === 'package') {
        await axios.post('/package-bookings', {
          packageId: Number(addForm.packageId),
          contactName: addForm.contactName,
          contactEmail: addForm.contactEmail,
          contactPhone: addForm.contactPhone,
          travelDate: addForm.travelDate || undefined,
          passengers: Number(addForm.passengers) || 1,
          status: addForm.status,
          assignedStaffId: addForm.assignedStaffId ? Number(addForm.assignedStaffId) : undefined,
          adminNotes: addForm.adminNotes || undefined,
        });
      } else {
        const res = await axios.post('/appointments/private', {
          name: addForm.contactName,
          email: addForm.contactEmail,
          phone: addForm.contactPhone,
          date: addForm.date,
          time: addForm.time,
          description: addForm.description,
        });
        if (res.data?.id && (addForm.status !== 'New' || addForm.assignedStaffId || addForm.adminNotes)) {
          await axios.put(`/appointments/private/${res.data.id}`, {
            status: addForm.status,
            assignedStaffId: addForm.assignedStaffId ? Number(addForm.assignedStaffId) : undefined,
            adminNotes: addForm.adminNotes || undefined,
          });
        }
      }

      setShowAddModal(false);
      setAddForm({
        contactName: '',
        contactEmail: '',
        contactPhone: '',
        packageId: packages[0]?.id ? String(packages[0].id) : '',
        travelDate: '',
        passengers: 1,
        date: '',
        time: '10:00',
        description: '',
        status: 'New',
        assignedStaffId: '',
        adminNotes: '',
      });
      await loadWorkspaceData();
      setStatusFeedback('Created new manual request.');
    } catch (err) {
      setStatusFeedback(err.response?.data?.msg || err.response?.data?.message || 'Unable to create request.');
    } finally {
      setSavingAdd(false);
    }
  };

  return (
    <StaffPageShell
      eyebrow="Requests Desk"
      title="Customer Requests"
      description="Manage Hajj & Umrah packages, Halal Travel bookings, flights, visas & passports, and consultations from one queue."
      actions={
        <>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredItems.length === 0}
            className="rounded-full border border-[#E4E8E5] bg-white px-4 py-2 text-xs font-semibold text-[#081B26] transition hover:border-[#081B26] disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setAddForm((prev) => ({ ...prev, packageId: prev.packageId || (packages[0]?.id ? String(packages[0].id) : '') }));
              setShowAddModal(true);
            }}
            className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#0D2B3E]"
          >
            + Add Request
          </button>
        </>
      }
    >
      {statusFeedback && (
        <div className="rounded-xl border border-[#E4E8E5] bg-white px-4 py-3 text-sm font-medium text-[#081B26] shadow-xs flex items-center justify-between gap-3">
          <span>{statusFeedback}</span>
          <button type="button" onClick={() => setStatusFeedback('')} className="text-xs text-[#6D7C75] hover:text-[#081B26]">Dismiss</button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <StaffSectionTabs tabs={departmentTabs} value={activeTab} onChange={setActiveTab} />

      <StaffCardSection>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search customer, destination, phone, email, ID..."
            className="w-full rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-4 py-2.5 text-sm text-[#081B26] placeholder:text-[#6D7C75] focus:border-[#081B26] focus:bg-white focus:outline-none"
          />
          <select
            value={quickFilter}
            onChange={(e) => setQuickFilter(e.target.value)}
            className="rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none"
          >
            {QUICK_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select
            value={timeWindow}
            onChange={(e) => setTimeWindow(e.target.value)}
            className="rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none"
          >
            {STAFF_TIME_WINDOW_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#4A5A53]">Loading customer requests...</div>
          ) : filteredItems.length === 0 ? (
            <StaffEmptyState
              title="No matching requests"
              description="Try clearing a filter or switching departments to see more inquiries."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setQuickFilter('all');
                    setTimeWindow('all');
                    setActiveTab('all');
                  }}
                  className="rounded-full border border-[#E4E8E5] bg-white px-4 py-2 text-xs font-semibold text-[#081B26]"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {filteredItems.map((item) => {
                  const cfg = DEPT_CONFIG[item.type];
                  const isSelected = selectedUid === item.uid;
                  return (
                    <div
                      key={item.uid}
                      onClick={() => setSelectedUid(item.uid)}
                      className={`cursor-pointer rounded-xl border p-4 transition ${
                        isSelected
                          ? 'border-[#081B26] bg-[#F7F8F6]'
                          : 'border-[#E4E8E5] bg-white hover:border-[#C49A3D]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StaffInfoPill tone={cfg.tone}>{cfg.label}</StaffInfoPill>
                          <span className="text-[11px] font-medium text-[#6D7C75]">#{item.id}</span>
                        </div>
                        <StaffStatusPill status={item.status} />
                      </div>
                      <div className="mt-2.5">
                        <div className="font-semibold text-[#081B26]">{item.customerName}</div>
                        {(item.customerPhone || item.customerEmail) && (
                          <div className="text-xs text-[#4A5A53]">{item.customerPhone || item.customerEmail}</div>
                        )}
                      </div>
                      <div className="mt-2 rounded-lg bg-[#F7F8F6] px-3 py-2">
                        <div className="truncate text-xs font-semibold text-[#081B26]">{item.subject}</div>
                        <div className="mt-0.5 truncate text-[11px] text-[#4A5A53]">
                          {item.subtext} · {item.scheduleLabel}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#4A5A53]">
                          <span>{getStaffDisplayName(item.assignedStaff) || 'Unassigned'}</span>
                          <span>· Sent {formatAdminDate(item.createdAt, 'Recently')}</span>
                          {item.isOverdueFollowUp && <StaffInfoPill tone="danger">Overdue</StaffInfoPill>}
                          {item.isWaitingForDocuments && <StaffInfoPill tone="warm">Docs</StaffInfoPill>}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedUid(item.uid);
                          }}
                          className="rounded-full bg-[#081B26] px-3.5 py-1.5 text-xs font-semibold text-white"
                        >
                          Manage
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E8E5] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D7C75]">
                      <th className="py-3 pr-3">Type</th>
                      <th className="py-3 pr-3">Customer</th>
                      <th className="py-3 pr-3">Request</th>
                      <th className="py-3 pr-3">Schedule</th>
                      <th className="py-3 pr-3">Owner</th>
                      <th className="py-3 pr-3">Status</th>
                      <th className="py-3 pr-3">Flags</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E8E5]">
                    {filteredItems.map((item) => {
                      const cfg = DEPT_CONFIG[item.type];
                      const isSelected = selectedUid === item.uid;
                      return (
                        <tr
                          key={item.uid}
                          onClick={() => setSelectedUid(item.uid)}
                          className={`cursor-pointer transition ${
                            isSelected ? 'bg-[#F7F8F6]' : 'hover:bg-[#F7F8F6]/70'
                          }`}
                        >
                          <td className="py-3.5 pr-3 align-top whitespace-nowrap">
                            <StaffInfoPill tone={cfg.tone}>{cfg.label}</StaffInfoPill>
                            <div className="mt-1 text-[11px] text-[#6D7C75]">#{item.id}</div>
                          </td>
                          <td className="py-3.5 pr-3 align-top">
                            <div className="font-semibold text-[#081B26]">{item.customerName}</div>
                            <div className="text-xs text-[#4A5A53]">{item.customerPhone || item.customerEmail}</div>
                          </td>
                          <td className="py-3.5 pr-3 align-top max-w-[260px]">
                            <div className="font-medium text-[#081B26] truncate">{item.subject}</div>
                            <div className="text-xs text-[#4A5A53] truncate">{item.subtext}</div>
                          </td>
                          <td className="py-3.5 pr-3 align-top whitespace-nowrap text-xs text-[#4A5A53]">
                            <div>{item.scheduleLabel}</div>
                            <div className="text-[11px] text-[#6D7C75]">Sent {formatAdminDate(item.createdAt, 'Recently')}</div>
                          </td>
                          <td className="py-3.5 pr-3 align-top whitespace-nowrap text-xs text-[#081B26]">
                            {getStaffDisplayName(item.assignedStaff) || <span className="text-[#6D7C75]">Unassigned</span>}
                          </td>
                          <td className="py-3.5 pr-3 align-top whitespace-nowrap">
                            <StaffStatusPill status={item.status} />
                          </td>
                          <td className="py-3.5 pr-3 align-top">
                            <div className="flex flex-wrap gap-1">
                              {item.isOverdueFollowUp && <StaffInfoPill tone="danger">Overdue</StaffInfoPill>}
                              {item.isWaitingForDocuments && <StaffInfoPill tone="warm">Docs</StaffInfoPill>}
                            </div>
                          </td>
                          <td className="py-3.5 text-right align-top whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedUid(item.uid);
                              }}
                              className="rounded-full border border-[#E4E8E5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#081B26] hover:border-[#081B26]"
                            >
                              Manage
                            </button>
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

      {/* Slide-over Inspector Drawer */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#081B26]/45 backdrop-blur-xs">
          <div className="relative h-full w-full max-w-xl overflow-y-auto bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E4E8E5] bg-white px-6 py-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StaffInfoPill tone={DEPT_CONFIG[selectedItem.type].tone}>
                    {DEPT_CONFIG[selectedItem.type].label} #{selectedItem.id}
                  </StaffInfoPill>
                  <StaffStatusPill status={selectedItem.status} />
                  {selectedItem.isOverdueFollowUp && <StaffInfoPill tone="danger">Overdue Follow-Up</StaffInfoPill>}
                </div>
                <h2 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">{selectedItem.customerName}</h2>
                <p className="text-xs text-[#4A5A53]">
                  {[selectedItem.customerEmail, selectedItem.customerPhone].filter(Boolean).join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUid('')}
                className="rounded-full border border-[#E4E8E5] px-3 py-1.5 text-xs font-semibold text-[#4A5A53] hover:text-[#081B26]"
              >
                Close
              </button>
            </div>

            <div className="space-y-6 p-6">
              {/* Quick contact & claim bar */}
              <div className="flex flex-wrap gap-2.5">
                {buildWhatsAppFollowUpUrl(selectedItem) && (
                  <a
                    href={buildWhatsAppFollowUpUrl(selectedItem)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center rounded-full bg-[#0B5D3B] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
                  >
                    WhatsApp Follow-Up
                  </a>
                )}
                {!isOwnedByCurrentStaff({ assignedStaffId: selectedItem.assignedStaffId, assignedStaff: selectedItem.assignedStaff }, currentUserId) && (
                  <button
                    type="button"
                    disabled={savingInspector}
                    onClick={() => handleClaimItem(selectedItem)}
                    className="rounded-full border border-[#081B26] px-4 py-2 text-xs font-semibold text-[#081B26] hover:bg-[#F7F8F6] disabled:opacity-50"
                  >
                    Assign to Me
                  </button>
                )}
                {isAdmin && DEPT_CONFIG[selectedItem.type].deleteUrl && (
                  <button
                    type="button"
                    disabled={savingInspector}
                    onClick={() => handleDeleteItem(selectedItem)}
                    className="ml-auto rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    Delete
                  </button>
                )}
              </div>

              {/* Quick Update Form */}
              <form onSubmit={handleSaveInspector} className="space-y-4 rounded-2xl border border-[#E4E8E5] bg-[#F7F8F6] p-5">
                <h3 className="font-display text-lg font-semibold text-[#081B26]">Follow-Up & Ownership</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#4A5A53]">Stage / Status</label>
                    <select
                      value={inspectorForm.status}
                      onChange={(e) => setInspectorForm((prev) => ({ ...prev, status: e.target.value }))}
                      className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                    >
                      {getOperationalStatusOptions().map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#4A5A53]">Assigned Staff</label>
                    <select
                      value={inspectorForm.assignedStaffId}
                      onChange={(e) => setInspectorForm((prev) => ({ ...prev, assignedStaffId: e.target.value }))}
                      className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                    >
                      <option value="">Unassigned</option>
                      {staffDirectory.map((member) => (
                        <option key={member.id} value={String(member.id)}>
                          {getStaffDisplayName(member)} ({getStaffRoleLabel(member.role)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-[#4A5A53]">Internal Notes</label>
                  <textarea
                    rows={3}
                    value={inspectorForm.adminNotes}
                    onChange={(e) => setInspectorForm((prev) => ({ ...prev, adminNotes: e.target.value }))}
                    placeholder="Record follow-up calls, quoted fare, missing documents, or promised next step..."
                    className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingInspector}
                  className="w-full rounded-full bg-[#081B26] py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#0D2B3E] disabled:opacity-50"
                >
                  {savingInspector ? 'Saving...' : 'Save Follow-Up Update'}
                </button>
              </form>

              {/* Request Details */}
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#081B26]">Request Details</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <StaffDetailRow label="Request Subject" value={selectedItem.subject} />
                  <StaffDetailRow label="Schedule" value={selectedItem.scheduleLabel} />

                  {selectedItem.type === 'packages' && (
                    <>
                      <StaffDetailRow label="Travelers" value={selectedItem.raw.passengers} />
                      <StaffDetailRow label="Departure City" value={selectedItem.raw.departureCity || selectedItem.raw.locationFrom} />
                      <StaffDetailRow label="Passport Number" value={selectedItem.raw.passportNumber} />
                      <StaffDetailRow label="Passport Expiry" value={selectedItem.raw.passportExpiryDate ? formatAdminDate(selectedItem.raw.passportExpiryDate) : ''} />
                      <StaffDetailRow label="Nationality" value={selectedItem.raw.nationality} />
                      <StaffDetailRow label="Date of Birth" value={selectedItem.raw.dateOfBirth ? formatAdminDate(selectedItem.raw.dateOfBirth) : ''} />
                    </>
                  )}

                  {selectedItem.type === 'flights' && (
                    <>
                      <StaffDetailRow label="Route" value={`${selectedItem.raw.from} → ${selectedItem.raw.to}`} />
                      <StaffDetailRow label="Trip Type" value={selectedItem.raw.tripType} />
                      <StaffDetailRow label="Return Date" value={selectedItem.raw.returnDate ? formatAdminDate(selectedItem.raw.returnDate) : 'One-way'} />
                      <StaffDetailRow label="Class & Travelers" value={`${selectedItem.raw.travelClass || 'Economy'} · ${selectedItem.raw.passengers} traveler(s)`} />
                    </>
                  )}

                  {selectedItem.type === 'services' && (
                    <>
                      <StaffDetailRow label="Destination / Country" value={selectedItem.raw.country} />
                      <StaffDetailRow label="Applicants" value={selectedItem.raw.applicants} />
                      <StaffDetailRow label="Urgency" value={selectedItem.raw.urgency} />
                      <StaffDetailRow label="Document Readiness" value={selectedItem.raw.documentReadiness || selectedItem.raw.documentStatus} />
                    </>
                  )}

                  {selectedItem.type === 'consultations' && (
                    <>
                      <StaffDetailRow label="Preferred Date" value={selectedItem.raw.date} />
                      <StaffDetailRow label="Preferred Time" value={selectedItem.raw.time} />
                    </>
                  )}
                </div>

                {(selectedItem.raw.customerNotes || selectedItem.raw.specialRequests || selectedItem.raw.message || selectedItem.raw.description) && (
                  <StaffDetailRow
                    label="Customer Notes"
                    value={selectedItem.raw.customerNotes || selectedItem.raw.specialRequests || selectedItem.raw.message || selectedItem.raw.description}
                    subtle
                  />
                )}

                {selectedItem.type === 'packages' && (selectedItem.raw.passportCopyUrl || selectedItem.raw.passportCopy) && (
                  <div className="rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D7C75]">Passport Document</div>
                      <div className="text-sm font-medium text-[#081B26]">Protected passport copy uploaded</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={openingDoc}
                        onClick={() => handleViewPassport(selectedItem.raw.passportCopyUrl || selectedItem.raw.passportCopy, false)}
                        className="rounded-full border border-[#081B26] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#081B26]"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        disabled={openingDoc}
                        onClick={() => handleViewPassport(selectedItem.raw.passportCopyUrl || selectedItem.raw.passportCopy, true)}
                        className="rounded-full bg-[#081B26] px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        Download
                      </button>
                    </div>
                  </div>
                )}

                {selectedItem.type === 'packages' && Array.isArray(selectedItem.raw.missingInformation) && selectedItem.raw.missingInformation.length > 0 && (
                  <StaffDetailRow
                    label="Missing Details"
                    value={selectedItem.raw.missingInformation.join(', ')}
                    subtle
                  />
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <StaffDetailRow label="Submitted" value={formatAdminDateTime(selectedItem.createdAt)} subtle />
                  <StaffDetailRow
                    label="Last Updated By"
                    value={selectedItem.lastUpdatedBy ? getStaffDisplayName(selectedItem.lastUpdatedBy) : 'Not updated yet'}
                    subtle
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Add Request Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081B26]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E4E8E5] pb-4 mb-5">
              <h2 className="font-display text-2xl font-semibold text-[#081B26]">Add Manual Request</h2>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-xs font-semibold text-[#4A5A53] hover:text-[#081B26]">
                Close
              </button>
            </div>

            <div className="mb-4 flex gap-2 rounded-xl bg-[#F7F8F6] p-1">
              <button
                type="button"
                onClick={() => setAddMode('package')}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold ${addMode === 'package' ? 'bg-[#081B26] text-white' : 'text-[#4A5A53]'}`}
              >
                Package Request
              </button>
              <button
                type="button"
                onClick={() => setAddMode('consultation')}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold ${addMode === 'consultation' ? 'bg-[#081B26] text-white' : 'text-[#4A5A53]'}`}
              >
                Private Consultation
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#081B26]">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={addForm.contactName}
                  onChange={(e) => setAddForm((p) => ({ ...p, contactName: e.target.value }))}
                  className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Email *</label>
                  <input
                    type="email"
                    required
                    value={addForm.contactEmail}
                    onChange={(e) => setAddForm((p) => ({ ...p, contactEmail: e.target.value }))}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Phone *</label>
                  <input
                    type="text"
                    required
                    value={addForm.contactPhone}
                    onChange={(e) => setAddForm((p) => ({ ...p, contactPhone: e.target.value }))}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {addMode === 'package' ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Package *</label>
                    <select
                      required
                      value={addForm.packageId}
                      onChange={(e) => setAddForm((p) => ({ ...p, packageId: e.target.value }))}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                    >
                      <option value="">Select package...</option>
                      {packages.map((pkg) => (
                        <option key={pkg.id} value={String(pkg.id)}>{pkg.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#081B26]">Preferred Travel Date</label>
                      <input
                        type="date"
                        value={addForm.travelDate}
                        onChange={(e) => setAddForm((p) => ({ ...p, travelDate: e.target.value }))}
                        className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#081B26]">Travelers *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={addForm.passengers}
                        onChange={(e) => setAddForm((p) => ({ ...p, passengers: e.target.value }))}
                        className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#081B26]">Date *</label>
                      <input
                        type="date"
                        required
                        value={addForm.date}
                        onChange={(e) => setAddForm((p) => ({ ...p, date: e.target.value }))}
                        className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#081B26]">Time *</label>
                      <input
                        type="time"
                        required
                        value={addForm.time}
                        onChange={(e) => setAddForm((p) => ({ ...p, time: e.target.value }))}
                        className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Topic / Notes *</label>
                    <textarea
                      rows={3}
                      required
                      value={addForm.description}
                      onChange={(e) => setAddForm((p) => ({ ...p, description: e.target.value }))}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Initial Status</label>
                  <select
                    value={addForm.status}
                    onChange={(e) => setAddForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                  >
                    {getOperationalStatusOptions().map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Assign Owner</label>
                  <select
                    value={addForm.assignedStaffId}
                    onChange={(e) => setAddForm((p) => ({ ...p, assignedStaffId: e.target.value }))}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                  >
                    <option value="">Default (me)</option>
                    {staffDirectory.map((m) => (
                      <option key={m.id} value={String(m.id)}>{getStaffDisplayName(m)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#081B26]">Internal Note</label>
                <textarea
                  rows={2}
                  value={addForm.adminNotes}
                  onChange={(e) => setAddForm((p) => ({ ...p, adminNotes: e.target.value }))}
                  className="w-full rounded-xl border border-[#E4E8E5] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="rounded-full border border-[#E4E8E5] px-4 py-2 text-xs font-semibold text-[#4A5A53]">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAdd}
                  className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#0D2B3E] disabled:opacity-50"
                >
                  {savingAdd ? 'Saving...' : 'Create Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StaffPageShell>
  );
};

export default RequestsWorkspace;
