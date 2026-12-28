import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { PublicPageHeader, PublicPageShell } from './PublicPageShell.jsx';
import MediaPostImageCarousel from './MediaPostImageCarousel.jsx';
import { formatMediaPostDate, getMediaPostExcerpt, getMediaPostImageUrls } from '../lib/mediaPosts.js';

const FILTER_OPTIONS = [
  { value: 'all', label: 'All Stories' },
  { value: 'video', label: 'With Video' },
  { value: 'photo', label: 'Photo Updates' },
];

const TravelStoriesPage = () => {
  const { mediaPosts, mediaPostsLoading, mediaPostsError } = usePublicContent();
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredStories = useMemo(() => {
    const normalizedTerm = searchTerm.trim().toLowerCase();

    return mediaPosts.filter((post) => {
      if (activeFilter === 'video' && !post.videoUrl) return false;
      if (activeFilter === 'photo' && post.videoUrl) return false;
      if (!normalizedTerm) return true;

      return [post.title, post.caption, post.destination, post.relatedPackage?.title]
        .some((value) => String(value || '').toLowerCase().includes(normalizedTerm));
    });
  }, [activeFilter, mediaPosts, searchTerm]);

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      <PublicPageHeader
        eyebrow="Travel Stories"
        title="Dispatches from the field"
        description="Read updates, photos, and traveler moments shared from recent Umrah departures and international journeys."
        coverImage="/hero-travel.jpg"
      />

      <PublicPageShell background="stone" contentClassName="py-10 sm:py-12">
        <div className="space-y-8">
          <div className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-[0_4px_20px_rgba(8,27,38,0.04)] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {FILTER_OPTIONS.map((filterOption) => {
                const isActive = filterOption.value === activeFilter;
                return (
                  <button
                    key={filterOption.value}
                    type="button"
                    onClick={() => setActiveFilter(filterOption.value)}
                    className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                      isActive
                        ? 'bg-[#081B26] text-white'
                        : 'bg-[#F7F8F6] text-[#52626D] hover:text-[#081B26]'
                    }`}
                  >
                    {filterOption.label}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search stories by destination or title..."
              className="w-full rounded-xl border border-[#DCE2DE] bg-[#F7F8F6] px-4 py-2 text-sm text-[#0D1B24] focus:border-[#0B5694] focus:bg-white focus:outline-none sm:max-w-xs"
            />
          </div>

          {mediaPostsLoading && mediaPosts.length === 0 ? (
            <div className="grid gap-7 lg:grid-cols-2">
              {[1, 2].map((item) => (
                <div key={item} className="animate-pulse rounded-2xl bg-white p-6 shadow-xs">
                  <div className="h-60 rounded-xl bg-[#E4E8E5]" />
                </div>
              ))}
            </div>
          ) : null}

          {!mediaPostsLoading && mediaPostsError && mediaPosts.length === 0 ? (
            <div className="rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">
              {mediaPostsError}
            </div>
          ) : null}

          {!mediaPostsLoading && filteredStories.length === 0 ? (
            <div className="rounded-2xl bg-white px-6 py-12 text-center text-sm text-[#52626D] shadow-xs">
              No stories match this filter right now.
            </div>
          ) : null}

          <div className="grid gap-7 lg:grid-cols-2">
            {filteredStories.map((post) => (
              <article key={post.id} className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_28px_rgba(8,27,38,0.06)] transition-shadow hover:shadow-lg">
                <Link to={`/stories/${post.id}`} className="block">
                  <MediaPostImageCarousel
                    images={getMediaPostImageUrls(post)}
                    title={post.title}
                    className="h-64 bg-[#081B26]"
                    imageClassName="h-full w-full object-cover"
                  />
                </Link>

                <div className="space-y-4 p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#9A7422]">
                    <span>{formatMediaPostDate(post.eventDate || post.createdAt)}</span>
                    {post.destination && <span>· {post.destination}</span>}
                  </div>

                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#081B26]">
                      <Link to={`/stories/${post.id}`} className="hover:text-[#0B5694]">
                        {post.title}
                      </Link>
                    </h2>
                    <p className="mt-2.5 text-sm leading-6 text-[#52626D]">
                      {getMediaPostExcerpt(post.caption, 170)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#F0F2F0] pt-4 text-xs text-[#7A8791]">
                    <span>{post.engagement?.likes || 0} likes · {post.engagement?.comments || 0} comments</span>
                    <Link to={`/stories/${post.id}`} className="font-semibold text-[#0B5694] hover:underline">
                      Open Story ↗
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </PublicPageShell>
    </div>
  );
};

export default TravelStoriesPage;
