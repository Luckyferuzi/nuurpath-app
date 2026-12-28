import React from 'react';
import { Link } from 'react-router-dom';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { PublicPageHeader, PublicPageShell, PublicSectionHeading } from './PublicPageShell.jsx';

const CORE_VALUES = [
  'Ikhlas — Sincerity of Intention',
  'Integrity & Honest Pricing',
  'Compassion & Personal Care',
  'Ihsan — Spiritual Excellence',
  'Accessibility & Inclusion',
  'Amanah — Protecting Client Trust',
];

const DESTINATIONS = [
  {
    region: 'Tanzania & East Africa',
    accent: 'border-t-2 border-[#0B5D3B]',
    places: 'Zanzibar, Serengeti, Ngorongoro, Pemba, Mafia Island, Dar es Salaam, Bukoba, Mombasa, Lamu, Kigali & Kampala.',
  },
  {
    region: 'Middle East & Sacred Cities',
    accent: 'border-t-2 border-[#C49A3D]',
    places: 'Makkah, Madinah, Jeddah, Dubai, Abu Dhabi, Doha, Muscat, Salalah, Bahrain, Kuwait & Jordan.',
  },
  {
    region: 'Asia, Africa & Europe',
    accent: 'border-t-2 border-[#0B5694]',
    places: 'Turkey (Istanbul, Konya, Bursa), Malaysia, Indonesia, Maldives, Morocco, Egypt, Andalusia (Spain), Bosnia & London.',
  },
];

const UNITS = [
  {
    title: 'Client Service & Travel Support',
    detail: 'Travel consultants, visa assistants, and ticketing specialists coordinating itineraries, bookings, and document checks.',
  },
  {
    title: 'Sisters in Nuur',
    detail: 'A confidential support space for Muslim women—private faith-based counselling, revert mentorship, and women-only travel groups.',
  },
  {
    title: 'Education & Pre-Umrah Preparation',
    detail: 'Structured fiqh and ritual workshops so every pilgrim travels prepared mentally, practically, and spiritually.',
  },
  {
    title: 'NuurPath Ummah Support & 2028 Hajj Savings',
    detail: 'Ramadan community drives, youth empowerment, and the upcoming 2028 Hajj Savings & Readiness Programme.',
  },
];

function getInitials(name) {
  const parts = String(name || 'NP').trim().split(/\s+/).filter(Boolean);
  const meaningful = parts.filter((part) => !/^(dr\.?|sheikh|ustadh|haji)$/i.test(part));
  if (meaningful.length >= 2) {
    return `${meaningful[0][0]}${meaningful[1][0]}`.toUpperCase();
  }
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return String(meaningful[0] || parts[0] || 'NP').slice(0, 2).toUpperCase();
}

const Team = () => {
  const { siteConfig } = usePublicContent();
  const about = siteConfig?.about || {};
  const advisors = Array.isArray(about.advisors) ? about.advisors : [];

  return (
    <div className="bg-white text-[#0D1B24]">
      <PublicPageHeader
        eyebrow={about.eyebrow || 'About NuurPath'}
        title={about.headline || 'Founded on sincerity, professionalism, and personal care.'}
        description={about.story}
        coverImage="/hero-travel.jpg"
        actions={(
          <>
            <Link
              to="/packages"
              className="rounded-full bg-[#0B5D3B] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#094c30]"
            >
              Explore Packages ↗
            </Link>
            <Link
              to="/book-consultation"
              className="rounded-full bg-white/12 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              Request Consultation
            </Link>
          </>
        )}
        aside={(
          <div className="rounded-2xl bg-white/10 p-5 text-sm leading-6 text-slate-200 backdrop-blur-md">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D9B3]">Our Principle</p>
            <p className="mt-2">{about.mission}</p>
          </div>
        )}
      />

      <PublicPageShell background="white" contentClassName="py-16">
        <PublicSectionHeading
          eyebrow="Leadership & Advisors"
          title="The people behind NuurPath"
          description="Dedicated leadership combining spiritual oversight, international travel operations, and community care."
        />

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {advisors.map((person, idx) => (
            <article key={`${person.name}-${idx}`} className="rounded-2xl bg-[#F7F8F6] p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#081B26] text-sm font-bold text-[#E9D9B3]">
                  {getInitials(person.name)}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#081B26]">{person.name}</h3>
                  <p className="text-xs font-medium text-[#9A7422]">{person.role}</p>
                </div>
              </div>
              {person.bio && <p className="mt-4 text-sm leading-6 text-[#52626D]">{person.bio}</p>}
            </article>
          ))}
        </div>

        <div className="mt-12 rounded-2xl np-nuur-dark p-7 text-white sm:p-9">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E9D9B3]">Our Values</p>
          <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_VALUES.map((val) => (
              <div key={val} className="flex items-center gap-2.5 text-sm font-medium text-slate-100">
                <span className="font-bold text-[#6EE7B7]">✓</span>
                <span>{val}</span>
              </div>
            ))}
          </div>
        </div>
      </PublicPageShell>

      <PublicPageShell background="stone" contentClassName="py-16">
        <PublicSectionHeading
          eyebrow="Global Reach"
          title="Destinations & Specialized Units"
          description="From Tanzania & East Africa journeys to sacred cities and international halal-friendly hubs."
        />

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {DESTINATIONS.map((dest) => (
            <div key={dest.region} className={`${dest.accent} pt-5`}>
              <h3 className="font-display text-2xl font-semibold text-[#081B26]">{dest.region}</h3>
              <p className="mt-2.5 text-sm leading-6 text-[#52626D]">{dest.places}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {UNITS.map((unit) => (
            <div key={unit.title} className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(8,27,38,0.04)]">
              <h3 className="text-base font-semibold text-[#081B26]">{unit.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#52626D]">{unit.detail}</p>
            </div>
          ))}
        </div>
      </PublicPageShell>
    </div>
  );
};

export default Team;
