import React from 'react';
import { Link } from 'react-router-dom';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { buildWhatsAppUrl } from '../lib/whatsapp.js';

const travelLinks = [
  { to: '/packages', label: 'Hajj & Umrah' },
  { to: '/packages?category=travel', label: 'Halal Holidays' },
  { to: '/book-flight', label: 'Flight Ticketing' },
  { to: '/services/request', label: 'Visas & Passports' },
];

const getCompanyLinks = (hasStories) => [
  { to: '/about', label: 'About NuurPath' },
  { to: '/book-consultation', label: 'Private Consultation' },
  ...(hasStories ? [{ to: '/stories', label: 'Travel Stories' }] : []),
  { to: '/contact', label: 'Contact & Offices' },
];

function getPhoneEntries(phones) {
  const raw = String(phones || '+255 767 770 939 / +255 764 770 939');
  return raw
    .split('/')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((label) => ({
      label,
      href: `tel:${label.replace(/[^\d+]/g, '')}`,
    }));
}

function getPrimaryPhone(phones) {
  return String(phones || '').split('/')[0]?.trim() || '+255 767 770 939';
}

function getPhoneHref(phones) {
  return getPrimaryPhone(phones).replace(/[^\d+]/g, '');
}

const CompactFooter = ({ brand }) => (
  <footer className="border-t border-[#E4E8E5] bg-white">
    <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-sm text-[#52626D] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-semibold text-[#0D1B24]">{brand.name}</span>
        <span className="text-xs text-[#7A8791]">{brand.address}</span>
      </div>
      <div className="flex flex-wrap items-center gap-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0D1B24]">
        <a href={`tel:${getPhoneHref(brand.phones)}`} className="hover:text-[#0B5D3B]">
          Call
        </a>
        <a
          href={buildWhatsAppUrl('Assalamu alaikum NuurPath team, I would like travel assistance.')}
          target="_blank"
          rel="noreferrer"
          className="hover:text-[#0B5D3B]"
        >
          WhatsApp
        </a>
        <Link to="/contact" className="hover:text-[#0B5D3B]">
          Contact
        </Link>
        <Link to="/privacy" className="hover:text-[#0B5D3B]">
          Privacy
        </Link>
      </div>
    </div>
  </footer>
);

const FullFooter = ({ brand, hasStories = false }) => {
  const whatsappUrl = buildWhatsAppUrl('Assalamu alaikum NuurPath team, I would like to inquire about your travel services.');
  const phoneEntries = getPhoneEntries(brand.phones);
  const companyLinks = getCompanyLinks(hasStories);

  return (
    <footer className="np-nuur-dark border-t border-[#153142] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1.95fr] lg:gap-12">
          <div>
            <Link to="/" className="inline-flex items-center text-left">
              <div className="inline-flex shrink-0 items-center justify-center rounded-2xl bg-white/95 px-3.5 py-2 shadow-sm">
                <img
                  src="/nuurpath-logo-clean.png"
                  alt={brand.name || 'NuurPath International Ltd'}
                  className="h-11 w-auto object-contain"
                  loading="eager"
                  onError={(e) => {
                    e.currentTarget.src = '/nuurpath-logo.png';
                  }}
                />
              </div>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-7 text-slate-300">
              {brand.tagline}
            </p>
            {brand.officeHours ? (
              <p className="mt-3 text-xs font-medium text-[#E9D9B3]">
                Office hours: {brand.officeHours}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:gap-8">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A3D]">
                Services
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
                {travelLinks.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="inline-block py-0.5 transition-colors hover:text-[#E9D9B3]">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A3D]">
                NuurPath
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
                {companyLinks.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="inline-block py-0.5 transition-colors hover:text-[#E9D9B3]">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A3D]">
                Visit & Connect
              </p>
              <div className="mt-4 space-y-2.5 text-sm leading-6 text-slate-200">
                <p>{brand.address}</p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-white">
                  {phoneEntries.map((phone, index) => (
                    <React.Fragment key={phone.label}>
                      {index > 0 ? <span className="text-slate-500">/</span> : null}
                      <a href={phone.href} className="transition-colors hover:text-[#E9D9B3]">
                        {phone.label}
                      </a>
                    </React.Fragment>
                  ))}
                </div>
                <a
                  href={`mailto:${brand.email}`}
                  className="block font-medium text-[#E9D9B3] transition-colors hover:text-white"
                >
                  {brand.email}
                </a>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs font-semibold uppercase tracking-[0.14em]">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[36px] items-center text-[#E9D9B3] transition-colors hover:text-white"
                  >
                    WhatsApp ↗
                  </a>
                  {brand.instagramUrl ? (
                    <a
                      href={brand.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[36px] items-center text-slate-300 transition-colors hover:text-white"
                    >
                      Instagram ↗
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pr-16 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:pr-20 lg:mt-12 lg:pr-0">
          <p>© {new Date().getFullYear()} {brand.name}. All rights reserved.</p>
          <div className="flex flex-wrap gap-5">
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/newsletter/preferences" className="hover:text-white">Email Preferences</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

const Footer = ({ variant = 'full' }) => {
  const { siteConfig, mediaPosts = [] } = usePublicContent();
  const brand = siteConfig?.brand || {};

  if (variant === 'compact') {
    return <CompactFooter brand={brand} />;
  }

  return <FullFooter brand={brand} hasStories={mediaPosts.length > 0} />;
};

export default Footer;
