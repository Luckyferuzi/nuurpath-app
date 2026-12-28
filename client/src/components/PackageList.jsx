import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PublicPageHeader, PublicPageShell } from './PublicPageShell.jsx';
import PackageMediaImage from './PackageMediaImage.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import axios, { resolveBackendUrl } from '../lib/api';
import {
  formatPackagePrice,
  getPackageHighlights,
  getPackageId,
  getPackageRouteSummary,
  getPackageShortDescription,
  getPackageTypeLabel,
} from '../lib/packagePresentation.js';

const CATEGORY_TABS = [
  { value: 'all', label: 'All Programmes' },
  { value: 'pilgrimage', label: 'Hajj & Umrah' },
  { value: 'travel', label: 'Halal Travel & Tours' },
];

function isPilgrimagePackage(pkg) {
  const combined = `${pkg?.type || ''} ${pkg?.title || ''} ${pkg?.destination || ''}`.toLowerCase();
  return combined.includes('umrah') || combined.includes('hajj') || combined.includes('makkah') || combined.includes('madinah');
}

const PackageCard = ({ pkg, wishlist, toggleWishlist }) => {
  const packageId = getPackageId(pkg);
  const isSaved = wishlist.has(packageId);
  const isPilgrimage = isPilgrimagePackage(pkg);
  const highlights = getPackageHighlights(pkg);
  const routeSummary = getPackageRouteSummary(pkg);
  const summary = getPackageShortDescription(pkg.description, 108);
  const typeLabel = getPackageTypeLabel(pkg.type);
  const priceLabel = formatPackagePrice(pkg?.price);

  const imageUrl = pkg.images && pkg.images.length > 0
    ? resolveBackendUrl(pkg.images[0])
    : (isPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg');

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_6px_28px_rgba(8,27,38,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(8,27,38,0.10)]">
      <Link to={`/packages/${packageId}`} className="block overflow-hidden">
        <PackageMediaImage
          src={imageUrl}
          fallbackSrc={isPilgrimage ? '/hero-makkah.jpg' : '/hero-travel.jpg'}
          alt={pkg.title}
          className="h-64 sm:h-72"
        />
      </Link>

      <div className="flex grow flex-col p-6">
        <div className="flex items-start justify-between gap-2 text-xs font-medium text-[#9A7422]">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white ${
                isPilgrimage ? 'bg-[#0B5D3B]' : 'bg-[#0B5694]'
              }`}
            >
              {typeLabel}
            </span>
            {pkg.isFeatured ? (
              <span className="shrink-0 rounded-full bg-[#C49A3D] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#081B26]">
                Featured
              </span>
            ) : null}
            <span className="truncate">{routeSummary || pkg.destination || 'Guided Route'}</span>
            {pkg.duration ? <span className="shrink-0 text-[#7A8791]">· {pkg.duration}</span> : null}
          </div>

          <button
            onClick={(event) => {
              event.preventDefault();
              toggleWishlist(packageId);
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E4E8E5] bg-[#F7F8F6] text-base transition-colors hover:bg-white"
            title={isSaved ? 'Remove from saved packages' : 'Save package'}
            type="button"
          >
            <span className={isSaved ? 'text-red-500' : 'text-[#52626D]'}>
              {isSaved ? '\u2665' : '\u2661'}
            </span>
          </button>
        </div>

        <h3 className="font-display mt-2 text-2xl font-semibold text-[#081B26]">
          <Link to={`/packages/${packageId}`} className="transition-colors hover:text-[#0B5694]">
            {pkg.title}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#52626D]">
          {summary}
        </p>

        <div className="mt-5 flex items-baseline justify-between border-t border-[#F0F2F0] pt-4">
          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A8791]">Starting from</span>
            <span className="tabular-nums text-2xl font-bold text-[#0B5D3B]">{priceLabel}</span>
            <span className="ml-1 text-xs text-[#52626D]">/ person</span>
          </div>
          <Link
            to={`/packages/${packageId}`}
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
};

const PackageList = () => {
  const { isAuthenticated } = useAuth();
  const { packages, packagesLoading, packagesError } = usePublicContent();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const [categoryFilter, setCategoryFilter] = useState(
    CATEGORY_TABS.some((tab) => tab.value === initialCategory) ? initialCategory : 'all'
  );
  const [wishlist, setWishlist] = useState(new Set());
  const [error, setError] = useState(null);
  const [destinationFilter, setDestinationFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    const paramCat = searchParams.get('category') || 'all';
    if (CATEGORY_TABS.some((tab) => tab.value === paramCat)) {
      setCategoryFilter(paramCat);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isAuthenticated) {
      setWishlist(new Set());
      return undefined;
    }

    let isActive = true;
    const fetchWishlist = async () => {
      try {
        const wishlistRes = await axios.get('/wishlist');
        if (isActive && Array.isArray(wishlistRes.data)) {
          setWishlist(new Set(wishlistRes.data.map((item) => item.packageId)));
        }
      } catch (wishlistErr) {
        console.error('Failed to fetch wishlist:', wishlistErr);
      }
    };

    fetchWishlist();
    return () => { isActive = false; };
  }, [isAuthenticated]);

  const handleCategoryChange = (nextCategory) => {
    setCategoryFilter(nextCategory);
    if (nextCategory === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', nextCategory);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredPackages = useMemo(() => {
    const normalizedSearch = destinationFilter.trim().toLowerCase();
    const parsedMaxPrice = maxPrice === '' ? null : Number(maxPrice);

    return packages.filter((pkg) => {
      const pilgrimage = isPilgrimagePackage(pkg);
      if (categoryFilter === 'pilgrimage' && !pilgrimage) return false;
      if (categoryFilter === 'travel' && pilgrimage) return false;

      const matchesSearch = !normalizedSearch
        || String(pkg?.title || '').toLowerCase().includes(normalizedSearch)
        || String(pkg?.destination || '').toLowerCase().includes(normalizedSearch)
        || String(pkg?.type || '').toLowerCase().includes(normalizedSearch);

      const numericPrice = typeof pkg?.price === 'number' ? pkg.price : Number(pkg?.price);
      const matchesMaxPrice = parsedMaxPrice === null || (Number.isFinite(numericPrice) && numericPrice <= parsedMaxPrice);

      return matchesSearch && matchesMaxPrice;
    });
  }, [packages, categoryFilter, destinationFilter, maxPrice]);

  const totalPackages = filteredPackages.length;
  const totalPages = Math.max(1, Math.ceil(totalPackages / itemsPerPage));
  const visiblePackages = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredPackages.slice(startIndex, startIndex + itemsPerPage);
  }, [currentPage, filteredPackages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [categoryFilter, destinationFilter, maxPrice]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const hasActiveFilters = Boolean(destinationFilter || maxPrice || categoryFilter !== 'all');

  const toggleWishlist = async (pkgId) => {
    if (!isAuthenticated) {
      setError('Sign in to save packages to your account.');
      return;
    }

    try {
      await axios.post(`/wishlist/${pkgId}`);
      setWishlist((prev) => {
        const next = new Set(prev);
        if (next.has(pkgId)) next.delete(pkgId);
        else next.add(pkgId);
        return next;
      });
      setError(null);
    } catch (wishlistErr) {
      setError('Unable to update your saved packages right now.');
    }
  };

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      <PublicPageHeader
        eyebrow="Programmes & Packages"
        title="Hajj, Umrah & Halal Travel Programmes"
        description="Browse sacred pilgrimage departures alongside curated halal holidays across Tanzania, East Africa, the Middle East, Asia, and Europe."
        coverImage={categoryFilter === 'travel' ? '/hero-travel.jpg' : '/hero-makkah.jpg'}
        actions={(
          <Link
            to="/book-consultation"
            className="rounded-full bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#081B26] transition hover:bg-[#E9D9B3]"
          >
            Request Custom Itinerary ↗
          </Link>
        )}
      />

      <PublicPageShell background="stone" contentClassName="py-10 sm:py-12">
        {error && (
          <div className="mb-6 rounded-2xl bg-amber-50 px-5 py-3 text-sm text-amber-800 shadow-2xs">
            {error}
          </div>
        )}

        {packagesError && packages.length > 0 && (
          <div className="mb-6 rounded-2xl bg-amber-50 px-5 py-3 text-sm text-amber-800 shadow-2xs">
            Showing cached packages while refreshing live availability.
          </div>
        )}

        <div className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-[0_4px_20px_rgba(8,27,38,0.04)] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {CATEGORY_TABS.map((tab) => {
              const isActive = categoryFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleCategoryChange(tab.value)}
                  className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                    isActive
                      ? 'bg-[#081B26] text-white'
                      : 'bg-[#F7F8F6] text-[#52626D] hover:text-[#081B26]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_140px_auto]">
            <input
              type="text"
              placeholder="Search destination or title..."
              value={destinationFilter}
              onChange={(e) => setDestinationFilter(e.target.value)}
              className="rounded-xl border border-[#DCE2DE] bg-[#F7F8F6] px-4 py-2 text-sm text-[#0D1B24] focus:border-[#0B5694] focus:bg-white focus:outline-none"
            />
            <input
              type="number"
              placeholder="Max USD"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="rounded-xl border border-[#DCE2DE] bg-[#F7F8F6] px-4 py-2 text-sm text-[#0D1B24] focus:border-[#0B5694] focus:bg-white focus:outline-none"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  handleCategoryChange('all');
                  setDestinationFilter('');
                  setMaxPrice('');
                }}
                className="rounded-full bg-[#F7F8F6] px-4 py-2 text-xs font-semibold text-[#52626D] hover:text-[#081B26]"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {packagesLoading && packages.length === 0 ? (
          <div className="mt-8 grid gap-7 md:grid-cols-3">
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
        ) : (
          <div
            className={`mt-8 grid gap-7 ${
              visiblePackages.length === 1
                ? 'max-w-xl grid-cols-1'
                : visiblePackages.length === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {visiblePackages.length > 0 ? (
              visiblePackages.map((pkg) => (
                <PackageCard
                  key={getPackageId(pkg)}
                  pkg={pkg}
                  wishlist={wishlist}
                  toggleWishlist={toggleWishlist}
                />
              ))
            ) : (
              <div className="col-span-full rounded-2xl bg-white p-12 text-center text-sm text-[#52626D] shadow-xs">
                {hasActiveFilters
                  ? 'No packages match your current search or category.'
                  : 'Programmes are being updated. Contact our team directly for upcoming departure dates.'}
              </div>
            )}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#081B26] shadow-xs hover:bg-[#F1F4F2] disabled:opacity-40"
              type="button"
            >
              Previous
            </button>
            <span className="text-xs font-semibold text-[#52626D]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0B5694] disabled:opacity-40"
              type="button"
            >
              Next
            </button>
          </div>
        )}
      </PublicPageShell>
    </div>
  );
};

export default PackageList;
