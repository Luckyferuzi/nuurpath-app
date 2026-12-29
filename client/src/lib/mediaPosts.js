import { resolveBackendUrl } from './api';

const FALLBACK_STORY_IMAGE = '/hero-travel.jpg';

export function extractYouTubeVideoId(url) {
  const raw = String(url || '').trim();
  if (!raw) {
    return null;
  }

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtu.be') {
      const candidate = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(segments[0])) {
        return /^[A-Za-z0-9_-]{11}$/.test(segments[1]) ? segments[1] : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function getYouTubeThumbnailUrl(url) {
  const videoId = extractYouTubeVideoId(url);
  return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
}

export function getYouTubeEmbedUrl(url) {
  const videoId = extractYouTubeVideoId(url);
  return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0` : null;
}

export function hasUploadedImages(post) {
  return Array.isArray(post?.images) && post.images.length > 0;
}

export function getMediaPostImageUrls(post) {
  const images = Array.isArray(post?.images) ? post.images : [];

  if (images.length > 0) {
    return images.map((image) => resolveBackendUrl(image));
  }

  const ytThumb = getYouTubeThumbnailUrl(post?.videoUrl);
  if (ytThumb) {
    return [ytThumb];
  }

  return [FALLBACK_STORY_IMAGE];
}

export function getMediaPostHeroImage(post) {
  return getMediaPostImageUrls(post)[0];
}

export function formatMediaPostDate(value, options = {}) {
  if (!value) {
    return 'Recent story';
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return 'Recent story';
  }

  return parsedDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
}

export function formatMediaPostRelativeTime(value) {
  if (!value) {
    return 'Just now';
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return 'Just now';
  }

  const diffMs = parsedDate.getTime() - Date.now();
  const diffMinutes = Math.round(diffMs / 60000);
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  if (Math.abs(diffMinutes) < 60) {
    return formatter.format(diffMinutes, 'minute');
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return formatter.format(diffHours, 'hour');
  }

  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) {
    return formatter.format(diffDays, 'day');
  }

  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) {
    return formatter.format(diffMonths, 'month');
  }

  const diffYears = Math.round(diffMonths / 12);
  return formatter.format(diffYears, 'year');
}

export function getMediaPostExcerpt(text, maxLength = 160) {
  const normalizedText = String(text || '').trim();

  if (!normalizedText) {
    return '';
  }

  if (normalizedText.length <= maxLength) {
    return normalizedText;
  }

  return `${normalizedText.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function formatMediaPostInteractionLabel(type) {
  const normalizedType = String(type || '').trim().toUpperCase();

  if (normalizedType === 'LIKE') {
    return 'Liked this story';
  }

  if (normalizedType === 'VIDEO_VIEW') {
    return 'Opened the video';
  }

  return 'Interacted with this story';
}
