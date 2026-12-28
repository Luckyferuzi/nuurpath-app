import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios, { resolveBackendUrl } from '../lib/api';
import { buildPackageRequestWhatsAppUrl } from '../lib/whatsapp';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { countries } from '../data/countries';
import {
  formatPackagePrice,
  getPackageHighlights,
  getPackageRouteSummary,
  getPackageShortDescription,
  getPackageTypeLabel,
} from '../lib/packagePresentation.js';
import PackageMediaImage from './PackageMediaImage.jsx';
import { PublicPageHeader, PublicPageShell } from './PublicPageShell.jsx';

const initialFormData = {
  fullName: '',
  email: '',
  phone: '',
  date: '',
  passengers: 1,
  locationFrom: '',
  passportNumber: '',
  passportExpiryDate: '',
  passportCopy: '',
  dateOfBirth: '',
  specialRequests: '',
  nationality: '',
};

const requestSteps = [
  'Send the request with the main traveler details.',
  'NuurPath reviews package availability and any travel notes you shared.',
  'Our team continues with you on WhatsApp for confirmation and the next step.',
];

const documentTips = [
  'Passport copy is optional at this stage, but it helps early document review.',
  'Passport validity should still cover at least 6 months after travel.',
  'If you do not have all document details yet, you can still send the request now.',
];

function formatDisplayDate(value) {
  if (!value) {
    return 'Not provided yet';
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Not provided yet';
  }

  return parsedDate.toLocaleDateString();
}

function getFieldClassName() {
  return 'w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] placeholder:text-[#7A8791] transition-colors focus:border-[#0B5694] focus:outline-none focus:ring-2 focus:ring-[#0B5694]/15';
}

export default function BookingForm() {
  const { packageId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { packages } = usePublicContent();
  const cachedPackage = useMemo(
    () => packages.find((item) => String(item?._id || item?.id) === String(packageId)) || null,
    [packages, packageId]
  );
  const [pkg, setPkg] = useState(cachedPackage);
  const [formData, setFormData] = useState(initialFormData);
  const [status, setStatus] = useState('idle');
  const [packageLoading, setPackageLoading] = useState(!cachedPackage);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successDetails, setSuccessDetails] = useState(null);

  useEffect(() => {
    if (!user) {
      return;
    }

    setFormData((prev) => ({
      ...prev,
      fullName: user.name || prev.fullName,
      email: user.email || prev.email,
      phone: user.contactInfo || prev.phone,
    }));
  }, [user]);

  useEffect(() => {
    if (cachedPackage) {
      setPkg(cachedPackage);
    }
  }, [cachedPackage]);

  useEffect(() => {
    let isActive = true;

    const fetchPackage = async () => {
      if (!packageId) {
        setPackageLoading(false);
        setErrorMessage('No package was selected for this request.');
        return;
      }

      try {
        const response = await axios.get(`/packages/${packageId}`);

        if (!isActive) {
          return;
        }

        setPkg(response.data);
      } catch (error) {
        console.error('Failed to fetch package:', error);

        if (!isActive) {
          return;
        }

        setErrorMessage(
          error.response?.status === 404
            ? 'This package is not available right now.'
            : 'Unable to load the selected package right now.'
        );
      } finally {
        if (isActive) {
          setPackageLoading(false);
        }
      }
    };

    fetchPackage();

    return () => {
      isActive = false;
    };
  }, [packageId]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePassportUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const uploadData = new FormData();
    uploadData.append('passport', file);

    setUploading(true);
    setErrorMessage('');

    try {
      const response = await axios.post('/bookings/upload', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setFormData((prev) => ({ ...prev, passportCopy: response.data.url }));
    } catch (error) {
      console.error('Passport upload failed:', error);
      setErrorMessage(error.response?.data?.msg || 'Failed to upload the passport copy.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!packageId) {
      setStatus('error');
      setErrorMessage('No package was selected for this request.');
      return;
    }

    const trimmedName = formData.fullName.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedPhone = formData.phone.trim();
    const passengerCount = parseInt(formData.passengers, 10);

    if (trimmedPhone.length < 7) {
      setStatus('error');
      setErrorMessage('Please enter a valid phone or WhatsApp number.');
      return;
    }

    if (formData.passportExpiryDate && formData.date) {
      const travelDateObj = new Date(formData.date);
      const expiryDateObj = new Date(formData.passportExpiryDate);
      const minExpiryDate = new Date(travelDateObj);
      minExpiryDate.setMonth(minExpiryDate.getMonth() + 6);

      if (expiryDateObj < minExpiryDate) {
        setStatus('error');
        setErrorMessage('Passport must be valid for at least 6 months after the travel date.');
        return;
      }
    }

    setStatus('submitting');
    setErrorMessage('');

    try {
      const payload = {
        contactName: trimmedName,
        contactEmail: trimmedEmail,
        contactPhone: trimmedPhone,
        locationFrom: formData.locationFrom.trim(),
        passportNumber: formData.passportNumber.trim(),
        passportExpiryDate: formData.passportExpiryDate || undefined,
        passportCopy: formData.passportCopy || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        specialRequests: formData.specialRequests.trim(),
        nationality: formData.nationality || undefined,
        travelDate: formData.date || undefined,
        passengers: passengerCount,
        packageId: parseInt(packageId, 10),
      };

      const response = await axios.post('/bookings', payload);
      const responseData = response.data || {};
      const savedRequest = responseData.booking || responseData;
      const requestId = responseData.requestId || savedRequest.id;
      const packageTitle = responseData.packageTitle || savedRequest.package?.title || pkg?.title || 'your selected package';
      const whatsappUrl = buildPackageRequestWhatsAppUrl({
        packageTitle,
        requestId,
        contactName: trimmedName,
        travelDate: payload.travelDate,
        passengers: payload.passengers,
        locationFrom: payload.locationFrom,
      });

      setSuccessDetails({
        requestId,
        packageTitle,
        travelDate: payload.travelDate,
        passengers: payload.passengers,
        locationFrom: payload.locationFrom,
        whatsappUrl,
      });
      setStatus('success');
    } catch (error) {
      console.error('Package request error:', error.response?.data || error.message);
      setStatus('error');
      setErrorMessage(
        error.response?.data?.msg
          || error.response?.data?.error
          || 'Something went wrong. Please try again or contact us on WhatsApp.'
      );
    }
  };

  const fieldClassName = getFieldClassName();
  const packageHighlights = getPackageHighlights(pkg).slice(0, 3);
  const packageImage = pkg?.images?.[0] ? resolveBackendUrl(pkg.images[0]) : '';
  const packageSummary = getPackageShortDescription(pkg?.description, 170);
  const packageRoute = getPackageRouteSummary(pkg);
  const packageType = getPackageTypeLabel(pkg?.type);
  const packageIsPilgrimage = /umrah|hajj|makkah|madinah/i.test(`${pkg?.type || ''} ${pkg?.title || ''} ${pkg?.destination || ''}`);

  if (packageLoading && !pkg) {
    return (
      <PublicPageShell background="stone" contentClassName="py-12">
        <div className="rounded-2xl bg-white p-10 text-center text-[#52626D] shadow-xs">
          Loading the selected package...
        </div>
      </PublicPageShell>
    );
  }

  if (!pkg) {
    return (
      <PublicPageShell background="stone" contentClassName="py-12">
        <div className="rounded-2xl bg-white p-10 text-center shadow-xs">
          <h1 className="font-display text-3xl font-semibold text-[#081B26]">Package not available</h1>
          <p className="mt-4 text-sm leading-7 text-[#52626D]">
            {errorMessage || 'This package could not be loaded right now.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/packages"
              className="rounded-full bg-[#081B26] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#0B5694]"
            >
              Back to Packages
            </Link>
            <Link
              to="/contact"
              className="rounded-full bg-[#F7F8F6] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#081B26] transition-colors hover:bg-[#E9EEEC]"
            >
              Contact NuurPath
            </Link>
          </div>
        </div>
      </PublicPageShell>
    );
  }

  if (status === 'success' && successDetails) {
    return (
      <div className="bg-[#F7F8F6] text-[#0D1B24]">
        <PublicPageHeader
          eyebrow="Package Request Sent"
          title="Your package request is now with NuurPath"
          description="Our team will now review availability and continue with you directly on WhatsApp."
          coverImage={packageIsPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg'}
          aside={(
            <div className="rounded-2xl bg-white/10 p-5 text-white backdrop-blur-md">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D9B3]">Reference</p>
              <p className="mt-2 text-3xl font-bold">#{successDetails.requestId}</p>
              <p className="mt-2 text-xs leading-6 text-slate-200">
                Keep this request number for quick follow-up with the team.
              </p>
            </div>
          )}
        />

        <PublicPageShell background="stone" contentClassName="py-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-8">
            <div className="rounded-2xl bg-emerald-50/70 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0B5D3B]">Request snapshot</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-white p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7422]">Package</p>
                  <p className="mt-1.5 text-sm font-semibold text-[#081B26]">{successDetails.packageTitle}</p>
                </div>
                <div className="rounded-xl bg-white p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7422]">Travelers</p>
                  <p className="mt-1.5 text-sm font-semibold text-[#081B26]">{successDetails.passengers}</p>
                </div>
                <div className="rounded-xl bg-white p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7422]">Preferred travel date</p>
                  <p className="mt-1.5 text-sm font-semibold text-[#081B26]">{formatDisplayDate(successDetails.travelDate)}</p>
                </div>
                <div className="rounded-[1.1rem] bg-white p-4">
                  <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#9A7422]">Departure city</p>
                  <p className="mt-2 text-sm font-semibold text-[#081B26]">{successDetails.locationFrom || 'Not provided yet'}</p>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-[1.35rem] border border-[#E4E8E5] bg-[#F7F8F6] p-5">
              <h2 className="text-xl font-black tracking-tight text-[#081B26]">What happens next</h2>
              <ol className="mt-4 space-y-3 text-sm leading-7 text-[#52626D]">
                {requestSteps.map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#081B26] text-xs font-black text-white">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-5 text-sm leading-7 text-[#52626D]">
                No online payment is required on the website. If payment is needed later, the team will explain the confirmed offline method after reviewing the request.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href={successDetails.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-full bg-[#25D366] px-6 py-3 text-center text-sm font-black uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-95"
              >
                Continue on WhatsApp
              </a>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard?tab=bookings')}
                  className="rounded-full border border-[#081B26] bg-white px-6 py-3 text-sm font-black uppercase tracking-[0.14em] text-[#081B26] transition-colors hover:bg-[#F7F8F6]"
                >
                  View My Requests
                </button>
              ) : (
                <Link
                  to="/packages"
                  className="rounded-full border border-[#DCE2DE] bg-white px-6 py-3 text-center text-sm font-black uppercase tracking-[0.14em] text-[#081B26] transition-colors hover:bg-[#F7F8F6]"
                >
                  Browse More Packages
                </Link>
              )}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(8,27,38,0.04)]">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7422]">Selected package</p>
              <h2 className="font-display mt-2 text-xl font-semibold text-[#081B26]">{pkg.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[#52626D]">{packageSummary}</p>
            </section>

            <section className="rounded-2xl np-nuur-dark p-6 text-white">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E9D9B3]">Payment note</p>
              <p className="mt-3 text-sm leading-7 text-slate-200">
                Payment is handled outside the website after the team reviews availability and shares the confirmed next step with you.
              </p>
            </section>
          </aside>
        </div>
        </PublicPageShell>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      <PublicPageHeader
        eyebrow="Programme Inquiry"
        title={pkg.title}
        description="Send your main traveler details below so our team can confirm availability and guide you directly on WhatsApp."
        coverImage={packageIsPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg'}
        aside={(
          <div className="rounded-2xl bg-white/10 p-5 text-sm leading-6 text-slate-200 backdrop-blur-md">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D9B3]">No Online Payment</p>
            <p className="mt-2">
              {isAuthenticated
                ? 'Signed-in requests also appear inside your traveler dashboard.'
                : 'No account login or payment card is needed to inquire.'}
            </p>
          </div>
        )}
      />

      <PublicPageShell background="stone" contentClassName="py-12">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_340px]">
        <section className="rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-8">
          <div className="grid gap-5 rounded-2xl bg-[#F7F8F6] p-5 sm:grid-cols-[180px_minmax(0,1fr)]">
            <div className="overflow-hidden rounded-xl bg-[#081B26]">
              <PackageMediaImage
                src={packageImage || (packageIsPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg')}
                fallbackSrc={packageIsPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg'}
                alt={pkg.title}
                className="h-44 sm:h-48"
              />
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B5D3B]">Selected package</p>
              <h2 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">{pkg.title}</h2>
              <p className="mt-3 text-sm font-semibold text-[#0B5D3B]">
                {packageRoute || packageType}
              </p>
              <p className="mt-3 text-sm leading-7 text-[#52626D]">{packageSummary}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {packageHighlights.map((item) => (
                  <span key={item} className="rounded-full border border-[#E4E8E5] bg-white px-3 py-1.5 text-xs font-semibold text-[#4d5562]">
                    {item}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-lg font-black text-[#0B5D3B]">
                {formatPackagePrice(pkg.price)}
              </p>
            </div>
          </div>

          {status === 'error' && errorMessage ? (
            <div className="mt-6 rounded-[1.2rem] border border-[#f0d7d7] bg-[#fff6f6] px-4 py-3 text-sm text-[#b84f4f]">
              {errorMessage}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-8">
            <section>
              <div className="mb-4">
                <h3 className="text-xl font-black tracking-tight text-[#081B26]">Traveler contact</h3>
                <p className="mt-2 text-sm leading-7 text-[#52626D]">
                  These are the details NuurPath uses for package follow-up and confirmation.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Full name</span>
                  <input
                    type="text"
                    name="fullName"
                    required
                    className={fieldClassName}
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Your full name"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Email address</span>
                  <input
                    type="email"
                    name="email"
                    required
                    className={fieldClassName}
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Phone or WhatsApp number</span>
                  <input
                    type="tel"
                    name="phone"
                    required
                    className={fieldClassName}
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter the number the team should use for follow-up"
                  />
                </label>
              </div>
            </section>

            <section>
              <div className="mb-4">
                <h3 className="text-xl font-black tracking-tight text-[#081B26]">Travel planning details</h3>
                <p className="mt-2 text-sm leading-7 text-[#52626D]">
                  Share what is already known so the team can review availability and the best next step.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Preferred travel date</span>
                  <input
                    type="date"
                    name="date"
                    className={fieldClassName}
                    value={formData.date}
                    onChange={handleChange}
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Number of travelers</span>
                  <input
                    type="number"
                    name="passengers"
                    min="1"
                    required
                    className={fieldClassName}
                    value={formData.passengers}
                    onChange={handleChange}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Departure city</span>
                  <input
                    type="text"
                    name="locationFrom"
                    className={fieldClassName}
                    value={formData.locationFrom}
                    onChange={handleChange}
                    placeholder="Example: Dar es Salaam"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Travel notes or special requests</span>
                  <textarea
                    name="specialRequests"
                    className={`${fieldClassName} min-h-[120px]`}
                    value={formData.specialRequests}
                    onChange={handleChange}
                    placeholder="Tell NuurPath anything helpful about the travelers, schedule, assistance needed, or comfort preferences."
                  />
                </label>
              </div>
            </section>

            <section className="rounded-[1.5rem] border border-[#E4E8E5] bg-[#F7F8F6] p-5">
              <div className="mb-4">
                <h3 className="text-xl font-black tracking-tight text-[#081B26]">Optional document details</h3>
                <p className="mt-2 text-sm leading-7 text-[#52626D]">
                  These are optional for the first request, but they help the team review readiness earlier.
                </p>
              </div>

              <div className="rounded-[1.2rem] border border-[#E4E8E5] bg-white p-4">
                <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#9A7422]">Helpful note</p>
                <ul className="mt-3 space-y-2 text-sm leading-7 text-[#52626D]">
                  {documentTips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Passport number</span>
                  <input
                    type="text"
                    name="passportNumber"
                    className={fieldClassName}
                    value={formData.passportNumber}
                    onChange={handleChange}
                    placeholder="Enter passport number"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Passport expiry date</span>
                  <input
                    type="date"
                    name="passportExpiryDate"
                    className={fieldClassName}
                    value={formData.passportExpiryDate}
                    onChange={handleChange}
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Nationality</span>
                  <select
                    name="nationality"
                    className={fieldClassName}
                    value={formData.nationality}
                    onChange={handleChange}
                  >
                    <option value="">Select nationality</option>
                    {countries.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Date of birth</span>
                  <input
                    type="date"
                    name="dateOfBirth"
                    className={fieldClassName}
                    value={formData.dateOfBirth}
                    onChange={handleChange}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-2 block text-sm font-bold text-[#081B26]">Passport copy</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className={fieldClassName}
                    onChange={handlePassportUpload}
                  />
                  <div className="mt-2 text-sm">
                    {uploading ? (
                      <span className="text-[#081B26]">Uploading document...</span>
                    ) : formData.passportCopy ? (
                      <span className="text-[#0B5D3B]">Passport copy attached successfully.</span>
                    ) : (
                      <span className="text-[#6a7280]">Optional for the first step.</span>
                    )}
                  </div>
                </label>
              </div>
            </section>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-2xl text-sm leading-7 text-[#52626D]">
                This request is reviewed by the NuurPath team before any payment or final confirmation step is discussed.
              </p>
              <button
                type="submit"
                disabled={status === 'submitting' || uploading}
                className="rounded-full bg-[#081B26] px-7 py-3 text-sm font-black uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#0D2B3E] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === 'submitting' ? 'Sending Request...' : 'Send Package Request'}
              </button>
            </div>
          </form>
        </section>

        <aside className="space-y-6">
          <section className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(8,27,38,0.04)]">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B5694]">Request summary</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">What you are about to send</h2>
            <div className="mt-5 space-y-3.5 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A8791]">Package</p>
                <p className="mt-1 font-semibold text-[#081B26]">{pkg.title}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A8791]">Preferred travel date</p>
                <p className="mt-1 font-semibold text-[#081B26]">{formatDisplayDate(formData.date)}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A8791]">Travelers</p>
                <p className="mt-1 font-semibold text-[#081B26]">{formData.passengers || 1}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A8791]">Departure city</p>
                <p className="mt-1 font-semibold text-[#081B26]">{formData.locationFrom || 'Not provided yet'}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A8791]">Document attachment</p>
                <p className="mt-1 font-semibold text-[#081B26]">{formData.passportCopy ? 'Passport copy attached' : 'No file attached yet'}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(8,27,38,0.04)]">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7422]">What happens next</p>
            <ol className="mt-4 space-y-3 text-sm leading-6 text-[#52626D]">
              {requestSteps.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#081B26] text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl np-nuur-dark p-6 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E9D9B3]">Trust note</p>
            <p className="mt-3 text-sm leading-7 text-slate-200">
              Your details are reviewed by an advisor before any offline payment instruction is ever shared.
            </p>
          </section>
        </aside>
      </div>
      </PublicPageShell>
    </div>
  );
}
