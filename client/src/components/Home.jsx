import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveBackendUrl } from '../lib/api';
import {
  formatPackagePrice,
  getPackageHighlights,
  getPackageId,
  getPackageRouteSummary,
  getPackageShortDescription,
  getPackageTypeLabel,
} from '../lib/packagePresentation.js';
import {
  getServiceCtaLabel,
  getServiceEntryPath,
  getServiceIntent,
  getServicePublicDescription,
} from '../lib/servicePresentation.js';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { PublicPageShell, PublicSectionHeading } from './PublicPageShell.jsx';
import PackageMediaImage from './PackageMediaImage.jsx';
import TravelEvidenceSection from './TravelEvidenceSection.jsx';
import MemoriesGallery from './MemoriesGallery.jsx';
import NewsletterForm from './NewsletterForm.jsx';

const HERO_STRIP_DESKS = [
  {
    id: 'pilgrimage',
    number: '01',
    title: 'Hajj & Umrah',
    subtitle: 'Guided departures & classes',
    to: '/packages?category=pilgrimage',
    accent: 'text-[#6EE7B7]',
  },
  {
    id: 'travel',
    number: '02',
    title: 'Halal Holidays',
    subtitle: 'Tanzania, Dubai, Turkey & more',
    to: '/packages?category=travel',
    accent: 'text-[#7DD3FC]',
  },
  {
    id: 'flights',
    number: '03',
    title: 'Flight Ticketing',
    subtitle: 'Global routes & clear quotes',
    to: '/book-flight',
    accent: 'text-[#7DD3FC]',
  },
  {
    id: 'visas',
    number: '04',
    title: 'Visas & Passports',
    subtitle: 'Applications & readiness help',
    to: '/services/request',
    accent: 'text-[#E9D9B3]',
  },
];

const CARE_PRINCIPLES = [
  {
    rule: 'border-t-2 border-[#0B5D3B]',
    tagColor: 'text-[#0B5D3B]',
    title: 'Transparent Arrangements',
    description: 'Clear dates, flights, hotels, and inclusions upfront—no hidden costs or automated checkout traps.',
  },
  {
    rule: 'border-t-2 border-[#0B5694]',
    tagColor: 'text-[#0B5694]',
    title: 'Dedicated Human Guidance',
    description: 'Every request is reviewed personally by our Dar es Salaam and Bukoba team with direct WhatsApp follow-up.',
  },
  {
    rule: 'border-t-2 border-[#C49A3D]',
    tagColor: 'text-[#9A7422]',
    title: 'Faith-Grounded Values',
    description: 'Halal-first stays, scholar-led pre-departure preparation, and dedicated support including Sisters in Nuur.',
  },
];

const SUPPLEMENTAL_SERVICE_DESKS = [
  {
    key: 'flight',
    title: 'Flight Ticketing & Global Routes',
    description: 'Clear airline fare quotes for East Africa, Middle East, Asia, and Europe with seat and baggage options explained upfront.',
    ctaLabel: 'Request Flight Quote',
    to: '/book-flight',
    dotColor: 'bg-[#0B5694]',
  },
  {
    key: 'visa',
    title: 'Visa & Embassy Assistance',
    description: 'Document checklists, form review, and submission follow-up for Umrah, Hajj, tourist, business, and study visas.',
    ctaLabel: 'Start Visa Guidance',
    to: '/services/request',
    dotColor: 'bg-[#C49A3D]',
  },
  {
    key: 'passport',
    title: 'Passport & Travel Readiness',
    description: 'Practical help preparing new or renewed passport files, minimum validity checks, and required supporting records.',
    ctaLabel: 'Request Passport Help',
    to: '/services/request',
    dotColor: 'bg-[#C49A3D]',
  },
  {
    key: 'holiday',
    title: 'Tailored Halal Holidays',
    description: 'Family and small-group itineraries across Zanzibar, Serengeti, Turkey, Dubai, and beyond with halal-conscious stays.',
    ctaLabel: 'Plan Custom Trip',
    to: '/book-consultation',
    dotColor: 'bg-[#0B5D3B]',
  },
];

const SIGNATURE_PROGRAMMES = [
  {
    eyebrow: 'Spiritual & Practical Preparation',
    title: 'Pre-Umrah & Hajj Classes',
    text: 'Travel with clarity—our sheikhs walk pilgrims through step-by-step rituals, Ihram guidance, and practical group logistics before departure.',
    to: '/about',
    cta: 'Meet Our Scholars →',
  },
  {
    eyebrow: 'Dedicated Women’s Desk',
    title: 'Sisters in Nuur',
    text: 'A respectful space offering private advice, revert mentorship, and women-centered Umrah and holiday group departures.',
    to: '/book-consultation',
    cta: 'Book Private Session →',
  },
  {
    eyebrow: 'How Arrangement Works',
    title: '1. Inquire · 2. Review · 3. Confirm',
    text: 'Send a request with zero online card traps. Our Dar es Salaam and Bukoba consultants check availability and follow up directly on WhatsApp.',
    to: '/contact',
    cta: 'Dar es Salaam & Bukoba →',
  },
];

function isPilgrimagePackage(pkg) {
  const combined = `${pkg?.type || ''} ${pkg?.title || ''} ${pkg?.destination || ''}`.toLowerCase();
  return combined.includes('umrah') || combined.includes('hajj') || combined.includes('makkah') || combined.includes('madinah');
}

const Home = () => {
  const {
    packages,
    featuredPackages,
    services,
    siteConfig,
    packagesLoading,
  } = usePublicContent();

  const [heroMode, setHeroMode] = useState('pilgrimage');

  const hero = siteConfig?.hero || {};

  const coverSlides = {
    pilgrimage: {
      src: hero.imageUrl || '/hero-makkah.jpg',
      alt: hero.imageCaption || 'Makkah · Al-Masjid al-Haram',
      badge: 'Pilgrimage & Sacred Travel',
    },
    travel: {
      src: hero.secondaryImageUrl || '/hero-travel.jpg',
      alt: hero.secondaryImageCaption || 'Halal Travel · Global Destinations',
      badge: 'Halal Holidays, Flights & Visas',
    },
  };
  const activeSlide = coverSlides[heroMode] || coverSlides.pilgrimage;

  const showcasedPackages = useMemo(() => {
    const base = featuredPackages.length > 0 ? featuredPackages : packages;
    return base.slice(0, 3);
  }, [featuredPackages, packages]);

  const beyondServiceRows = useMemo(() => {
    const liveRows = (services || []).slice(0, 4).map((service) => {
      const intent = getServiceIntent(service);
      const dotColor = intent === 'visa' || intent === 'passport' || intent === 'document'
        ? 'bg-[#C49A3D]'
        : intent === 'flight'
          ? 'bg-[#0B5694]'
          : 'bg-[#0B5D3B]';
      return {
        key: `live-${service.id}`,
        intent,
        title: service.title,
        description: getServicePublicDescription(service),
        ctaLabel: getServiceCtaLabel(service),
        to: getServiceEntryPath(service),
        dotColor,
      };
    });

    if (liveRows.length >= 4) {
      return liveRows;
    }

    const coveredIntents = new Set(liveRows.map((row) => row.intent));
    const additions = SUPPLEMENTAL_SERVICE_DESKS.filter((desk) => !coveredIntents.has(desk.key));
    return [...liveRows, ...additions].slice(0, 4);
  }, [services]);

  const getPackageImage = (pkg) => {
    const first = Array.isArray(pkg?.images) && pkg.images.length > 0 ? pkg.images[0] : '';
    if (!first) {
      return isPilgrimagePackage(pkg) ? '/hero-makkah.jpg' : '/hero-travel.jpg';
    }
    return resolveBackendUrl(first);
  };

  return (
    <div className="bg-white text-[#0D1B24]">
      {/* 1. Full-Bleed Editorial Photographic Hero Cover */}
      <section className="relative min-h-[560px] lg:min-h-[620px] flex flex-col justify-between overflow-hidden bg-[#081B26] text-white">
        <img
          src={activeSlide.src}
          alt={activeSlide.alt}
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700"
          loading="eager"
        />
        {/* Deep cinematic left-to-right gradient scrim for effortless text legibility */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#081B26]/92 via-[#081B26]/72 to-[#081B26]/25"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#081B26]/85 via-transparent to-[#081B26]/20"
          aria-hidden="true"
        />

        {/* Hero Copy Overlay */}
        <div className="relative z-10 mx-auto w-full max-w-7xl flex-1 flex flex-col justify-center px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <div className="flex items-start gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E9D9B3] sm:tracking-[0.22em]">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0B5D3B] ring-2 ring-[#6EE7B7]/40" aria-hidden="true" />
              <span>{hero.eyebrow || 'Hajj & Umrah · Halal Travel · Flights · Visas'}</span>
            </div>

            <h1 className="font-display mt-4 text-4xl font-semibold leading-[1.06] text-white sm:text-5xl lg:text-[3.85rem]">
              {hero.headline || 'Sacred Journeys & Halal Travel. Guided with Light.'}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
              {hero.subtitle || 'Umrah and Hajj programmes, halal holidays, worldwide air ticketing, and visa or passport assistance—arranged personally by our team.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={hero.primaryCtaLink || '/packages'}
                className="inline-flex items-center gap-2 rounded-full bg-[#0B5D3B] px-7 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#094c30]"
              >
                <span>{hero.primaryCtaLabel || 'Explore Packages'}</span>
                <span aria-hidden="true">↗</span>
              </Link>
              <Link
                to={hero.secondaryCtaLink || '/book-flight'}
                className="inline-flex items-center gap-2 px-2 py-2.5 text-sm font-medium text-[#E9D9B3] underline-offset-4 transition hover:text-white hover:underline"
              >
                <span>{hero.secondaryCtaLabel || 'Flights & Visa Support'}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* Subtle bottom-right cover scene toggle */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5 text-xs text-slate-300">
            <span>{hero.locationLabel || 'Dar es Salaam & Bukoba, Tanzania · info@nuurpath.com'}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHeroMode('pilgrimage')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  heroMode === 'pilgrimage'
                    ? 'bg-white text-[#081B26]'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                Makkah & Madinah
              </button>
              <button
                type="button"
                onClick={() => setHeroMode('travel')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  heroMode === 'travel'
                    ? 'bg-white text-[#081B26]'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                Halal Travel & Holidays
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Borderless Four-Desk Quick Navigation Band */}
      <section className="border-t border-white/10 bg-[#081B26] text-white">
        <div className="mx-auto grid max-w-7xl divide-y divide-white/10 px-4 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:px-8">
          {HERO_STRIP_DESKS.map((desk) => (
            <Link
              key={desk.id}
              to={desk.to}
              className="group flex items-center justify-between gap-4 px-4 py-5 transition hover:bg-white/5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-bold tracking-[0.18em] ${desk.accent}`}>{desk.number}</span>
                  <h2 className="text-sm font-semibold text-white group-hover:text-[#E9D9B3]">{desk.title}</h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">{desk.subtitle}</p>
              </div>
              <span className="text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-white" aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Programmes (Open, Clean Photographic Cards on Calm Stone Canvas) */}
      <PublicPageShell background="stone" contentClassName="py-16 sm:py-20">
        <PublicSectionHeading
          eyebrow="Featured Programmes"
          title="Upcoming Umrah, Hajj & Holiday Departures"
          description="Transparent inclusions and structured itineraries curated directly by our team."
          actions={(
            <Link
              to="/packages"
              className="rounded-full bg-[#081B26] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#0B5694]"
            >
              Explore All Packages ↗
            </Link>
          )}
        />

        {packagesLoading && showcasedPackages.length === 0 ? (
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="animate-pulse overflow-hidden rounded-2xl bg-white shadow-sm">
                <div className="h-60 bg-[#E4E8E5]" />
                <div className="space-y-3 p-6">
                  <div className="h-4 w-24 rounded bg-[#E4E8E5]" />
                  <div className="h-7 w-3/4 rounded bg-[#E4E8E5]" />
                </div>
              </div>
            ))}
          </div>
        ) : showcasedPackages.length > 0 ? (
          <div
            className={`mt-10 grid gap-8 ${
              showcasedPackages.length === 1
                ? 'max-w-xl grid-cols-1'
                : showcasedPackages.length === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {showcasedPackages.map((pkg) => {
              const pkgId = getPackageId(pkg);
              const isPilgrimage = isPilgrimagePackage(pkg);
              const highlights = getPackageHighlights(pkg);
              const routeSummary = getPackageRouteSummary(pkg);

              return (
                <article
                  key={pkgId}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_6px_28px_rgba(8,27,38,0.06)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(8,27,38,0.10)]"
                >
                  <Link to={`/packages/${pkgId}`} className="block overflow-hidden">
                    <PackageMediaImage
                      src={getPackageImage(pkg)}
                      fallbackSrc={isPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg'}
                      alt={pkg.title}
                      className="h-64 sm:h-72"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#9A7422]">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white ${
                            isPilgrimage ? 'bg-[#0B5D3B]' : 'bg-[#0B5694]'
                          }`}
                        >
                          {getPackageTypeLabel(pkg.type)}
                        </span>
                        <span className="truncate">{routeSummary || pkg.destination || 'Guided Route'}</span>
                      </div>
                      {pkg.duration ? <span className="shrink-0">{pkg.duration}</span> : null}
                    </div>

                    <h3 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">
                      <Link to={`/packages/${pkgId}`} className="hover:text-[#0B5694]">
                        {pkg.title}
                      </Link>
                    </h3>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#52626D]">
                      {getPackageShortDescription(pkg.description, 105)}
                    </p>

                    <div className="mt-5 flex items-baseline justify-between border-t border-[#F0F2F0] pt-4">
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A8791]">
                          Starting from
                        </span>
                        <span className="tabular-nums text-2xl font-bold text-[#0B5D3B]">
                          {formatPackagePrice(pkg.price)}
                        </span>
                        <span className="ml-1 text-xs text-[#52626D]">/ person</span>
                      </div>

                      <Link
                        to={`/packages/${pkgId}`}
                        className="rounded-full bg-[#F7F8F6] px-4 py-2 text-xs font-semibold text-[#081B26] transition hover:bg-[#081B26] hover:text-white"
                      >
                        Details ↗
                      </Link>
                    </div>

                    {highlights.length > 0 && (
                      <ul className="mt-4 space-y-1 text-xs text-[#52626D]">
                        {highlights.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <span className="font-bold text-[#0B5D3B]">✓</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl bg-white p-10 text-center text-sm text-[#52626D] shadow-xs">
            Programmes are currently being prepared. Reach our team directly for upcoming departure dates.
          </div>
        )}
      </PublicPageShell>

      {/* 4. Travel Services & Visas Editorial Showcase (Borderless Split Layout) */}
      <PublicPageShell background="white" contentClassName="py-16 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
          <div className="min-w-0 overflow-hidden rounded-3xl bg-[#081B26] shadow-[0_18px_48px_rgba(8,27,38,0.12)]">
            <img
              src="/hero-travel.jpg"
              alt="Halal holidays, international flights, and visa services"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
            />
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#0B5694]">
              Beyond Packages
            </p>
            <h2 className="font-display mt-2 text-3xl font-semibold text-[#081B26] sm:text-4xl">
              Flights, visas, passports &amp; tailored holidays under one roof
            </h2>
            <p className="mt-3 text-base leading-7 text-[#52626D]">
              Whether you only need an airfare quote, Umrah or tourist visa processing, or passport guidance, our dedicated travel desk responds personally—without complicated portals.
            </p>

            <div className="mt-8 divide-y divide-[#E4E8E5] border-y border-[#E4E8E5]">
              {beyondServiceRows.map((service) => (
                <Link
                  key={service.key}
                  to={service.to}
                  className="group flex flex-col gap-2 py-4 transition sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:hover:pl-1.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      <span className={`h-2 w-2 rounded-full shrink-0 ${service.dotColor}`} aria-hidden="true" />
                      <h3 className="text-sm font-semibold text-[#081B26] group-hover:text-[#0B5694]">
                        {service.title}
                      </h3>
                    </div>
                    <p className="mt-1 pl-4 text-xs leading-5 text-[#52626D]">
                      {service.description}
                    </p>
                  </div>
                  <span className="shrink-0 pl-4 text-xs font-semibold text-[#0B5694] sm:pl-0">
                    {service.ctaLabel} →
                  </span>
                </Link>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/book-flight"
                className="inline-flex max-w-full items-center justify-center rounded-full bg-[#0B5694] px-6 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#084476]"
              >
                Request Flight Quote ↗
              </Link>
              <Link
                to="/services/request"
                className="inline-flex max-w-full items-center justify-center rounded-full bg-[#F7F8F6] px-6 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#081B26] transition hover:bg-[#E9EEEC]"
              >
                Visa &amp; Passport Help →
              </Link>
            </div>
          </div>
        </div>
      </PublicPageShell>

      {/* 5. Care Principles & Signature Preparation */}
      <PublicPageShell background="stone" contentClassName="py-14 sm:py-16">
        <PublicSectionHeading
          eyebrow="Our Commitment"
          title="Why travelers trust NuurPath"
        />

        <div className="mt-8 grid gap-8 md:grid-cols-3 lg:gap-10">
          {CARE_PRINCIPLES.map((item, idx) => (
            <div key={item.title} className={`${item.rule} pt-5`}>
              <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${item.tagColor}`}>
                0{idx + 1}
              </p>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-sm leading-7 text-[#52626D]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </PublicPageShell>

      <PublicPageShell background="white" contentClassName="py-14 sm:py-16">
        <PublicSectionHeading
          eyebrow="Preparation & Process"
          title="Guided from first inquiry to return"
          description="Alongside our Dar es Salaam (GSM Plaza) and Bukoba desks, every traveler receives practical preparation and personal WhatsApp support."
        />

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {SIGNATURE_PROGRAMMES.map((item) => (
            <article key={item.title} className="flex flex-col justify-between rounded-2xl bg-[#F7F8F6] p-6 sm:p-7">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A7422]">{item.eyebrow}</p>
                <h3 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#52626D]">{item.text}</p>
              </div>
              <Link to={item.to} className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#0B5694] hover:underline">
                {item.cta}
              </Link>
            </article>
          ))}
        </div>
      </PublicPageShell>

      {/* 6. Travel Stories & Traveler Testimonials */}
      <TravelEvidenceSection />
      <MemoriesGallery />

      {/* 7. Pre-Footer Consultation & Seasonal Schedules Photographic Showcase */}
      <PublicPageShell background="stone" contentClassName="py-12 sm:py-16">
        <div className="relative overflow-hidden rounded-3xl bg-[#081B26] shadow-[0_24px_60px_rgba(8,27,38,0.16)]">
          <img
            src="/hero-travel.jpg"
            alt="Sunlit stone courtyard arches overlooking the mosque horizon"
            className="absolute inset-0 h-full w-full object-cover object-center"
            loading="lazy"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#081B26]/92 via-[#081B26]/76 to-[#081B26]/48"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#081B26]/82 via-transparent to-[#081B26]/35"
            aria-hidden="true"
          />

          <div className="relative z-10 grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:p-14">
            <div className="text-white">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#E9D9B3]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C49A3D]" aria-hidden="true" />
                <span>Personal Guidance</span>
              </div>
              <h2 className="font-display mt-3 text-3xl font-semibold leading-tight text-white sm:text-4xl">
                Speak with a NuurPath advisor directly
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-slate-200 sm:text-base">
                Plan your journey with our Dar es Salaam or Bukoba team — from Umrah preparation and Sisters in Nuur departures to custom holidays and visa support.
              </p>
              <div className="mt-7 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap">
                <Link
                  to="/book-consultation"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0B5D3B] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-md transition hover:bg-[#0D7248]"
                >
                  Book Consultation
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  Contact Offices
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-white/30 bg-white/95 p-6 shadow-[0_20px_50px_rgba(8,27,38,0.28)] backdrop-blur-md sm:p-8">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#0B5D3B]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0B5D3B]" aria-hidden="true" />
                <span>Seasonal Schedules</span>
              </div>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">
                Stay informed on upcoming departures
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#52626D]">
                Get notified when new Umrah groups, Ramadan dates, and Halal holiday schedules open for booking.
              </p>
              <div className="mt-5">
                <NewsletterForm variant="panel" />
              </div>
            </div>
          </div>
        </div>
      </PublicPageShell>
    </div>
  );
};

export default Home;
