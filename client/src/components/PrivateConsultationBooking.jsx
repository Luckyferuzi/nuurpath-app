import React, { useState, forwardRef, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import axios from '../lib/api';
import { useAuth } from '../contexts/AuthContext.jsx';
import { Link, useNavigate } from 'react-router-dom';
import { buildConsultationRequestWhatsAppUrl } from '../lib/whatsapp.js';
import { PublicPageHeader, PublicPageShell } from './PublicPageShell.jsx';

const inputClass =
  'w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] placeholder:text-[#7A8791] focus:border-[#0B5694] focus:outline-none focus:ring-2 focus:ring-[#0B5694]/15';

const DateCustomInput = forwardRef(({ value, onClick, onChange, className: _ignoredClassName, ...props }, ref) => (
  <input
    type="text"
    readOnly
    value={value || ''}
    onClick={onClick}
    onChange={onChange}
    ref={ref}
    {...props}
    className={`${inputClass} cursor-pointer bg-white pr-9`}
  />
));

const PrivateConsultationBooking = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    description: '',
    phone: '',
    date: null,
    time: null,
  });
  const [status, setStatus] = useState({ loading: false, error: null, success: false });
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [successDetails, setSuccessDetails] = useState(null);

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: user.name || prev.name,
        email: user.email || prev.email,
        phone: user.contactInfo || prev.phone,
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const isWeekday = (date) => {
    const day = date.getDay();
    return day !== 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!agreedToTerms) {
      setStatus({ loading: false, error: 'Please agree to the Terms and Conditions.', success: false });
      return;
    }

    setStatus({ loading: true, error: null, success: false });

    try {
      const formattedDate = formData.date ? formData.date.toLocaleDateString('en-CA') : '';
      const formattedTime = formData.time
        ? formData.time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
        : '';

      const payload = {
        ...formData,
        date: formattedDate,
        time: formattedTime,
        userId: isAuthenticated ? user.id : null,
      };

      const response = await axios.post('/appointments/private', payload);
      const consultation = response.data || {};
      const requestId = consultation.requestId || consultation.id;
      const whatsappUrl = buildConsultationRequestWhatsAppUrl({
        requestId,
        contactName: payload.name,
        date: payload.date,
        time: payload.time,
        description: payload.description,
      });

      setStatus({ loading: false, error: null, success: true });
      setSuccessDetails({ requestId, date: payload.date, time: payload.time, whatsappUrl });
      setFormData({ name: '', email: '', description: '', phone: '', date: null, time: null });
      setAgreedToTerms(false);
    } catch (err) {
      setStatus({
        loading: false,
        error: err.response?.data?.msg || err.message || 'Unable to submit your request right now.',
        success: false,
      });
    }
  };

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      <PublicPageHeader
        eyebrow="Personal Guidance"
        title="Request a Private Consultation"
        description="Speak one-on-one with our team for Umrah or Hajj planning, custom halal family holidays, Sisters in Nuur confidential sessions, or document advice."
        coverImage="/hero-makkah.jpg"
        aside={(
          <div className="rounded-2xl bg-white/10 p-5 text-sm leading-6 text-slate-200 backdrop-blur-md">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D9B3]">Office & Online</p>
            <p className="mt-2">Sessions are available in person in Dar es Salaam / Bukoba or online via WhatsApp & phone.</p>
          </div>
        )}
      />

      <PublicPageShell background="stone" contentClassName="py-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-8">
            {status.success && successDetails && (
              <div className="mb-6 space-y-4 rounded-2xl bg-emerald-50 p-5 text-sm text-[#0B5D3B]">
                <p className="font-semibold">
                  Consultation request #{successDetails.requestId} received ({successDetails.date} at {successDetails.time}).
                </p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={successDetails.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-[#0B5D3B] px-5 py-2 text-xs font-semibold text-white"
                  >
                    Continue on WhatsApp ↗
                  </a>
                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => navigate('/dashboard?tab=consultations')}
                      className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold text-white"
                    >
                      View My Requests
                    </button>
                  )}
                </div>
              </div>
            )}

            {status.error && (
              <div className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {status.error}
              </div>
            )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Full Name</span>
                <input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputClass} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Email Address</span>
                <input type="email" name="email" value={formData.email} onChange={handleChange} required className={inputClass} />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Phone / WhatsApp Number</span>
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required className={inputClass} />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">What would you like guidance on?</span>
              <textarea
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleChange}
                required
                placeholder="Example: Planning Umrah for my family, Sisters in Nuur confidential guidance, or holiday/visa advice..."
                className={inputClass}
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Preferred Date</span>
                <DatePicker
                  selected={formData.date}
                  onChange={(date) => setFormData((prev) => ({ ...prev, date }))}
                  dateFormat="yyyy-MM-dd"
                  minDate={new Date()}
                  filterDate={isWeekday}
                  customInput={<DateCustomInput />}
                  placeholderText="Select Date"
                  required
                />
              </div>
              <div>
                <span className="mb-1.5 block text-sm font-semibold text-[#0D1B24]">Preferred Time</span>
                <DatePicker
                  selected={formData.time}
                  onChange={(time) => setFormData((prev) => ({ ...prev, time }))}
                  showTimeSelect
                  showTimeSelectOnly
                  timeIntervals={15}
                  timeCaption="Time"
                  dateFormat="h:mm aa"
                  customInput={<DateCustomInput />}
                  placeholderText="Select Time"
                  required
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#52626D]">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="h-4 w-4 rounded border-[#D3D9D5]"
              />
              <span>
                I agree to the{' '}
                <Link to="/terms" target="_blank" className="font-medium text-[#0B5694] hover:underline">
                  Terms and Conditions
                </Link>
              </span>
            </label>

            <button
              type="submit"
              disabled={status.loading}
              className="rounded-full bg-[#081B26] px-7 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#0B5D3B] disabled:opacity-60"
            >
              {status.loading ? 'Submitting...' : 'Request Consultation'}
            </button>
          </form>
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl np-nuur-dark p-6 text-sm leading-6 text-slate-200">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D9B3]">Consultation Scope</p>
            <ul className="mt-4 space-y-2.5">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 font-bold text-[#6EE7B7]">✓</span>
                <span>Umrah &amp; Hajj preparation and group planning</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 font-bold text-[#6EE7B7]">✓</span>
                <span>Custom halal family &amp; women-only holidays</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 font-bold text-[#6EE7B7]">✓</span>
                <span>Sisters in Nuur private wellbeing support</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 font-bold text-[#6EE7B7]">✓</span>
                <span>Visa, passport &amp; route planning</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
      </PublicPageShell>
    </div>
  );
};

export default PrivateConsultationBooking;
