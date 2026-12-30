import React, { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { getStaffPortalEntryPath } from '../lib/staffWorkspace.js';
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
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const tapStateRef = useRef({ count: 0, timerId: null });
  const whatsappUrl = buildWhatsAppUrl('Assalamu alaikum NuurPath team, I would like to inquire about your travel services.');
  const phoneEntries = getPhoneEntries(brand.phones);
  const companyLinks = getCompanyLinks(hasStories);

  useEffect(() => () => {
    if (tapStateRef.current.timerId) {
      window.clearTimeout(tapStateRef.current.timerId);
    }
  }, []);

  const handleCopyrightTap = () => {
    if (tapStateRef.current.timerId) {
      window.clearTimeout(tapStateRef.current.timerId);
    }
    tapStateRef.current.count += 1;
    if (tapStateRef.current.count >= 5) {
      tapStateRef.current.count = 0;
      tapStateRef.current.timerId = null;
      navigate(getStaffPortalEntryPath(user, isAuthenticated));
      return;
    }
    tapStateRef.current.timerId = window.setTimeout(() => {
      tapStateRef.current.count = 0;
      tapStateRef.current.timerId = null;
    }, 2500);
  };

  return (
    <footer className="np-nuur-dark border-t border-[#153142] text-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-9 lg:px-8 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_2fr] lg:gap-10">
          <div>
            <Link to="/" className="inline-flex items-center text-left">
              <div className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white/95 px-2.5 py-1.5 shadow-sm">
                <img
                  src="/nuurpath-logo-clean.png"
                  alt={brand.name || 'NuurPath International Ltd'}
                  className="h-9 w-auto object-contain"
                  loading="eager"
                  onError={(e) => {
                    e.currentTarget.src = '/nuurpath-logo.png';
                  }}
                />
              </div>
            </Link>
            <p className="mt-2.5 max-w-xs text-[13px] leading-6 text-slate-300">
              {brand.tagline}
            </p>
            {brand.officeHours ? (
              <p className="mt-1.5 text-xs font-medium text-[#E9D9B3]">
                Office hours: {brand.officeHours}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:gap-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C49A3D]">
                Services
              </p>
              <ul className="mt-2.5 space-y-1.5 text-[13px] text-slate-200">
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
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C49A3D]">
                NuurPath
              </p>
              <ul className="mt-2.5 space-y-1.5 text-[13px] text-slate-200">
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
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C49A3D]">
                Visit & Connect
              </p>
              <div className="mt-2.5 space-y-1.5 text-[13px] leading-5 text-slate-200">
                <p>{brand.address}</p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium text-white">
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
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] sm:pr-16 lg:pr-0">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center py-1 text-[#E9D9B3] transition-colors hover:text-white"
                  >
                    WhatsApp ↗
                  </a>
                  {brand.instagramUrl ? (
                    <a
                      href={brand.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center py-1 text-slate-300 transition-colors hover:text-white"
                    >
                      Instagram ↗
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-white/10 pr-16 pt-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:pr-20 lg:mt-7 lg:pr-0">
          <p onClick={handleCopyrightTap} className="select-none">© {new Date().getFullYear()} {brand.name}. All rights reserved.</p>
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
