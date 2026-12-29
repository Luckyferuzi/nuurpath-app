import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from '../lib/api';
import {
  extractYouTubeVideoId,
  getMediaPostImageUrls,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  hasUploadedImages,
} from '../lib/mediaPosts.js';
import {
  getOrCreateMediaPostVisitorKey,
  hasTrackedMediaPostInteraction,
  markMediaPostInteractionTracked,
} from '../lib/mediaPostEngagement.js';
import MediaPostImageCarousel from './MediaPostImageCarousel.jsx';

const StoryMediaPlayer = ({
  post,
  className = 'h-56',
  imageClassName = 'h-full w-full object-cover',
  linkTo = null,
  onVideoPlay = null,
}) => {
  const [playingVideo, setPlayingVideo] = useState(false);

  const hasPhotos = hasUploadedImages(post);
  const youtubeId = extractYouTubeVideoId(post?.videoUrl);
  const embedUrl = youtubeId ? getYouTubeEmbedUrl(post.videoUrl) : null;
  const videoThumbUrl = youtubeId ? getYouTubeThumbnailUrl(post.videoUrl) : null;
  const imageUrls = getMediaPostImageUrls(post);
  const hasExternalVideoOnly = Boolean(post?.videoUrl) && !youtubeId && !hasPhotos;

  const trackAndPlayVideo = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    setPlayingVideo(true);

    if (typeof onVideoPlay === 'function') {
      onVideoPlay();
      return;
    }

    if (post?.id && !hasTrackedMediaPostInteraction(post.id, 'VIDEO_VIEW')) {
      markMediaPostInteractionTracked(post.id, 'VIDEO_VIEW');
      axios.post(`/media-posts/${post.id}/interactions`, {
        type: 'VIDEO_VIEW',
        visitorKey: getOrCreateMediaPostVisitorKey(),
      }).catch(() => {});
    }
  };

  if (playingVideo && embedUrl) {
    return (
      <div className={`relative overflow-hidden bg-[#081B26] ${className}`}>
        <iframe
          src={embedUrl}
          title={post?.title || 'NuurPath travel video'}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
        {hasPhotos && (
          <button
            type="button"
            onClick={() => setPlayingVideo(false)}
            className="absolute left-3 top-3 rounded-full bg-[#081B26]/85 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-[#081B26]"
          >
            ← Photos
          </button>
        )}
      </div>
    );
  }

  if (youtubeId && !hasPhotos) {
    return (
      <div className={`group relative overflow-hidden bg-[#081B26] ${className}`}>
        <img
          src={videoThumbUrl}
          alt={post?.title || 'Travel video'}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#081B26]/75 via-[#081B26]/25 to-[#081B26]/30" />

        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#081B26]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E9D9B3] backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-[#C49A3D]" aria-hidden="true" />
          Video
        </span>

        <button
          type="button"
          onClick={trackAndPlayVideo}
          aria-label={`Play video for ${post?.title || 'travel story'}`}
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-[#081B26] shadow-lg transition group-hover:scale-105 group-hover:bg-[#0B5D3B] group-hover:text-white">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="ml-0.5 h-6 w-6 fill-current">
              <path d="M8 5.14v14l11-7-11-7z" />
            </svg>
          </span>
        </button>
      </div>
    );
  }

  if (hasExternalVideoOnly) {
    return (
      <div className={`relative overflow-hidden bg-[#081B26] ${className}`}>
        <img
          src={imageUrls[0]}
          alt={post?.title || 'Travel video'}
          className="h-full w-full object-cover opacity-80"
          loading="lazy"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#081B26]/55 p-4 text-center">
          <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E9D9B3]">
            External Video
          </span>
          <a
            href={post.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#081B26] shadow-sm transition hover:bg-[#E9D9B3]"
          >
            Watch Video ↗
          </a>
        </div>
      </div>
    );
  }

  const carousel = (
    <MediaPostImageCarousel
      images={imageUrls}
      title={post?.title || 'NuurPath story'}
      className={className}
      imageClassName={imageClassName}
    />
  );

  return (
    <div className={`relative overflow-hidden bg-[#081B26] ${className}`}>
      {linkTo ? (
        <Link to={linkTo} className="block h-full w-full">
          {carousel}
        </Link>
      ) : (
        carousel
      )}

      {hasPhotos && (
        <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#081B26]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
          {youtubeId
            ? `${post.images.length} Photo${post.images.length === 1 ? '' : 's'} & Video`
            : `${post.images.length} Photo${post.images.length === 1 ? '' : 's'}`}
        </span>
      )}

      {youtubeId && (
        <button
          type="button"
          onClick={trackAndPlayVideo}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#081B26]/90 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md backdrop-blur-sm transition hover:bg-[#0B5D3B]"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current text-[#E9D9B3]">
            <path d="M8 5.14v14l11-7-11-7z" />
          </svg>
          Watch Video
        </button>
      )}
    </div>
  );
};

export default StoryMediaPlayer;
