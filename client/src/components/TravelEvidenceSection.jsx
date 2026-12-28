import React from 'react';
import { Link } from 'react-router-dom';
import { usePublicContent } from '../contexts/PublicContentContext.jsx';
import { formatMediaPostDate, getMediaPostExcerpt, getMediaPostImageUrls } from '../lib/mediaPosts.js';
import MediaPostImageCarousel from './MediaPostImageCarousel.jsx';
import { PublicPageShell, PublicSectionHeading } from './PublicPageShell.jsx';

const TravelEvidenceSection = () => {
  const { mediaPosts, mediaPostsLoading, mediaPostsError } = usePublicContent();

  if (mediaPostsLoading && mediaPosts.length === 0) {
    return (
      <PublicPageShell background="stone" contentClassName="py-14 sm:py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="animate-pulse overflow-hidden rounded-lg border border-[#E4E8E5] bg-white">
              <div className="h-52 bg-[#E4E8E5]" />
              <div className="space-y-3 p-5">
                <div className="h-3 w-24 rounded bg-[#E4E8E5]" />
                <div className="h-6 w-3/4 rounded bg-[#E4E8E5]" />
              </div>
            </div>
          ))}
        </div>
      </PublicPageShell>
    );
  }

  if ((mediaPostsError && mediaPosts.length === 0) || mediaPosts.length === 0) {
    return null;
  }

  const highlightedStories = mediaPosts.slice(0, 3);

  return (
    <PublicPageShell background="stone" contentClassName="py-14 sm:py-16 lg:py-20">
      <PublicSectionHeading
        eyebrow="Field Updates & Stories"
        title="Moments from recent journeys"
        description="Real dispatches, group updates, and destination notes from NuurPath departures."
        actions={(
          <Link
            to="/stories"
            className="rounded-full bg-[#081B26] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#0B5694]"
          >
            All Stories ↗
          </Link>
        )}
      />

      <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {highlightedStories.map((post) => (
          <article
            key={post.id}
            className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_6px_28px_rgba(8,27,38,0.06)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(8,27,38,0.10)]"
          >
            <Link to={`/stories/${post.id}`} className="block">
              <MediaPostImageCarousel
                images={getMediaPostImageUrls(post)}
                title={post.title}
                className="h-56 bg-[#081B26]"
                imageClassName="h-full w-full object-cover"
              />
            </Link>

            <div className="flex flex-1 flex-col p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#9A7422]">
                <span>{formatMediaPostDate(post.eventDate || post.createdAt)}</span>
                {post.destination && <span>· {post.destination}</span>}
              </div>

              <h3 className="font-display mt-2 text-2xl font-semibold text-[#0D1B24]">
                <Link to={`/stories/${post.id}`} className="hover:text-[#0B5D3B]">
                  {post.title}
                </Link>
              </h3>

              <p className="mt-2.5 flex-1 text-sm leading-6 text-[#52626D]">
                {getMediaPostExcerpt(post.caption, 130)}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-[#E4E8E5] pt-4 text-xs text-[#7A8791]">
                <span>{post.engagement?.likes || 0} likes · {post.engagement?.comments || 0} comments</span>
                <Link to={`/stories/${post.id}`} className="font-semibold text-[#0B5694] hover:underline">
                  Read →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
};

export default TravelEvidenceSection;
