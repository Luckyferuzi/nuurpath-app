import React, { useMemo, useState } from 'react';
import axios from '../lib/api';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { buildWhatsAppUrl } from '../lib/whatsapp.js';
import { PublicPageHeader, PublicPageShell } from './PublicPageShell.jsx';

const faqItems = [
  {
    question: 'How do I start an Umrah, Hajj, or holiday package inquiry?',
    answer: 'Open the package you prefer and submit the inquiry form with your travel dates and contact details. Our team confirms availability and guides your next steps directly.',
  },
  {
    question: 'Do you assist with tourist, business, study, and work visas?',
    answer: 'Yes. Visit the Visas & Passports page to select your destination and document readiness, and our consultants will walk you through the checklist.',
  },
  {
    question: 'Do I pay online through the website?',
    answer: 'No. NuurPath reviews every booking, flight, and visa inquiry personally before any formal payment instruction is shared.',
  },
  {
    question: 'Can I visit your office in person?',
    answer: 'Yes. You can meet our team at our Dar es Salaam office (GSM Plaza, 2nd Floor) or reach our Bukoba desk during office hours.',
  },
];

const subjectOptions = [
  'Hajj & Umrah Package Inquiry',
  'Halal Holiday / Tour Inquiry',
  'Flight Ticketing Support',
  'Visa & Passport Assistance',
  'General Question',
];

function getPrimaryPhone(phones) {
  return String(phones || '').split('/')[0]?.trim() || '+255 767 770 939';
}

function getPhoneHref(phones) {
  return getPrimaryPhone(phones).replace(/[^\d+]/g, '');
}

const inputClassName =
  'w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] placeholder:text-[#7A8791] focus:border-[#0B5694] focus:outline-none focus:ring-2 focus:ring-[#0B5694]/15';

export default function ContactUs() {
  const { siteConfig } = usePublicContent();
  const brand = siteConfig?.brand || {};

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: subjectOptions[0],
    message: '',
  });
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });
  const [activeFaqIndex, setActiveFaqIndex] = useState(0);

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl('Assalamu alaikum NuurPath team, I would like travel assistance.'),
    []
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ loading: true, error: '', success: '' });

    try {
      await axios.post('/contact', {
        name: formData.name.trim(),
        email: formData.email.trim(),
        subject: formData.subject.trim(),
        message: formData.message.trim(),
      });

      setStatus({
        loading: false,
        error: '',
        success: 'Thank you. Your message has been received and our team will reply shortly.',
      });
      setFormData({ name: '', email: '', subject: subjectOptions[0], message: '' });
    } catch (error) {
      setStatus({
        loading: false,
        error: error.response?.data?.msg || 'Unable to send your message right now. Please try WhatsApp or call us directly.',
        success: '',
      });
    }
  };

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      <PublicPageHeader
        eyebrow="Contact & Offices"
        title="Speak with the NuurPath team"
        description="Reach our Dar es Salaam and Bukoba travel consultants by WhatsApp, phone, email, or in person."
        coverImage="/hero-travel.jpg"
        actions={(
          <>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-[#0B5D3B] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#094a2f]"
            >
              WhatsApp NuurPath ↗
            </a>
            <a
              href={`tel:${getPhoneHref(brand.phones)}`}
              className="rounded-full bg-white/12 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              Call {getPrimaryPhone(brand.phones)}
            </a>
          </>
        )}
      />

      <PublicPageShell background="stone" contentClassName="py-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(8,27,38,0.04)]">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B5D3B]">Phone & WhatsApp</p>
                <p className="mt-2 text-sm font-semibold text-[#081B26]">{brand.phones}</p>
                <p className="mt-1 text-xs text-[#52626D]">{brand.officeHours}</p>
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(8,27,38,0.04)]">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B5694]">Email & Social</p>
                <a href={`mailto:${brand.email}`} className="mt-2 block text-sm font-semibold text-[#0B5694] hover:underline">
                  {brand.email}
                </a>
                <p className="mt-1 text-xs text-[#52626D]">Instagram: @NuurPath_hajjnumrah</p>
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(8,27,38,0.04)] sm:col-span-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A7422]">Office Locations</p>
                <p className="mt-2 text-sm font-semibold text-[#081B26]">{brand.address}</p>
                {brand.mapsUrl && (
                  <a href={brand.mapsUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-[#0B5694] hover:underline">
                    View Dar es Salaam Map ↗
                  </a>
                )}
              </div>
            </div>

            <section className="rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-[#081B26]">Send a Direct Message</h2>
              <p className="mt-2 text-sm text-[#52626D]">
                Share your question below and an advisor will follow up by email or phone.
              </p>

              {status.success && (
                <div className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-[#0B5D3B]">
                  {status.success}
                </div>
              )}
              {status.error && (
                <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {status.error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Your Name</span>
                    <input type="text" name="name" placeholder="Full name" required value={formData.name} onChange={handleChange} className={inputClassName} />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Email Address</span>
                    <input type="email" name="email" placeholder="you@example.com" required value={formData.email} onChange={handleChange} className={inputClassName} />
                  </label>
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Topic</span>
                  <select name="subject" value={formData.subject} onChange={handleChange} className={inputClassName}>
                    {subjectOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Message</span>
                  <textarea name="message" placeholder="How can our Dar es Salaam or Bukoba team help you?" required rows={4} value={formData.message} onChange={handleChange} className={inputClassName} />
                </label>
                <button
                  type="submit"
                  disabled={status.loading}
                  className="rounded-full bg-[#081B26] px-7 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#0B5694] disabled:opacity-50"
                >
                  {status.loading ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(8,27,38,0.04)]">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A7422]">Common Questions</p>
              <div className="mt-4 divide-y divide-[#E4E8E5]">
                {faqItems.map((item, idx) => {
                  const isOpen = activeFaqIndex === idx;
                  return (
                    <div key={item.question} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => setActiveFaqIndex(isOpen ? -1 : idx)}
                        className="flex w-full items-start justify-between gap-2 text-left text-sm font-semibold text-[#081B26]"
                      >
                        <span>{item.question}</span>
                        <span className="text-[#9A7422]">{isOpen ? '−' : '+'}</span>
                      </button>
                      {isOpen && <p className="mt-2 text-sm leading-6 text-[#52626D]">{item.answer}</p>}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="np-nuur-dark rounded-2xl p-6 text-white shadow-[0_6px_28px_rgba(8,27,38,0.08)]">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D9B3]">Walk-In Branches</p>
              <h3 className="font-display mt-2 text-2xl font-semibold text-white">Visit us in Tanzania</h3>
              <div className="mt-4 space-y-3 text-sm leading-6 text-slate-200">
                <div>
                  <p className="font-semibold text-white">Dar es Salaam Office</p>
                  <p className="text-xs text-slate-300">GSM Plaza (Zamani Mkuki House), 2nd Floor – Kamata</p>
                </div>
                <div>
                  <p className="font-semibold text-white">Bukoba Desk</p>
                  <p className="text-xs text-slate-300">Kagera Region · Direct regional assistance &amp; preparation</p>
                </div>
                <p className="pt-1 text-xs text-[#E9D9B3]">{brand.officeHours}</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                {brand.mapsUrl && (
                  <a
                    href={brand.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#081B26] transition hover:bg-[#E9D9B3]"
                  >
                    Open Google Maps ↗
                  </a>
                )}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-[#0B5D3B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#094a2f]"
                >
                  WhatsApp Desk ↗
                </a>
              </div>
            </section>
          </aside>
        </div>
      </PublicPageShell>
    </div>
  );
}
