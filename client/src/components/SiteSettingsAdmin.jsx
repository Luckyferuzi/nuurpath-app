import React, { useEffect, useState } from 'react';
import axios from '../lib/api';
import { DEFAULT_SITE_CONFIG, mergeSiteConfig } from '../lib/siteConfig';
import { usePublicContent } from '../contexts/PublicContentContext';
import { StaffCardSection, StaffPageShell, StaffSectionTabs } from './staff/WorkspacePrimitives.jsx';

const SETTINGS_TABS = [
  { value: 'brand', label: 'Brand & Offices' },
  { value: 'hero', label: 'Hero & Highlights' },
  { value: 'about', label: 'About & Leadership' },
  { value: 'legal', label: 'Terms & Privacy' },
];

const SiteSettingsAdmin = () => {
  const { refreshSiteConfig } = usePublicContent();
  const [activeTab, setActiveTab] = useState('brand');
  const [config, setConfig] = useState(DEFAULT_SITE_CONFIG);
  const [termsText, setTermsText] = useState('');
  const [privacyText, setPrivacyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingLegal, setSavingLegal] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        const [cfgRes, termsRes, privRes] = await Promise.all([
          axios.get('/content/site-config'),
          axios.get('/content/terms').catch(() => ({ data: { content: '' } })),
          axios.get('/content/privacy').catch(() => ({ data: { content: '' } })),
        ]);
        if (cfgRes.data) {
          setConfig(mergeSiteConfig(cfgRes.data));
        }
        setTermsText(termsRes.data?.content || '');
        setPrivacyText(privRes.data?.content || '');
      } catch (err) {
        setError('Unable to load current site configuration.');
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      setSavingConfig(true);
      setError('');
      setFeedback('');
      const res = await axios.put('/content/site-config', config);
      if (res.data) {
        setConfig(mergeSiteConfig(res.data));
      }
      if (typeof refreshSiteConfig === 'function') {
        await refreshSiteConfig();
      }
      setFeedback('Site settings saved and published.');
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to save site settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveLegal = async (e) => {
    e.preventDefault();
    try {
      setSavingLegal(true);
      setError('');
      setFeedback('');
      await Promise.all([
        axios.put('/content/terms', { content: termsText }),
        axios.put('/content/privacy', { content: privacyText }),
      ]);
      setFeedback('Terms & Privacy policies updated.');
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to save legal policies.');
    } finally {
      setSavingLegal(false);
    }
  };

  const updateSection = (section, key, value) => {
    setConfig((prev) => ({
      ...prev,
      [section]: { ...prev[section], [key]: value },
    }));
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-[#4A5A53]">Loading site settings...</div>;
  }

  return (
    <StaffPageShell
      eyebrow="Website Configuration"
      title="Site Settings"
      description="Update public contact details, homepage messaging, leadership profiles, and legal pages without editing code."
    >
      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-[#0B5D3B] flex justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="text-xs underline">Dismiss</button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <StaffSectionTabs tabs={SETTINGS_TABS} value={activeTab} onChange={setActiveTab} />

      {activeTab !== 'legal' ? (
        <form onSubmit={handleSaveConfig} className="space-y-6">
          {activeTab === 'brand' && (
            <StaffCardSection title="Brand & Contact Offices" description="Shown across the navbar, footer, WhatsApp links, and Contact page.">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Full Company Name</label>
                  <input
                    type="text"
                    value={config.brand.name || ''}
                    onChange={(e) => updateSection('brand', 'name', e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Short Brand Name</label>
                  <input
                    type="text"
                    value={config.brand.shortName || ''}
                    onChange={(e) => updateSection('brand', 'shortName', e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Brand Tagline</label>
                  <input
                    type="text"
                    value={config.brand.tagline || ''}
                    onChange={(e) => updateSection('brand', 'tagline', e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Public Email</label>
                  <input
                    type="email"
                    value={config.brand.email || ''}
                    onChange={(e) => updateSection('brand', 'email', e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">WhatsApp Number (digits only)</label>
                  <input
                    type="text"
                    value={config.brand.whatsappNumber || ''}
                    onChange={(e) => updateSection('brand', 'whatsappNumber', e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Phone Numbers</label>
                  <input
                    type="text"
                    value={config.brand.phones || ''}
                    onChange={(e) => updateSection('brand', 'phones', e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Office Hours</label>
                  <input
                    type="text"
                    value={config.brand.officeHours || ''}
                    onChange={(e) => updateSection('brand', 'officeHours', e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Office Locations</label>
                  <input
                    type="text"
                    value={config.brand.address || ''}
                    onChange={(e) => updateSection('brand', 'address', e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Instagram URL</label>
                  <input
                    type="text"
                    value={config.brand.instagramUrl || ''}
                    onChange={(e) => updateSection('brand', 'instagramUrl', e.target.value)}
                    className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
            </StaffCardSection>
          )}

          {activeTab === 'hero' && (
            <>
              <StaffCardSection title="Homepage Hero Banner" description="Headline, subtitle, and dual calls-to-action at the top of the website.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Eyebrow</label>
                    <input
                      type="text"
                      value={config.hero.eyebrow || ''}
                      onChange={(e) => updateSection('hero', 'eyebrow', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Headline</label>
                    <input
                      type="text"
                      value={config.hero.headline || ''}
                      onChange={(e) => updateSection('hero', 'headline', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Subtitle</label>
                    <textarea
                      rows={2}
                      value={config.hero.subtitle || ''}
                      onChange={(e) => updateSection('hero', 'subtitle', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Primary Button Label</label>
                    <input
                      type="text"
                      value={config.hero.primaryCtaLabel || ''}
                      onChange={(e) => updateSection('hero', 'primaryCtaLabel', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Secondary Button Label</label>
                    <input
                      type="text"
                      value={config.hero.secondaryCtaLabel || ''}
                      onChange={(e) => updateSection('hero', 'secondaryCtaLabel', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Hero Location Note</label>
                    <input
                      type="text"
                      value={config.hero.locationLabel || ''}
                      onChange={(e) => updateSection('hero', 'locationLabel', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>
              </StaffCardSection>

              <StaffCardSection title="Gold Announcement Strip" description="Highlight bar immediately below the hero section.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Eyebrow Label</label>
                    <input
                      type="text"
                      value={config.featuredStrip.eyebrow || ''}
                      onChange={(e) => updateSection('featuredStrip', 'eyebrow', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Button Label</label>
                    <input
                      type="text"
                      value={config.featuredStrip.ctaLabel || ''}
                      onChange={(e) => updateSection('featuredStrip', 'ctaLabel', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Title</label>
                    <input
                      type="text"
                      value={config.featuredStrip.title || ''}
                      onChange={(e) => updateSection('featuredStrip', 'title', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Subtitle</label>
                    <input
                      type="text"
                      value={config.featuredStrip.subtitle || ''}
                      onChange={(e) => updateSection('featuredStrip', 'subtitle', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>
              </StaffCardSection>
            </>
          )}

          {activeTab === 'about' && (
            <>
              <StaffCardSection title="Company Story & Mission" description="Displayed prominently on /about.">
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">About Headline</label>
                    <input
                      type="text"
                      value={config.about.headline || ''}
                      onChange={(e) => updateSection('about', 'headline', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Story</label>
                    <textarea
                      rows={4}
                      value={config.about.story || ''}
                      onChange={(e) => updateSection('about', 'story', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#081B26]">Mission Principle</label>
                    <textarea
                      rows={3}
                      value={config.about.mission || ''}
                      onChange={(e) => updateSection('about', 'mission', e.target.value)}
                      className="w-full rounded-xl border border-[#E4E8E5] px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>
              </StaffCardSection>

              <StaffCardSection
                title="Leadership & Advisors"
                description="Shown in the leadership directory on /about."
                actions={
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((p) => ({
                        ...p,
                        about: {
                          ...p.about,
                          advisors: [...(p.about.advisors || []), { name: '', role: '', bio: '', email: '' }],
                        },
                      }))
                    }
                    className="rounded-full border border-[#081B26] px-4 py-1.5 text-xs font-semibold text-[#081B26]"
                  >
                    + Add Leader
                  </button>
                }
              >
                <div className="space-y-3">
                  {(config.about.advisors || []).map((advisor, idx) => (
                    <div key={idx} className="rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] p-4 space-y-2">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Name"
                          value={advisor.name || ''}
                          onChange={(e) =>
                            setConfig((p) => ({
                              ...p,
                              about: {
                                ...p.about,
                                advisors: p.about.advisors.map((a, i) => (i === idx ? { ...a, name: e.target.value } : a)),
                              },
                            }))
                          }
                          className="rounded-lg border border-[#E4E8E5] bg-white px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Role / Title"
                          value={advisor.role || ''}
                          onChange={(e) =>
                            setConfig((p) => ({
                              ...p,
                              about: {
                                ...p.about,
                                advisors: p.about.advisors.map((a, i) => (i === idx ? { ...a, role: e.target.value } : a)),
                              },
                            }))
                          }
                          className="rounded-lg border border-[#E4E8E5] bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Short bio"
                          value={advisor.bio || ''}
                          onChange={(e) =>
                            setConfig((p) => ({
                              ...p,
                              about: {
                                ...p.about,
                                advisors: p.about.advisors.map((a, i) => (i === idx ? { ...a, bio: e.target.value } : a)),
                              },
                            }))
                          }
                          className="flex-1 rounded-lg border border-[#E4E8E5] bg-white px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setConfig((p) => ({
                              ...p,
                              about: {
                                ...p.about,
                                advisors: p.about.advisors.filter((_, i) => i !== idx),
                              },
                            }))
                          }
                          className="text-xs text-red-600 px-2"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </StaffCardSection>
            </>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingConfig}
              className="rounded-full bg-[#081B26] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#0D2B3E] disabled:opacity-50"
            >
              {savingConfig ? 'Saving Settings...' : 'Save Site Settings'}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSaveLegal} className="space-y-6">
          <StaffCardSection title="Terms & Conditions" description="Displayed publicly at /terms.">
            <textarea
              rows={8}
              value={termsText}
              onChange={(e) => setTermsText(e.target.value)}
              placeholder="Enter custom Terms & Conditions text (leave empty to show NuurPath defaults)..."
              className="w-full rounded-xl border border-[#E4E8E5] p-4 text-sm leading-relaxed"
            />
          </StaffCardSection>
          <StaffCardSection title="Privacy Policy" description="Displayed publicly at /privacy.">
            <textarea
              rows={8}
              value={privacyText}
              onChange={(e) => setPrivacyText(e.target.value)}
              placeholder="Enter custom Privacy Policy text (leave empty to show NuurPath defaults)..."
              className="w-full rounded-xl border border-[#E4E8E5] p-4 text-sm leading-relaxed"
            />
          </StaffCardSection>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingLegal}
              className="rounded-full bg-[#081B26] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#0D2B3E] disabled:opacity-50"
            >
              {savingLegal ? 'Saving Policies...' : 'Save Legal Pages'}
            </button>
          </div>
        </form>
      )}
    </StaffPageShell>
  );
};

export default SiteSettingsAdmin;
