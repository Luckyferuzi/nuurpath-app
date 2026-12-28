import React from 'react';
import { Link } from 'react-router-dom';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { buildWhatsAppUrl } from '../lib/whatsapp.js';

const travelLinks = [
  { to: '/packages', label: 'Hajj & Umrah' },
  { to: '/packages?category=travel', label: 'Halal Holidays' },
  { to: '/book-flight', label: 'Flight Ticketing' },
  { to: '/services/request', label: 'Visas & Passports' },
  { to: '/book-consultation', label: 'Private Consultation' },
];

const companyLinks = [
  { to: '/about', label: 'About NuurPath' },
  { to: '/stories', label: 'Travel Stories' },
  { to: '/contact', label: 'Contact & Offices' },
  { to: '/terms', label: 'Terms & Conditions' },
  { to: '/privacy', label: 'Privacy Policy' },
];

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

const FullFooter = ({ brand }) => {
  const whatsappUrl = buildWhatsAppUrl('Assalamu alaikum NuurPath team, I would like to inquire about your travel services.');

  return (
    <footer className="np-nuur-dark border-t border-[#153142] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_1fr_1fr_1.1fr]">
          <div>
            <Link to="/" className="inline-flex items-center gap-3.5 text-left">
              <div className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white/95 px-2.5 py-1.5 shadow-sm">
                <img
                  src="/nuurpath-logo-clean.png"
                  alt={brand.shortName || 'NuurPath'}
                  className="h-10 w-auto object-contain"
                  loading="eager"
                  onError={(e) => {
                    e.currentTarget.src = '/nuurpath-logo.png';
                  }}
                />
              </div>
              <div>
                <p className="font-display text-xl font-semibold tracking-tight text-white">
                  {brand.shortName || 'NuurPath'}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C49A3D]">
                  International Ltd
                </p>
              </div>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-300">
              {brand.tagline}
            </p>
            <p className="mt-4 text-xs font-medium text-[#E9D9B3]">
              {brand.officeHours}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A3D]">
              Services
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
              {travelLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="transition-colors hover:text-[#E9D9B3]">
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
                  <Link to={link.to} className="transition-colors hover:text-[#E9D9B3]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A3D]">
              Visit & Connect
            </p>
            <div className="mt-4 space-y-3 text-sm leading-6 text-slate-200">
              <p>{brand.address}</p>
              <p className="font-medium text-white">{brand.phones}</p>
              <a
                href={`mailto:${brand.email}`}
                className="block font-medium text-[#E9D9B3] transition-colors hover:text-white"
              >
                {brand.email}
              </a>
              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold uppercase tracking-[0.14em]">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#E9D9B3] transition-colors hover:text-white"
                >
                  WhatsApp ↗
                </a>
                {brand.instagramUrl ? (
                  <a
                    href={brand.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-300 transition-colors hover:text-white"
                  >
                    Instagram ↗
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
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
  const { siteConfig } = usePublicContent();
  const brand = siteConfig?.brand || {};

  if (variant === 'compact') {
    return <CompactFooter brand={brand} />;
  }

  return <FullFooter brand={brand} />;
};

export default Footer;
