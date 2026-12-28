import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { useExchangeRates } from '../hooks/useExchangeRates.js';
import axios, { resolveBackendUrl } from '../lib/api';
import { buildWhatsAppUrl } from '../lib/whatsapp.js';
import { PublicPageShell } from './PublicPageShell.jsx';
import PackageMediaImage from './PackageMediaImage.jsx';
import {
  formatPackagePrice,
  getPackageHighlights,
  getPackageJourneyStops,
  getPackageRouteSummary,
  getPackageShortDescription,
  getPackageSupportLine,
  getPackageTypeLabel,
} from '../lib/packagePresentation.js';

function isPilgrimagePackage(pkg) {
  const combined = `${pkg?.type || ''} ${pkg?.title || ''} ${pkg?.destination || ''}`.toLowerCase();
  return combined.includes('umrah') || combined.includes('hajj') || combined.includes('makkah') || combined.includes('madinah');
}

const PackageDetails = () => {
  const { isAuthenticated } = useAuth();
  const { packages, siteConfig } = usePublicContent();
  const { id } = useParams();
  const navigate = useNavigate();
  const cachedPackage = useMemo(
    () => packages.find((item) => String(item?._id || item?.id) === String(id)) || null,
    [packages, id]
  );
  const [pkg, setPkg] = useState(cachedPackage);
  const [loading, setLoading] = useState(!cachedPackage);
  const [reviews, setReviews] = useState([]);
  const [pageError, setPageError] = useState(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [actionFeedback, setActionFeedback] = useState('');
  const [currency, setCurrency] = useState('USD');
  const rates = useExchangeRates();

  useEffect(() => {
    if (!pkg && cachedPackage) {
      setPkg(cachedPackage);
      setLoading(false);
    }
  }, [cachedPackage, pkg]);

  useEffect(() => {
    setActionFeedback('');
  }, [id]);

  useEffect(() => {
    let isActive = true;
    const fetchPackageDetails = async () => {
      if (!cachedPackage) setLoading(true);
      try {
        const response = await axios.get(`/packages/${id}`);
        if (!isActive) return;
        setPkg(response.data);
        setPageError(null);
      } catch (err) {
        if (!isActive) return;
        setPageError(
          err?.response?.status === 404
            ? 'This package is no longer available.'
            : 'Unable to load package details right now.'
        );
      } finally {
        if (isActive) setLoading(false);
      }
    };
    fetchPackageDetails();
    return () => { isActive = false; };
  }, [cachedPackage, id]);

  useEffect(() => {
    if (!pkg?.id && !pkg?.title) {
      setReviews([]);
      return undefined;
    }

    let isActive = true;
    const fetchReviews = async () => {
      try {
        const reviewsRes = await axios.get('/reviews');
        if (!isActive) return;
        const allReviews = Array.isArray(reviewsRes.data) ? reviewsRes.data : [];
        const currentPkgId = Number(pkg.id || pkg._id || id);
        const packageReviews = allReviews.filter((review) => {
          if (!review.isVisible) return false;
          if (review.packageId && Number(review.packageId) === currentPkgId) return true;
          return Boolean(pkg.title && review.comment && review.comment.includes(`Review for ${pkg.title}`));
        });
        setReviews(packageReviews);
      } catch (err) {
        console.error('Failed to load package reviews:', err);
      }
    };

    fetchReviews();
    return () => { isActive = false; };
  }, [id, pkg?.id, pkg?._id, pkg?.title]);

  useEffect(() => {
    if (!isAuthenticated) {
      setIsWishlisted(false);
      return undefined;
    }
    let isActive = true;
    axios.get(`/wishlist/check/${id}`)
      .then((res) => { if (isActive) setIsWishlisted(Boolean(res.data?.isWishlisted)); })
      .catch(() => {});
    return () => { isActive = false; };
  }, [id, isAuthenticated]);

  const toggleWishlist = async () => {
    if (!isAuthenticated) {
      setActionFeedback('Sign in to save packages for later.');
      return;
    }
    try {
      await axios.post(`/wishlist/${id}`);
      setIsWishlisted((prev) => {
        const next = !prev;
        setActionFeedback(next ? 'Saved to your account.' : 'Removed from saved packages.');
        return next;
      });
    } catch (err) {
      setActionFeedback('Unable to update saved packages right now.');
    }
  };

  const handleDownloadItinerary = async () => {
    try {
      const response = await axios.get(`/itinerary/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${pkg.title.replace(/[^a-zA-Z0-9]/g, '_')}_Itinerary.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setActionFeedback('Unable to download PDF itinerary right now.');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: pkg.title, url: window.location.href });
      } catch (_) {}
      return;
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      setActionFeedback('Link copied to clipboard.');
    } catch (_) {}
  };

  if (loading) {
    return (
      <div className="bg-[#F7F8F6]">
        <PublicPageShell background="stone">
          <div className="rounded-2xl bg-white p-12 text-center text-sm text-[#52626D] shadow-xs">
            Loading programme details...
          </div>
        </PublicPageShell>
      </div>
    );
  }

  if (pageError || !pkg) {
    return (
      <div className="bg-[#F7F8F6]">
        <PublicPageShell background="stone">
          <div className="rounded-2xl bg-white p-12 text-center shadow-xs">
            <p className="text-base font-medium text-[#081B26]">{pageError || 'Programme not found.'}</p>
            <Link to="/packages" className="mt-5 inline-block rounded-full bg-[#081B26] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white">
              Back to Programmes
            </Link>
          </div>
        </PublicPageShell>
      </div>
    );
  }

  const isPilgrimage = isPilgrimagePackage(pkg);
  const journeyStops = getPackageJourneyStops(pkg);
  const routeSummary = getPackageRouteSummary(pkg);
  const typeLabel = getPackageTypeLabel(pkg.type);
  const highlights = getPackageHighlights(pkg);
  const supportLine = getPackageSupportLine(pkg);
  const formattedPrice = formatPackagePrice(pkg.price, currency, rates[currency] || 1);
  const primaryImage = pkg.images?.[0]
    ? resolveBackendUrl(pkg.images[0])
    : (isPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg');
  const headerBackdropImage = isPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg';
  const primaryPhone = String(siteConfig?.brand?.phones || '').split('/')[0]?.trim() || '+255 767 770 939';

  let itineraryData = null;
  try {
    const parsed = JSON.parse(pkg.itinerary);
    if (Array.isArray(parsed)) itineraryData = parsed;
  } catch (_) {
    itineraryData = null;
  }

  const relatedPackages = packages
    .filter((item) => String(item?._id || item?.id) !== String(pkg?._id || pkg?.id || id))
    .slice(0, 3);

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      {/* Full-Bleed Programme Cover */}
      <section className="relative overflow-hidden bg-[#081B26] text-white">
        <img
          src={headerBackdropImage}
          alt={pkg.title}
          className="absolute inset-0 h-full w-full object-cover object-[center_62%] opacity-60"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#081B26]/94 via-[#081B26]/78 to-[#081B26]/42" aria-hidden="true" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link to="/packages" className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E9D9B3] hover:text-white">
              ← All Programmes
            </Link>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleWishlist}
                className="rounded-full bg-white/12 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs hover:bg-white/20"
              >
                {isWishlisted ? '♥ Saved' : '♡ Save'}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="rounded-full bg-white/12 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs hover:bg-white/20"
              >
                Share
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em]">
            <span className={`rounded-full px-3 py-1 text-[11px] text-white ${isPilgrimage ? 'bg-[#0B5D3B]' : 'bg-[#0B5694]'}`}>
              {typeLabel}
            </span>
            <span className="text-[#E9D9B3]">{routeSummary || pkg.destination}</span>
            {pkg.duration ? <span className="text-slate-300">· {pkg.duration}</span> : null}
          </div>

          <h1 className="font-display mt-4 max-w-3xl text-3xl font-semibold leading-[1.08] text-white sm:text-4xl lg:text-[3.1rem]">
            {pkg.title}
          </h1>
        </div>
      </section>

      <PublicPageShell background="stone" contentClassName="py-10 sm:py-12">
        {actionFeedback && (
          <div className="mb-6 rounded-2xl bg-white px-5 py-3 text-sm font-medium text-[#0B5D3B] shadow-2xs">
            {actionFeedback}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
          {/* Left Editorial Column */}
          <div className="min-w-0 space-y-8">
            {pkg.images?.[0] && (
              <section className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_28px_rgba(8,27,38,0.06)]">
                <PackageMediaImage
                  src={primaryImage}
                  fallbackSrc={isPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg'}
                  alt={pkg.title}
                  className="h-72 sm:h-[420px]"
                />
              </section>
            )}
            <section className="rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0B5694]">Programme Overview</p>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-[#52626D]">
                {pkg.description}
              </p>
            </section>

            {journeyStops.length > 0 && (
              <section className="rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-8">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9A7422]">Route Breakdown</p>
                <h2 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">Journey Stops</h2>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {journeyStops.map((stop, index) => (
                    <div key={`${stop.city}-${index}`} className="rounded-2xl bg-[#F7F8F6] p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-[#081B26]">{stop.city}</h3>
                        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B5D3B]">
                          Stop {index + 1}
                        </span>
                      </div>
                      {stop.stayLabel && <p className="mt-2 text-xs font-semibold text-[#0B5694]">{stop.stayLabel}</p>}
                      {stop.accommodation && <p className="mt-2 text-sm text-[#52626D]">Hotel: {stop.accommodation}</p>}
                      {stop.notes && <p className="mt-2 text-sm leading-6 text-[#52626D]">{stop.notes}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {pkg.itinerary && (
              <section className="rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9A7422]">Schedule</p>
                    <h2 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">Programme Itinerary</h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadItinerary}
                    className="no-print rounded-full bg-[#F7F8F6] px-4 py-2 text-xs font-semibold text-[#081B26] hover:bg-[#E9EEEC]"
                  >
                    Download PDF ↓
                  </button>
                </div>

                {itineraryData ? (
                  <div className="mt-6 space-y-4">
                    {itineraryData.map((day, index) => (
                      <div key={`${day.day || index}-${day.title || 'day'}`} className="rounded-2xl bg-[#F7F8F6] p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-semibold text-[#081B26]">
                            Day {day.day || index + 1}: {day.title}
                          </h3>
                          {day.location && <span className="text-xs font-medium text-[#0B5D3B]">{day.location}</span>}
                        </div>
                        {day.image && (
                          <img src={resolveBackendUrl(day.image)} alt={day.title} className="mt-3 h-44 w-full rounded-xl object-cover" />
                        )}
                        <p className="mt-2.5 text-sm leading-6 text-[#52626D]">{day.description}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-5 whitespace-pre-line text-sm leading-7 text-[#52626D]">{pkg.itinerary}</p>
                )}
              </section>
            )}

            <section className="rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)] sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-[#081B26]">Traveler Reviews</h2>
              {reviews.length > 0 ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {reviews.map((review) => (
                    <article key={review.id} className="rounded-2xl bg-[#F7F8F6] p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#081B26]">{review.name || 'Traveler'}</p>
                          <p className="text-xs text-[#7A8791]">{new Date(review.createdAt).toLocaleDateString()}</p>
                        </div>
                        <span className="text-xs text-[#C49A3D]">{'★'.repeat(review.rating)}</span>
                      </div>
                      <p className="mt-3 text-sm italic leading-6 text-[#52626D]">
                        "{String(review.comment || '').replace(`Review for ${pkg.title}: `, '').replace(`Review for ${pkg.title}`, '')}"
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[#52626D]">No published reviews for this programme yet.</p>
              )}
            </section>
          </div>

          {/* Sticky Right Summary Card */}
          <aside className="no-print space-y-5 lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl bg-white p-6 shadow-[0_10px_32px_rgba(8,27,38,0.08)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7A8791]">Starting from</p>
                  <p className="tabular-nums mt-1 text-3xl font-bold text-[#0B5D3B]">{formattedPrice}</p>
                  <p className="text-xs text-[#52626D]">per person</p>
                </div>
                {typeof pkg.price === 'number' && (
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="rounded-xl border border-[#DCE2DE] bg-[#F7F8F6] px-2.5 py-1.5 text-xs font-semibold text-[#081B26]"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="SAR">SAR</option>
                    <option value="AED">AED</option>
                  </select>
                )}
              </div>

              <div className="mt-5 space-y-2.5 border-t border-[#F0F2F0] pt-4 text-sm text-[#52626D]">
                {routeSummary && (
                  <div className="flex justify-between gap-2">
                    <span>Route</span>
                    <span className="font-semibold text-[#081B26]">{routeSummary}</span>
                  </div>
                )}
                {pkg.duration && (
                  <div className="flex justify-between gap-2">
                    <span>Duration</span>
                    <span className="font-semibold text-[#081B26]">{pkg.duration}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span>Category</span>
                  <span className="font-semibold text-[#081B26]">{typeLabel}</span>
                </div>
              </div>

              {highlights.length > 0 && (
                <ul className="mt-4 space-y-1.5 border-t border-[#F0F2F0] pt-4 text-xs text-[#52626D]">
                  {highlights.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="font-bold text-[#0B5D3B]">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={() => navigate(`/book/${pkg._id || pkg.id}`)}
                className="mt-6 w-full rounded-full bg-[#0B5D3B] px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#094c30]"
              >
                Plan This Journey ↗
              </button>

              <a
                href={buildWhatsAppUrl(`Assalamu alaikum NuurPath team, I would like to ask about ${pkg.title}.`)}
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 block w-full rounded-full bg-[#F7F8F6] px-5 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#081B26] transition-colors hover:bg-[#E9EEEC]"
              >
                Ask on WhatsApp ↗
              </a>

              <p className="mt-4 text-xs leading-5 text-[#7A8791]">
                This is an inquiry. No place is reserved and no payment is taken on this website. Speak with us directly on {primaryPhone}.
              </p>
              <p className="mt-2 text-xs text-[#52626D]">{supportLine}</p>
            </div>
          </aside>
        </div>

        {relatedPackages.length > 0 && (
          <section className="no-print mt-12 border-t border-[#E4E8E5] pt-10">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-[#081B26]">Other Programmes</h2>
              <Link to="/packages" className="text-sm font-semibold text-[#0B5694] hover:underline">
                View all →
              </Link>
            </div>
            <div
              className={`mt-6 grid gap-6 ${
                relatedPackages.length === 1
                  ? 'max-w-lg grid-cols-1'
                  : relatedPackages.length === 2
                    ? 'grid-cols-1 md:grid-cols-2'
                    : 'grid-cols-1 md:grid-cols-3'
              }`}
            >
              {relatedPackages.map((related) => {
                const relIsPilgrimage = isPilgrimagePackage(related);
                const relImage = related?.images?.[0]
                  ? resolveBackendUrl(related.images[0])
                  : (relIsPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg');

                return (
                  <Link
                    key={related.id}
                    to={`/packages/${related.id}`}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_4px_20px_rgba(8,27,38,0.04)] transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <PackageMediaImage
                      src={relImage}
                      fallbackSrc={relIsPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg'}
                      alt={related.title}
                      className="h-44 sm:h-48"
                    />
                    <div className="p-5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7422]">
                        {getPackageTypeLabel(related.type)}
                      </p>
                      <h3 className="font-display mt-1.5 text-xl font-semibold text-[#081B26] group-hover:text-[#0B5694]">
                        {related.title}
                      </h3>
                      <p className="mt-2 text-xs leading-5 text-[#52626D]">
                        {getPackageShortDescription(related.description, 90)}
                      </p>
                      <p className="tabular-nums mt-4 text-base font-bold text-[#0B5D3B]">
                        {formatPackagePrice(related.price)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </PublicPageShell>
    </div>
  );
};

export default PackageDetails;
