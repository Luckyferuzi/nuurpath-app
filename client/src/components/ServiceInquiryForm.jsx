import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from '../lib/api';
import { buildServiceInquiryWhatsAppUrl } from '../lib/whatsapp';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { getServiceId, getServiceRequestMeta } from '../lib/servicePresentation.js';
import { PublicPageHeader, PublicPageShell } from './PublicPageShell.jsx';

const STANDALONE_CATEGORIES = [
  { value: 'Visa Assistance', label: 'Visa Assistance (Umrah, Tourist, Business, Study, Work)' },
  { value: 'Passport Support', label: 'Passport Application & Renewal Support' },
  { value: 'Document Guidance', label: 'Travel Document & Eligibility Check' },
  { value: 'Hotel & Ground Support', label: 'Hotel Reservations & Airport Transfers' },
];

const urgencyOptions = ['Normal', 'Soon (Within 2–4 weeks)', 'Urgent'];
const documentStatusOptions = [
  'Just starting',
  'Need checklist guidance',
  'Documents partly ready',
  'Documents ready for review',
];

const fieldClassName =
  'w-full rounded-md border border-[#D3D9D5] bg-white px-3.5 py-2.5 text-sm text-[#0D1B24] placeholder:text-[#7A8791] focus:border-[#0B5694] focus:outline-none focus:ring-2 focus:ring-[#0B5694]/15';

export default function ServiceInquiryForm() {
  const { serviceId } = useParams();
  const { user } = useAuth();
  const { services, servicesLoading } = usePublicContent();

  const matchedService = useMemo(
    () => (serviceId ? services.find((item) => String(getServiceId(item)) === String(serviceId)) || null : null),
    [services, serviceId]
  );

  const [selectedServiceType, setSelectedServiceType] = useState(STANDALONE_CATEGORIES[0].value);
  const [formData, setFormData] = useState({
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    country: '',
    preferredDate: '',
    applicants: '',
    urgency: '',
    documentStatus: '',
    message: '',
  });
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [successDetails, setSuccessDetails] = useState(null);

  useEffect(() => {
    if (!user) return;
    setFormData((prev) => ({
      ...prev,
      contactName: user.name || prev.contactName,
      contactEmail: user.email || prev.contactEmail,
      contactPhone: user.contactInfo || prev.contactPhone,
    }));
  }, [user]);

  const activeService = matchedService || {
    id: null,
    title: selectedServiceType,
    description: 'Share your destination, travel purpose, and document readiness for direct guidance.',
  };

  const meta = getServiceRequestMeta(activeService);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (formData.contactPhone.trim().length < 7) {
      setStatus('error');
      setErrorMessage('Please enter a valid phone or WhatsApp number.');
      return;
    }

    setStatus('submitting');
    setErrorMessage('');

    try {
      const payload = {
        serviceId: matchedService?.id || undefined,
        serviceType: matchedService?.title || selectedServiceType,
        contactName: formData.contactName.trim(),
        contactEmail: formData.contactEmail.trim(),
        contactPhone: formData.contactPhone.trim(),
        country: formData.country.trim(),
        preferredDate: formData.preferredDate || undefined,
        applicants: formData.applicants ? parseInt(formData.applicants, 10) : undefined,
        urgency: formData.urgency || undefined,
        documentStatus: formData.documentStatus || undefined,
        message: formData.message.trim(),
      };

      const response = await axios.post('/services/inquiries', payload);
      const inquiry = response.data || {};
      const inquiryId = inquiry.inquiryId || inquiry.id;
      const serviceTitle = inquiry.serviceTitle || inquiry.serviceType || payload.serviceType;
      const whatsappUrl = buildServiceInquiryWhatsAppUrl({
        inquiryId,
        contactName: payload.contactName,
        serviceTitle,
        country: payload.country,
        preferredDate: payload.preferredDate,
        message: payload.message,
      });

      setSuccessDetails({
        inquiryId,
        serviceTitle,
        country: payload.country,
        preferredDate: payload.preferredDate,
        whatsappUrl,
      });
      setStatus('success');
    } catch (error) {
      setStatus('error');
      setErrorMessage(
        error.response?.data?.msg || error.message || 'Unable to submit your request right now.'
      );
    }
  };

  if (serviceId && servicesLoading && !matchedService) {
    return (
      <PublicPageShell background="stone">
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#52626D] shadow-xs">
          Loading service details...
        </div>
      </PublicPageShell>
    );
  }

  if (status === 'success' && successDetails) {
    return (
      <div className="bg-[#F7F8F6] text-[#0D1B24]">
        <PublicPageHeader
          eyebrow="Request Received"
          title={`Reference #${successDetails.inquiryId}`}
          description={`Your ${successDetails.serviceTitle} inquiry is now with our team. We will review your document readiness and continue with you directly on WhatsApp.`}
          coverImage="/hero-travel.jpg"
          actions={(
            <>
              <a
                href={successDetails.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#0B5D3B] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#094a2f]"
              >
                Continue on WhatsApp ↗
              </a>
              <Link
                to="/packages"
                className="rounded-full bg-white/12 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-xs hover:bg-white/20"
              >
                Browse Packages
              </Link>
            </>
          )}
        />
      </div>
    );
  }

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      <PublicPageHeader
        eyebrow="Visas, Passports & Travel Support"
        title={matchedService ? meta.heading : 'Visas, Passports & Document Assistance'}
        description={
          matchedService
            ? meta.intro
            : 'Request support for Umrah, tourist, business, study, or work visas, passport readiness, or hotel and ground coordination.'
        }
        coverImage="/hero-travel.jpg"
        aside={(
          <div className="rounded-2xl bg-white/10 p-5 text-sm leading-6 text-slate-200 backdrop-blur-md">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D9B3]">
              No Online Payment
            </p>
            <p className="mt-2">{meta.paymentNote}</p>
          </div>
        )}
      />

      <PublicPageShell background="stone" contentClassName="py-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-8">
            {errorMessage && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

          {!matchedService && (
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#0D1B24]">
                What support do you need?
              </label>
              <select
                value={selectedServiceType}
                onChange={(e) => setSelectedServiceType(e.target.value)}
                className={fieldClassName}
              >
                {services.map((svc) => (
                  <option key={svc.id} value={svc.title}>{svc.title}</option>
                ))}
                {STANDALONE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Full Name</span>
              <input
                type="text"
                name="contactName"
                required
                className={fieldClassName}
                value={formData.contactName}
                onChange={handleChange}
                placeholder="Your full name"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Email Address</span>
              <input
                type="email"
                name="contactEmail"
                required
                className={fieldClassName}
                value={formData.contactEmail}
                onChange={handleChange}
                placeholder="you@example.com"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Phone / WhatsApp Number</span>
              <input
                type="tel"
                name="contactPhone"
                required
                className={fieldClassName}
                value={formData.contactPhone}
                onChange={handleChange}
                placeholder="+255 7..."
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">{meta.countryLabel}</span>
              <input
                type="text"
                name="country"
                className={fieldClassName}
                value={formData.country}
                onChange={handleChange}
                placeholder={meta.countryPlaceholder}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">{meta.preferredDateLabel}</span>
              <input
                type="date"
                name="preferredDate"
                className={fieldClassName}
                value={formData.preferredDate}
                onChange={handleChange}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">{meta.applicantsLabel}</span>
              <input
                type="number"
                name="applicants"
                min="1"
                className={fieldClassName}
                value={formData.applicants}
                onChange={handleChange}
                placeholder="1"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Timeline Urgency</span>
              <select name="urgency" className={fieldClassName} value={formData.urgency} onChange={handleChange}>
                <option value="">Select urgency</option>
                {urgencyOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Document Readiness</span>
              <select
                name="documentStatus"
                className={fieldClassName}
                value={formData.documentStatus}
                onChange={handleChange}
              >
                <option value="">Select document status</option>
                {documentStatusOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">{meta.messageLabel}</span>
            <textarea
              name="message"
              required
              rows={4}
              className={fieldClassName}
              value={formData.message}
              onChange={handleChange}
              placeholder={meta.messagePlaceholder}
            />
          </label>

          <button
            type="submit"
            disabled={status === 'submitting'}
            className="w-full rounded-full bg-[#081B26] px-7 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#0B5D3B] disabled:opacity-50 sm:w-auto"
          >
            {status === 'submitting' ? 'Submitting...' : meta.submitLabel}
          </button>
        </form>

        <aside className="space-y-5">
          <div className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(8,27,38,0.04)]">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A7422]">Helpful Checklist</p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#52626D]">
              {meta.checklist.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="font-bold text-[#0B5D3B]">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl np-nuur-dark p-6 text-sm leading-6 text-slate-200">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D9B3]">Direct Follow-Up</p>
            <p className="mt-2">{meta.responseNote}</p>
          </div>
        </aside>
      </div>
      </PublicPageShell>
    </div>
  );
}
