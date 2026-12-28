import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from '../lib/api';
import { formatAdminDate } from '../lib/staffRequestUtils.js';
import {
  CAMPAIGN_AUDIENCE_OPTIONS,
  CAMPAIGN_TOKENS,
  EMPTY_CAMPAIGN_FORM,
  getAudienceCountForSelection,
  isCampaignReadyForPreview,
} from '../lib/newsletterCampaigns.js';
import {
  StaffCardSection,
  StaffEmptyState,
  StaffFilterPills,
  StaffInfoPill,
  StaffPageShell,
  StaffSectionTabs,
} from './staff/WorkspacePrimitives.jsx';
import NewsletterCampaignPreview from './newsletter/NewsletterCampaignPreview.jsx';
import NewsletterCampaignDraftCard from './newsletter/NewsletterCampaignDraftCard.jsx';
import NewsletterCampaignHistoryCard from './newsletter/NewsletterCampaignHistoryCard.jsx';

const SUBSCRIBER_FILTERS = [
  { value: 'all', label: 'All subscribers' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Unsubscribed' },
];

const NEWSLETTER_WORKSPACE_TABS = [
  { value: 'compose', label: 'Compose' },
  { value: 'drafts', label: 'Drafts' },
  { value: 'history', label: 'History' },
  { value: 'subscribers', label: 'Subscribers' },
];

const DEFAULT_PREVIEW_RECIPIENT = {
  id: 'neutral-preview',
  name: 'Valued Traveler',
  email: 'traveler@example.com',
  sourceLabel: 'Neutral preview',
};

const INITIAL_CAMPAIGN_FORM = { ...EMPTY_CAMPAIGN_FORM };

function normalizeComposerText(value) {
  return String(value || '').trim();
}

function buildCampaignSubmissionPayload(formData = {}) {
  const normalizedSubject = normalizeComposerText(formData.subject);
  const normalizedTitle = normalizeComposerText(formData.title) || normalizedSubject || 'Message from NuurPath';
  const normalizedInternalName = normalizeComposerText(formData.internalName) || normalizedSubject || normalizedTitle || 'Newsletter Draft';
  const normalizedSignature = normalizeComposerText(formData.signature) || INITIAL_CAMPAIGN_FORM.signature;

  return {
    ...formData,
    internalName: normalizedInternalName,
    title: normalizedTitle,
    signature: normalizedSignature,
  };
}

function buildQueryString({ currentPage, statusFilter, searchTerm }) {
  const params = new URLSearchParams();
  params.set('page', String(currentPage));
  params.set('limit', '12');

  if (statusFilter !== 'all') {
    params.set('status', statusFilter);
  }

  if (searchTerm.trim()) {
    params.set('search', searchTerm.trim());
  }

  return params.toString();
}

function getSubscriberFilterOptions(counts = {}) {
  return SUBSCRIBER_FILTERS.map((option) => {
    if (option.value === 'active') {
      return { ...option, count: counts.active || 0 };
    }

    if (option.value === 'inactive') {
      return { ...option, count: counts.inactive || 0 };
    }

    return { ...option, count: counts.total || 0 };
  });
}

function normalizeCampaignFormData(campaign = {}) {
  return {
    internalName: campaign.internalName || '',
    subject: campaign.subject || '',
    audienceType: campaign.audienceType || 'BOTH',
    messageType: campaign.messageType || 'PROFESSIONAL_UPDATE',
    greetingStyle: campaign.greetingStyle || 'DEAR',
    title: campaign.title || '',
    preheader: campaign.preheader || '',
    body: campaign.body || '',
    highlightTitle: campaign.highlightTitle || '',
    highlightBody: campaign.highlightBody || '',
    ctaLabel: campaign.ctaLabel || '',
    ctaUrl: campaign.ctaUrl || '',
    signature: campaign.signature || INITIAL_CAMPAIGN_FORM.signature,
  };
}

function getCampaignTabOptions(draftsCount, historyCount, subscribersCount) {
  return NEWSLETTER_WORKSPACE_TABS.map((tab) => {
    if (tab.value === 'drafts') {
      return { ...tab, count: draftsCount };
    }

    if (tab.value === 'history') {
      return { ...tab, count: historyCount };
    }

    if (tab.value === 'subscribers') {
      return { ...tab, count: subscribersCount };
    }

    return tab;
  });
}

const ManageNewsletter = () => {
  const [activePanel, setActivePanel] = useState('compose');
  const [subscribers, setSubscribers] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    thisMonth: 0,
  });
  const [audienceReadiness, setAudienceReadiness] = useState({
    subscribersReachable: 0,
    usersReachable: 0,
    combinedReachable: 0,
    suppressed: 0,
  });
  const [campaigns, setCampaigns] = useState([]);
  const [previewRecipients, setPreviewRecipients] = useState([DEFAULT_PREVIEW_RECIPIENT]);
  const [campaignForm, setCampaignForm] = useState(INITIAL_CAMPAIGN_FORM);
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  const [selectedPreviewRecipientId, setSelectedPreviewRecipientId] = useState(DEFAULT_PREVIEW_RECIPIENT.id);
  const [previewData, setPreviewData] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [campaignsLoading, setCampaignsLoading] = useState(true);
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [deletingCampaignId, setDeletingCampaignId] = useState(null);
  const [testingCampaignId, setTestingCampaignId] = useState(null);
  const [sendingCampaignId, setSendingCampaignId] = useState(null);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filteredTotal, setFilteredTotal] = useState(0);
  const [actionSubscriberId, setActionSubscriberId] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [copiedToken, setCopiedToken] = useState('');

  const fetchSubscribers = useCallback(async ({ withLoading = true } = {}) => {
    if (withLoading) {
      setLoading(true);
    }

    try {
      const queryString = buildQueryString({ currentPage, statusFilter, searchTerm });
      const response = await axios.get(`/newsletter?${queryString}`);
      const data = response.data || {};

      setSubscribers(Array.isArray(data.subscribers) ? data.subscribers : []);
      setCounts(data.counts || {
        total: data.total || 0,
        active: 0,
        inactive: 0,
        thisMonth: 0,
      });
      setAudienceReadiness(data.audienceReadiness || {
        subscribersReachable: 0,
        usersReachable: 0,
        combinedReachable: 0,
        suppressed: 0,
      });
      setCurrentPage(data.currentPage || 1);
      setTotalPages(data.totalPages || 1);
      setFilteredTotal(data.filteredTotal || 0);
      return data;
    } catch (err) {
      throw new Error(err.response?.data?.msg || err.message || 'Failed to load newsletter subscribers.');
    } finally {
      if (withLoading) {
        setLoading(false);
      }
    }
  }, [currentPage, searchTerm, statusFilter]);

  const fetchCampaignWorkspace = useCallback(async () => {
    setCampaignsLoading(true);

    try {
      const [campaignsResponse, recipientsResponse] = await Promise.all([
        axios.get('/newsletter/campaigns'),
        axios.get('/newsletter/preview-recipients'),
      ]);

      const nextCampaigns = Array.isArray(campaignsResponse.data?.campaigns) ? campaignsResponse.data.campaigns : [];
      const nextRecipients = [
        DEFAULT_PREVIEW_RECIPIENT,
        ...(Array.isArray(recipientsResponse.data?.recipients) ? recipientsResponse.data.recipients : []),
      ];

      setCampaigns(nextCampaigns);
      setPreviewRecipients(nextRecipients);
      setSelectedPreviewRecipientId((currentId) => (
        nextRecipients.some((recipient) => recipient.id === currentId)
          ? currentId
          : nextRecipients[0]?.id || DEFAULT_PREVIEW_RECIPIENT.id
      ));
      return nextCampaigns;
    } catch (err) {
      throw new Error(err.response?.data?.msg || err.message || 'Failed to load campaigns.');
    } finally {
      setCampaignsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadSubscribers = async () => {
      try {
        await fetchSubscribers();
        if (isMounted) {
          setError(null);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message);
        }
      }
    };

    loadSubscribers();

    return () => {
      isMounted = false;
    };
  }, [fetchSubscribers]);

  useEffect(() => {
    let isMounted = true;

    const loadCampaignWorkspace = async () => {
      try {
        await fetchCampaignWorkspace();
        if (isMounted) {
          setError(null);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError.message);
        }
      }
    };

    loadCampaignWorkspace();

    return () => {
      isMounted = false;
    };
  }, [fetchCampaignWorkspace]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const selectedPreviewRecipient = useMemo(() => (
    previewRecipients.find((recipient) => recipient.id === selectedPreviewRecipientId) || DEFAULT_PREVIEW_RECIPIENT
  ), [previewRecipients, selectedPreviewRecipientId]);

  const draftCampaigns = useMemo(
    () => campaigns.filter((campaign) => campaign.status === 'Draft'),
    [campaigns]
  );

  const historyCampaigns = useMemo(
    () => campaigns.filter((campaign) => campaign.status !== 'Draft'),
    [campaigns]
  );

  const selectedDraftCampaign = useMemo(() => (
    draftCampaigns.find((campaign) => campaign.id === selectedCampaignId) || null
  ), [draftCampaigns, selectedCampaignId]);

  const preparedCampaignForm = useMemo(
    () => buildCampaignSubmissionPayload(campaignForm),
    [campaignForm]
  );

  const campaignReadyForPreview = useMemo(
    () => isCampaignReadyForPreview(preparedCampaignForm),
    [preparedCampaignForm]
  );

  useEffect(() => {
    if (!campaignReadyForPreview) {
      setPreviewData(null);
      setPreviewError(null);
      return undefined;
    }

    const timeoutId = window.setTimeout(async () => {
      setPreviewLoading(true);
      setPreviewError(null);

      try {
        const response = await axios.post('/newsletter/campaigns/preview', {
          ...preparedCampaignForm,
          previewRecipient: selectedPreviewRecipient,
        });
        setPreviewData(response.data || null);
      } catch (err) {
        setPreviewError(err.response?.data?.msg || err.message || 'Preview is unavailable right now.');
      } finally {
        setPreviewLoading(false);
      }
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [campaignReadyForPreview, preparedCampaignForm, selectedPreviewRecipient]);

  const audienceCards = useMemo(() => ([
    {
      label: 'Subscribers Only',
      value: audienceReadiness.subscribersReachable || 0,
      description: 'Active subscriber emails currently reachable for future campaign delivery.',
    },
    {
      label: 'Users Only',
      value: audienceReadiness.usersReachable || 0,
      description: 'Registered customer accounts still open to future offer emails.',
    },
    {
      label: 'Both Together',
      value: audienceReadiness.combinedReachable || 0,
      description: 'Unique reachable emails after removing duplicates across users and subscribers.',
    },
    {
      label: 'Suppressed',
      value: audienceReadiness.suppressed || 0,
      description: 'Emails blocked from future campaign-style delivery after opt-out handling.',
    },
  ]), [audienceReadiness]);

  const workspaceTabs = useMemo(
    () => getCampaignTabOptions(draftCampaigns.length, historyCampaigns.length, counts.total || 0),
    [counts.total, draftCampaigns.length, historyCampaigns.length]
  );

  const selectedAudienceOption = useMemo(
    () => CAMPAIGN_AUDIENCE_OPTIONS.find((option) => option.value === campaignForm.audienceType) || CAMPAIGN_AUDIENCE_OPTIONS[0],
    [campaignForm.audienceType]
  );

  const selectedAudienceCount = useMemo(
    () => getAudienceCountForSelection(campaignForm.audienceType, audienceReadiness),
    [audienceReadiness, campaignForm.audienceType]
  );

  const canDeliverToAudience = campaignReadyForPreview && selectedAudienceCount > 0;

  const handleStatusChange = async (subscriber, isActive) => {
    setActionSubscriberId(subscriber.id);
    setError(null);
    setMessage(null);

    try {
      await axios.put(`/newsletter/${subscriber.id}/status`, { isActive });
      await Promise.all([
        fetchSubscribers({ withLoading: false }),
        fetchCampaignWorkspace(),
      ]);
      setMessage({
        type: 'success',
        text: isActive
          ? 'Subscriber has been reactivated.'
          : 'Subscriber has been marked as unsubscribed.',
      });
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to update subscriber status.');
    } finally {
      setActionSubscriberId(null);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setError(null);

    try {
      const queryString = buildQueryString({ currentPage, statusFilter, searchTerm });
      const response = await axios.get(`/newsletter/export?${queryString}`, {
        responseType: 'blob',
      });

      const downloadUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `newsletter_subscribers_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to export subscribers.');
    } finally {
      setExporting(false);
    }
  };

  const clearComposer = useCallback(() => {
    setSelectedCampaignId(null);
    setCampaignForm(INITIAL_CAMPAIGN_FORM);
    setPreviewError(null);
    setPreviewData(null);
  }, []);

  const resetComposer = useCallback(() => {
    clearComposer();
    setActivePanel('compose');
  }, [clearComposer]);

  const upsertCampaignInState = useCallback((campaignRecord) => {
    if (!campaignRecord?.id) {
      return;
    }

    setCampaigns((currentCampaigns) => {
      const nextCampaigns = [
        campaignRecord,
        ...currentCampaigns.filter((campaign) => campaign.id !== campaignRecord.id),
      ];

      return nextCampaigns.sort((firstCampaign, secondCampaign) => (
        new Date(secondCampaign.updatedAt || secondCampaign.createdAt || 0).getTime()
        - new Date(firstCampaign.updatedAt || firstCampaign.createdAt || 0).getTime()
      ));
    });
  }, []);

  const handleDeleteCampaign = async (campaign) => {
    const confirmed = window.confirm(`Delete the draft "${campaign.internalName}"?`);
    if (!confirmed) {
      return;
    }

    setDeletingCampaignId(campaign.id);
    setError(null);
    setMessage(null);

    try {
      await axios.delete(`/newsletter/campaigns/${campaign.id}`);
      setCampaigns((currentCampaigns) => currentCampaigns.filter((currentCampaign) => currentCampaign.id !== campaign.id));

      if (selectedCampaignId === campaign.id) {
        clearComposer();
        setActivePanel('compose');
      }

      setMessage({
        type: 'success',
        text: 'Campaign draft deleted.',
      });
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to delete campaign draft.');
    } finally {
      setDeletingCampaignId(null);
    }
  };

  const handleOpenCampaign = (campaign) => {
    setSelectedCampaignId(campaign.id);
    setCampaignForm(normalizeCampaignFormData(campaign));
    setPreviewError(null);
    setActivePanel('compose');
    setMessage(null);
  };

  const handleUseAsNewDraft = (campaign) => {
    setSelectedCampaignId(null);
    setCampaignForm(normalizeCampaignFormData(campaign));
    setPreviewError(null);
    setActivePanel('compose');
    setMessage({
      type: 'success',
      text: 'Campaign content loaded as a new draft.',
    });
  };

  const handleFieldChange = (field, value) => {
    setCampaignForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  };

  const persistCampaignDraft = useCallback(async () => {
    const response = selectedCampaignId
      ? await axios.put(`/newsletter/campaigns/${selectedCampaignId}`, preparedCampaignForm)
      : await axios.post('/newsletter/campaigns', preparedCampaignForm);
    const savedCampaign = response.data || {};
    setSelectedCampaignId(savedCampaign.id || selectedCampaignId || null);
    setCampaignForm(normalizeCampaignFormData(savedCampaign));
    upsertCampaignInState(savedCampaign);
    return savedCampaign;
  }, [preparedCampaignForm, selectedCampaignId, upsertCampaignInState]);

  const handleSaveCampaign = async () => {
    const wasEditing = Boolean(selectedCampaignId);
    setSavingCampaign(true);
    setError(null);
    setMessage(null);

    try {
      await persistCampaignDraft();
      setMessage({
        type: 'success',
        text: wasEditing ? 'Draft updated.' : 'Draft saved.',
      });
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to save campaign draft.');
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleSendTest = async () => {
    if (!campaignReadyForPreview) {
      setError('Add the subject and message before sending a test email.');
      return;
    }

    setTestingCampaignId(selectedCampaignId || 'new-draft');
    setError(null);
    setMessage(null);

    try {
      const savedCampaign = await persistCampaignDraft();
      const campaignId = savedCampaign.id;
      const response = await axios.post(`/newsletter/campaigns/${campaignId}/test-send`);
      upsertCampaignInState(response.data?.campaign);
      setMessage({
        type: 'success',
        text: response.data?.message || 'Test email sent.',
      });
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to send the test email.');
    } finally {
      setTestingCampaignId(null);
    }
  };

  const handleSendCampaign = async () => {
    if (!campaignReadyForPreview) {
      setError('Add the subject and message before sending this message.');
      return;
    }

    if (selectedAudienceCount <= 0) {
      setError('There are no reachable contacts in the selected audience right now.');
      return;
    }

    const confirmed = window.confirm('Send this campaign to the selected audience now?');
    if (!confirmed) {
      return;
    }

    setSendingCampaignId(selectedCampaignId || 'new-draft');
    setError(null);
    setMessage(null);

    try {
      const savedCampaign = await persistCampaignDraft();
      const campaignId = savedCampaign.id;
      const response = await axios.post(`/newsletter/campaigns/${campaignId}/send`);
      upsertCampaignInState(response.data?.campaign);
      clearComposer();
      setActivePanel('history');
      setMessage({
        type: 'success',
        text: response.data?.message || 'Campaign sent successfully.',
      });
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to send the campaign.');
      try {
        await fetchCampaignWorkspace();
      } catch (refreshError) {
        // Keep the original action error visible when the follow-up refresh also fails.
      }
    } finally {
      setSendingCampaignId(null);
    }
  };

  const handleCopyToken = async (token) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(token);
      }
      setCopiedToken(token);
      window.setTimeout(() => setCopiedToken(''), 1600);
    } catch (copyError) {
      setError('Token copy is unavailable in this browser. You can still type the token manually.');
    }
  };

  if (loading && subscribers.length === 0) {
    return <div className="p-10 text-center text-sm text-gray-500">Loading newsletter workspace...</div>;
  }

  return (
    <StaffPageShell
      eyebrow="Publishing"
      title="Newsletter"
      description="Prepare travel updates and manage subscriber records."
      actions={(
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/media-posts" className="rounded-full border border-[#E4E8E5] bg-white px-4 py-2 text-xs font-semibold text-[#081B26] hover:border-[#081B26]">
            Stories
          </Link>
          <Link to="/admin/reviews" className="rounded-full border border-[#E4E8E5] bg-white px-4 py-2 text-xs font-semibold text-[#081B26] hover:border-[#081B26]">
            Reviews
          </Link>
          <span className="rounded-full bg-[#081B26] px-4 py-2 text-xs font-semibold text-white">Newsletter</span>
          <button
            type="button"
            onClick={resetComposer}
            className="rounded-full border border-[#DCE2DE] bg-white px-4 py-2 text-xs font-semibold text-[#081B26] transition hover:bg-[#F7F8F6]"
          >
            New Draft
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="rounded-full bg-[#0B5D3B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#094c30] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      )}
    >
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className={`rounded-2xl px-5 py-4 text-sm ${message.type === 'success' ? 'border border-green-200 bg-green-50 text-green-700' : 'border border-red-200 bg-red-50 text-red-700'}`}>
          {message.text}
        </div>
      )}

      <StaffSectionTabs
        tabs={workspaceTabs}
        value={activePanel}
        onChange={setActivePanel}
      />

      {activePanel === 'compose' && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(360px,0.85fr)]">
          <div className="space-y-6">
            <StaffCardSection
              title="Send Message"
              description="Choose the audience, write the subject and message, then send a test or send the full message."
              actions={selectedCampaignId ? <StaffInfoPill tone="info">Draft #{selectedCampaignId}</StaffInfoPill> : <StaffInfoPill tone="neutral">New message</StaffInfoPill>}
            >
              <div className="space-y-5">
                <div className="rounded-[1.35rem] border border-[#ece4d2] bg-[#F7F8F6] px-4 py-4">
                  <div className="text-xs font-black uppercase tracking-[0.18em] text-[#9A7422]">Simple flow</div>
                  <p className="mt-2 text-sm leading-6 text-[#52626D]">
                    1. Choose audience. 2. Write subject and message. 3. Send test. 4. Send message.
                  </p>
                </div>

                <div>
                  <div className="mb-2 text-sm font-semibold text-gray-700">Audience</div>
                  <div className="flex flex-wrap gap-2">
                    {CAMPAIGN_AUDIENCE_OPTIONS.map((option) => {
                      const isSelected = campaignForm.audienceType === option.value;
                      const optionCount = getAudienceCountForSelection(option.value, audienceReadiness);

                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleFieldChange('audienceType', option.value)}
                          className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                            isSelected
                              ? 'border-[#bca77a] bg-[#fff7e7] text-[#081B26]'
                              : 'border-[#ddd3bf] bg-white text-[#4f5763] hover:border-[#bca77a] hover:text-[#081B26]'
                          }`}
                        >
                          {option.label} ({optionCount})
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-[#52626D]">
                    Sending to <span className="font-bold text-[#081B26]">{selectedAudienceOption.label}</span> with <span className="font-bold text-[#081B26]">{selectedAudienceCount}</span> reachable contact{selectedAudienceCount === 1 ? '' : 's'}.
                  </p>
                </div>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-gray-700">Email subject</span>
                  <input
                    type="text"
                    value={campaignForm.subject}
                    onChange={(event) => handleFieldChange('subject', event.target.value)}
                    placeholder="Example: Welcome to NuurPath"
                    className="w-full rounded-2xl border border-gray-300 bg-[#F7F8F6] px-4 py-3 text-sm text-[#081B26] outline-none transition focus:border-[#9A7422] focus:bg-white"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-gray-700">Message</span>
                  <textarea
                    value={campaignForm.body}
                    onChange={(event) => handleFieldChange('body', event.target.value)}
                    placeholder="Example: Dear {firstName}, welcome to NuurPath..."
                    rows={10}
                    className="w-full rounded-[1.5rem] border border-gray-300 bg-[#F7F8F6] px-4 py-4 text-sm leading-7 text-[#081B26] outline-none transition focus:border-[#9A7422] focus:bg-white"
                  />
                </label>

                <div className="rounded-[1.35rem] border border-[#ece4d2] bg-[#F7F8F6] px-4 py-4">
                  <div className="text-xs font-black uppercase tracking-[0.18em] text-[#9A7422]">Personalization</div>
                  <p className="mt-2 text-sm leading-6 text-[#52626D]">
                    If you want the email to show the person&apos;s first name, full name, or email, use these inside the message.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {CAMPAIGN_TOKENS.map((token) => (
                      <button
                        key={token.value}
                        type="button"
                        onClick={() => handleCopyToken(token.value)}
                        className="rounded-full border border-[#DCE2DE] bg-white px-4 py-2 text-sm font-semibold text-[#081B26] transition hover:bg-[#F7F8F6]"
                      >
                        {token.label}: {token.value}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </StaffCardSection>

            <StaffCardSection
              title="Actions"
              description="The latest changes are saved automatically before test send or full send."
              actions={copiedToken ? <StaffInfoPill tone="accent">{copiedToken} copied</StaffInfoPill> : null}
            >
              <div className="grid gap-4 md:grid-cols-3">
                <article className="rounded-[1.4rem] border border-[#ece4d2] bg-white px-5 py-5 shadow-sm">
                  <div className="text-xs font-black uppercase tracking-[0.18em] text-[#9A7422]">Save</div>
                  <h3 className="mt-2 text-lg font-black text-[#081B26]">Keep this draft</h3>
                  <p className="mt-2 text-sm leading-6 text-[#52626D]">
                    Save the message now if you want to continue later.
                  </p>
                  <button
                    type="button"
                    onClick={handleSaveCampaign}
                    disabled={savingCampaign}
                    className="mt-4 rounded-full bg-[#081B26] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0D2B3E] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {savingCampaign ? 'Saving...' : selectedCampaignId ? 'Update Draft' : 'Save Draft'}
                  </button>
                </article>

                <article className="rounded-[1.4rem] border border-[#ece4d2] bg-white px-5 py-5 shadow-sm">
                  <div className="text-xs font-black uppercase tracking-[0.18em] text-[#9A7422]">Test</div>
                  <h3 className="mt-2 text-lg font-black text-[#081B26]">Send test email</h3>
                  <p className="mt-2 text-sm leading-6 text-[#52626D]">
                    Sends one test email to the current admin inbox.
                  </p>
                  <button
                    type="button"
                    onClick={handleSendTest}
                    disabled={!campaignReadyForPreview || savingCampaign || Boolean(testingCampaignId) || Boolean(sendingCampaignId)}
                    className="mt-4 rounded-full border border-[#DCE2DE] bg-white px-5 py-3 text-sm font-bold text-[#081B26] transition hover:bg-[#F7F8F6] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {testingCampaignId ? 'Sending Test...' : 'Send Test'}
                  </button>
                </article>

                <article className="rounded-[1.4rem] border border-[#ece4d2] bg-white px-5 py-5 shadow-sm">
                  <div className="text-xs font-black uppercase tracking-[0.18em] text-[#9A7422]">Send</div>
                  <h3 className="mt-2 text-lg font-black text-[#081B26]">Send message</h3>
                  <p className="mt-2 text-sm leading-6 text-[#52626D]">
                    Sends to the selected audience after the final automatic save.
                  </p>
                  <button
                    type="button"
                    onClick={handleSendCampaign}
                    disabled={!canDeliverToAudience || savingCampaign || Boolean(sendingCampaignId) || Boolean(testingCampaignId)}
                    className="mt-4 rounded-full bg-[#9A7422] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#735f37] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {sendingCampaignId ? 'Sending Message...' : 'Send Message'}
                  </button>
                </article>
              </div>

              {selectedDraftCampaign?.lastTestSentAt ? (
                <p className="mt-4 text-sm leading-6 text-[#52626D]">
                  Last test sent {formatAdminDate(selectedDraftCampaign.lastTestSentAt, 'recently')}.
                </p>
              ) : null}

              {selectedDraftCampaign?.lastError ? (
                <div className="mt-4 rounded-[1.35rem] border border-amber-200 bg-amber-50 px-4 py-4 text-sm leading-6 text-amber-800">
                  {selectedDraftCampaign.lastError}
                </div>
              ) : null}

              {selectedCampaignId ? (
                <button
                  type="button"
                  onClick={resetComposer}
                  className="mt-4 rounded-full border border-[#DCE2DE] bg-white px-5 py-3 text-sm font-bold text-[#081B26] transition hover:bg-[#F7F8F6]"
                >
                  Leave Current Draft
                </button>
              ) : null}
            </StaffCardSection>
          </div>

          <div className="space-y-6">
            <StaffCardSection
              title="Preview Recipient"
              description="The preview updates as you type."
              actions={campaignsLoading ? <StaffInfoPill tone="neutral">Loading samples</StaffInfoPill> : null}
            >
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-gray-700">Recipient sample</span>
                <select
                  value={selectedPreviewRecipientId}
                  onChange={(event) => setSelectedPreviewRecipientId(event.target.value)}
                  className="w-full rounded-2xl border border-gray-300 bg-[#F7F8F6] px-4 py-3 text-sm text-[#081B26] outline-none transition focus:border-[#9A7422] focus:bg-white"
                >
                  {previewRecipients.map((recipient) => (
                    <option key={recipient.id} value={recipient.id}>
                      {(recipient.name || recipient.email)} - {recipient.sourceLabel}
                    </option>
                  ))}
                </select>
              </label>
            </StaffCardSection>

            <NewsletterCampaignPreview
              previewData={previewData}
              previewLoading={previewLoading}
              previewError={previewError}
              selectedRecipientLabel={`${selectedPreviewRecipient.name || selectedPreviewRecipient.email} (${selectedPreviewRecipient.email}) - ${selectedPreviewRecipient.sourceLabel}`}
              isReady={campaignReadyForPreview}
            />
          </div>
        </div>
      )}

      {activePanel === 'drafts' && (
        <StaffCardSection
          title="Draft Library"
          description="Keep message work clean by saving drafts here first. Open any draft to refine the message, preview it, and send when ready."
          actions={campaignsLoading ? <StaffInfoPill tone="neutral">Refreshing drafts</StaffInfoPill> : <StaffInfoPill tone="info">{draftCampaigns.length} draft{draftCampaigns.length === 1 ? '' : 's'}</StaffInfoPill>}
        >
          {draftCampaigns.length === 0 ? (
            <StaffEmptyState
              title="No campaign drafts yet"
              description="Start in the composer tab, shape the message quietly, and save the draft when the structure feels right."
              action={(
                <button
                  type="button"
                  onClick={() => setActivePanel('compose')}
                  className="rounded-full bg-[#081B26] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0D2B3E]"
                >
                  Open Composer
                </button>
              )}
            />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {draftCampaigns.map((campaign) => (
                <NewsletterCampaignDraftCard
                  key={campaign.id}
                  campaign={campaign}
                  isActive={selectedCampaignId === campaign.id}
                  deleting={deletingCampaignId === campaign.id}
                  onOpen={() => handleOpenCampaign(campaign)}
                  onDelete={() => handleDeleteCampaign(campaign)}
                />
              ))}
            </div>
          )}
        </StaffCardSection>
      )}

      {activePanel === 'history' && (
        <StaffCardSection
          title="Campaign History"
          description="Review completed delivery records, audience size, and any delivery issues. Past campaigns stay preserved as history, and any message can be reused as a fresh draft."
          actions={campaignsLoading ? <StaffInfoPill tone="neutral">Refreshing history</StaffInfoPill> : <StaffInfoPill tone="warm">{historyCampaigns.length} record{historyCampaigns.length === 1 ? '' : 's'}</StaffInfoPill>}
        >
          {historyCampaigns.length === 0 ? (
            <StaffEmptyState
              title="No campaign history yet"
              description="Sent campaigns and delivery results will appear here once the first campaign is delivered."
            />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {historyCampaigns.map((campaign) => (
                <NewsletterCampaignHistoryCard
                  key={campaign.id}
                  campaign={campaign}
                  onReuse={() => handleUseAsNewDraft(campaign)}
                />
              ))}
            </div>
          )}
        </StaffCardSection>
      )}

      {activePanel === 'subscribers' && (
        <>
          <StaffCardSection
            title="Audience Foundation"
            description="Subscriber identity, registered-user reach, and shared opt-out behavior stay aligned here so campaign delivery remains trustworthy and well organized."
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {audienceCards.map((card) => (
                <article key={card.label} className="rounded-[1.5rem] border border-[#ece4d2] bg-white px-5 py-5 shadow-sm">
                  <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[#9A7422]">{card.label}</div>
                  <div className="mt-3 text-3xl font-black text-[#081B26]">{card.value}</div>
                  <p className="mt-3 text-sm leading-6 text-[#52626D]">{card.description}</p>
                </article>
              ))}
            </div>
          </StaffCardSection>

          <StaffCardSection
            title="Filter and Search"
            description="Search by name or email, then switch between active and unsubscribed contacts before exporting the list."
          >
            <div className="space-y-4">
              <StaffFilterPills
                options={getSubscriberFilterOptions(counts)}
                value={statusFilter}
                onChange={setStatusFilter}
              />
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-gray-700">Search by name or email</span>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search subscribers..."
                  className="w-full rounded-2xl border border-gray-300 bg-[#F7F8F6] px-4 py-3 text-sm text-[#081B26] outline-none transition focus:border-[#9A7422] focus:bg-white"
                />
              </label>
            </div>
          </StaffCardSection>

          <StaffCardSection
            title="Subscriber List"
            description={`Showing ${filteredTotal} subscriber${filteredTotal === 1 ? '' : 's'} in the current view. Use this section for clean audience preparation, visibility, and export.`}
          >
            {subscribers.length === 0 ? (
              <StaffEmptyState
                title="No subscribers match this view"
                description="Try another filter or search term, or wait for new newsletter signups from the public website."
              />
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {subscribers.map((subscriber) => (
                  <article key={subscriber.id} className="rounded-[1.5rem] border border-[#E4E8E5] bg-[#F7F8F6] p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-black uppercase tracking-[0.2em] text-[#9A7422]">
                          Joined {formatAdminDate(subscriber.createdAt, 'Recently')}
                        </div>
                        <h3 className="mt-2 text-xl font-black text-[#081B26]">{subscriber.name || subscriber.email}</h3>
                        <p className={`mt-1 text-sm ${subscriber.name ? 'text-[#52626D]' : 'text-[#9A7422]'}`}>
                          {subscriber.name ? subscriber.email : 'Name not saved yet'}
                        </p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] ${subscriber.isActive ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                        {subscriber.isActive ? 'Active' : 'Unsubscribed'}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl border border-[#ece4d2] bg-white px-4 py-3">
                        <div className="text-xs font-black uppercase tracking-[0.18em] text-[#7a828f]">Email</div>
                        <div className="mt-2 break-all text-sm text-[#081B26]">{subscriber.email}</div>
                      </div>
                      <div className="rounded-2xl border border-[#ece4d2] bg-white px-4 py-3">
                        <div className="text-xs font-black uppercase tracking-[0.18em] text-[#7a828f]">Subscribed</div>
                        <div className="mt-2 text-sm text-[#081B26]">{formatAdminDate(subscriber.createdAt)}</div>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl border border-[#ece4d2] bg-white px-4 py-3">
                        <div className="text-xs font-black uppercase tracking-[0.18em] text-[#7a828f]">Stored Name</div>
                        <div className="mt-2 text-sm text-[#081B26]">{subscriber.name || 'No name saved yet'}</div>
                      </div>
                      <div className="rounded-2xl border border-[#ece4d2] bg-white px-4 py-3">
                        <div className="text-xs font-black uppercase tracking-[0.18em] text-[#7a828f]">Unsubscribed</div>
                        <div className="mt-2 text-sm text-[#081B26]">
                          {subscriber.unsubscribedAt ? formatAdminDate(subscriber.unsubscribedAt) : 'Still active'}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3">
                      {subscriber.isActive ? (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(subscriber, false)}
                          disabled={actionSubscriberId === subscriber.id}
                          className="rounded-full border border-amber-200 px-4 py-2 text-sm font-bold text-amber-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Mark Unsubscribed
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(subscriber, true)}
                          disabled={actionSubscriberId === subscriber.id}
                          className="rounded-full bg-[#081B26] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#0D2B3E] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </StaffCardSection>

          {totalPages > 1 && (
            <StaffCardSection title="Browse More Subscribers" description="Move between pages when the list grows so the workspace stays simple to scan.">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm text-[#52626D]">
                  Page <span className="font-bold text-[#081B26]">{currentPage}</span> of <span className="font-bold text-[#081B26]">{totalPages}</span>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
                    disabled={currentPage === 1}
                    className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="rounded-full bg-[#081B26] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0D2B3E] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </StaffCardSection>
          )}
        </>
      )}
    </StaffPageShell>
  );
};

export default ManageNewsletter;
