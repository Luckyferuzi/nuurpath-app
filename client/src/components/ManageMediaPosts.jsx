import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios, { resolveBackendUrl } from '../lib/api';
import { useAuth } from '../contexts/AuthContext.jsx';
import {
  extractYouTubeVideoId,
  formatMediaPostInteractionLabel,
  formatMediaPostRelativeTime,
  getYouTubeThumbnailUrl,
  hasUploadedImages,
} from '../lib/mediaPosts.js';
import StoryMediaPlayer from './StoryMediaPlayer.jsx';
import {
  StaffCardSection,
  StaffEmptyState,
  StaffFilterPills,
  StaffInfoPill,
  StaffPageShell,
} from './staff/WorkspacePrimitives.jsx';

const MEDIA_POST_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
  { value: 'photo', label: 'Photos' },
  { value: 'video', label: 'Videos' },
];

const defaultFormData = {
  title: '',
  caption: '',
  destination: '',
  eventDate: '',
  relatedPackageId: '',
  videoUrl: '',
  isPublished: true,
};

function matchesMediaPostFilter(post, filterValue) {
  if (filterValue === 'published') return Boolean(post?.isPublished);
  if (filterValue === 'draft') return !post?.isPublished;
  if (filterValue === 'photo') return hasUploadedImages(post);
  if (filterValue === 'video') return Boolean(String(post?.videoUrl || '').trim());
  return true;
}

function getMediaPostFilterOptions(posts) {
  return MEDIA_POST_FILTERS.map((option) => ({
    ...option,
    count: posts.filter((post) => matchesMediaPostFilter(post, option.value)).length,
  }));
}

function formatMediaPostDate(value) {
  if (!value) return 'Recent journey';
  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) return 'Recent journey';
  return parsedDate.toLocaleDateString();
}

function buildFormDataPayload(formData, existingImages, newImages) {
  const payload = new FormData();
  payload.append('title', formData.title);
  payload.append('caption', formData.caption);
  payload.append('destination', formData.destination);
  payload.append('eventDate', formData.eventDate);
  payload.append('relatedPackageId', formData.relatedPackageId);
  payload.append('videoUrl', formData.videoUrl);
  payload.append('isPublished', String(formData.isPublished));
  payload.append('existingImages', JSON.stringify(existingImages));

  newImages.forEach((image) => {
    payload.append('images', image.file);
  });

  return payload;
}

const ManageMediaPosts = () => {
  const { user } = useAuth();
  const isAdmin = String(user?.role || '').toLowerCase() === 'admin';

  const [mediaPosts, setMediaPosts] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingMediaPostId, setEditingMediaPostId] = useState(null);
  const [formData, setFormData] = useState(defaultFormData);
  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [actionPostId, setActionPostId] = useState(null);

  const youtubePreviewId = useMemo(
    () => extractYouTubeVideoId(formData.videoUrl),
    [formData.videoUrl],
  );
  const youtubePreviewThumb = useMemo(
    () => getYouTubeThumbnailUrl(formData.videoUrl),
    [formData.videoUrl],
  );

  const revokeNewImagePreviews = useCallback((imagesToClear = []) => {
    imagesToClear.forEach((image) => {
      if (image?.previewUrl) {
        window.URL.revokeObjectURL(image.previewUrl);
      }
    });
  }, []);

  const fetchMediaPosts = useCallback(async () => {
    const response = await axios.get('/media-posts/manage');
    return Array.isArray(response.data) ? response.data : [];
  }, []);

  const fetchDependencies = useCallback(async () => {
    setLoading(true);
    try {
      const [mediaPostsResponse, packagesResponse] = await Promise.all([
        fetchMediaPosts(),
        axios.get('/packages'),
      ]);
      setMediaPosts(mediaPostsResponse);
      setPackages(Array.isArray(packagesResponse.data) ? packagesResponse.data : []);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to load travel stories.');
    } finally {
      setLoading(false);
    }
  }, [fetchMediaPosts]);

  useEffect(() => {
    fetchDependencies();
  }, [fetchDependencies]);

  useEffect(() => () => {
    revokeNewImagePreviews(newImages);
  }, [newImages, revokeNewImagePreviews]);

  const filteredMediaPosts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return mediaPosts.filter((post) => {
      if (!matchesMediaPostFilter(post, mediaFilter)) return false;
      if (!term) return true;
      return [
        post.title,
        post.caption,
        post.destination,
        post.relatedPackage?.title,
      ].some((value) => String(value || '').toLowerCase().includes(term));
    });
  }, [mediaFilter, mediaPosts, searchTerm]);

  const resetForm = useCallback(() => {
    revokeNewImagePreviews(newImages);
    setFormData(defaultFormData);
    setExistingImages([]);
    setNewImages([]);
    setEditingMediaPostId(null);
    setShowForm(false);
    setSubmitting(false);
  }, [newImages, revokeNewImagePreviews]);

  const handleEdit = (post) => {
    revokeNewImagePreviews(newImages);
    setFormData({
      title: post.title || '',
      caption: post.caption || '',
      destination: post.destination || '',
      eventDate: post.eventDate ? new Date(post.eventDate).toISOString().slice(0, 10) : '',
      relatedPackageId: post.relatedPackageId ? String(post.relatedPackageId) : '',
      videoUrl: post.videoUrl || '',
      isPublished: Boolean(post.isPublished),
    });
    setExistingImages(Array.isArray(post.images) ? [...post.images] : []);
    setNewImages([]);
    setEditingMediaPostId(post.id);
    setShowForm(true);
    setMessage(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageSelection = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    if (selectedFiles.length === 0) return;

    const previewImages = selectedFiles.map((file) => ({
      file,
      previewUrl: window.URL.createObjectURL(file),
      key: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
    }));

    setNewImages((currentImages) => [...currentImages, ...previewImages].slice(0, 8));
    event.target.value = '';
  };

  const removeExistingImage = (imageUrl) => {
    setExistingImages((currentImages) => currentImages.filter((image) => image !== imageUrl));
  };

  const removeNewImage = (imageKey) => {
    setNewImages((currentImages) => {
      const imageToRemove = currentImages.find((image) => image.key === imageKey);
      if (imageToRemove?.previewUrl) {
        window.URL.revokeObjectURL(imageToRemove.previewUrl);
      }
      return currentImages.filter((image) => image.key !== imageKey);
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);

    if (existingImages.length === 0 && newImages.length === 0 && !formData.videoUrl.trim()) {
      setError('Add at least one photo or paste a YouTube video link before posting.');
      setSubmitting(false);
      return;
    }

    try {
      const payload = buildFormDataPayload(formData, existingImages, newImages);
      if (editingMediaPostId) {
        await axios.put(`/media-posts/${editingMediaPostId}`, payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setMessage({ type: 'success', text: 'Travel story updated.' });
      } else {
        await axios.post('/media-posts', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setMessage({ type: 'success', text: 'Travel story posted.' });
      }

      const refreshedMediaPosts = await fetchMediaPosts();
      setMediaPosts(refreshedMediaPosts);
      resetForm();
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to save travel story.');
      setSubmitting(false);
    }
  };

  const handleDelete = async (postId) => {
    if (!isAdmin || !window.confirm('Delete this travel story?')) return;

    setActionPostId(postId);
    setError(null);
    setMessage(null);

    try {
      await axios.delete(`/media-posts/${postId}`);
      setMediaPosts((currentPosts) => currentPosts.filter((post) => post.id !== postId));
      setMessage({ type: 'success', text: 'Travel story deleted.' });
      if (editingMediaPostId === postId) resetForm();
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to delete travel story.');
    } finally {
      setActionPostId(null);
    }
  };

  const handleMove = async (postId, direction) => {
    const currentIndex = mediaPosts.findIndex((post) => post.id === postId);
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (currentIndex === -1 || targetIndex < 0 || targetIndex >= mediaPosts.length) return;

    const reorderedPosts = [...mediaPosts];
    const [movedPost] = reorderedPosts.splice(currentIndex, 1);
    reorderedPosts.splice(targetIndex, 0, movedPost);
    setMediaPosts(reorderedPosts);
    setActionPostId(postId);
    setError(null);

    try {
      await axios.put('/media-posts/reorder', {
        orderedIds: reorderedPosts.map((post) => post.id),
      });
      setMessage({ type: 'success', text: 'Story order updated.' });
    } catch (err) {
      setMediaPosts(mediaPosts);
      setError(err.response?.data?.msg || err.message || 'Failed to reorder stories.');
    } finally {
      setActionPostId(null);
    }
  };

  const handlePublishToggle = async (post) => {
    setActionPostId(post.id);
    setError(null);
    setMessage(null);

    try {
      const payload = new FormData();
      payload.append('title', post.title || '');
      payload.append('caption', post.caption || '');
      payload.append('destination', post.destination || '');
      payload.append('eventDate', post.eventDate ? new Date(post.eventDate).toISOString().slice(0, 10) : '');
      payload.append('relatedPackageId', post.relatedPackageId ? String(post.relatedPackageId) : '');
      payload.append('videoUrl', post.videoUrl || '');
      payload.append('isPublished', String(!post.isPublished));
      payload.append('existingImages', JSON.stringify(post.images || []));

      await axios.put(`/media-posts/${post.id}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const refreshedMediaPosts = await fetchMediaPosts();
      setMediaPosts(refreshedMediaPosts);
      setMessage({
        type: 'success',
        text: !post.isPublished ? 'Story is now live on the homepage and Stories page.' : 'Moved back to drafts.',
      });
    } catch (err) {
      setError(err.response?.data?.msg || err.message || 'Failed to update publish status.');
    } finally {
      setActionPostId(null);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-[#4A5A53]">Loading travel stories...</div>;
  }

  return (
    <StaffPageShell
      eyebrow="Catalog & Publishing"
      title="Travel Stories"
      description="Post real journey photos and YouTube videos shown on the homepage and Stories page."
      actions={(
        <button
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setError(null);
              setShowForm(true);
            }
          }}
          className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#0B5D3B]"
        >
          {showForm ? 'Close Composer' : '+ New Story Post'}
        </button>
      )}
    >
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-[#0B5D3B]">
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {showForm && (
        <StaffCardSection
          title={editingMediaPostId ? 'Edit Story Post' : 'New Story Post'}
          description="Attach photos and/or a YouTube link. YouTube videos stream directly from YouTube without slowing down the website."
        >
          <form onSubmit={handleSubmit} className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.35fr)_320px]">
            <div className="min-w-0 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#4A5A53]">
                  Story Headline *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(event) => setFormData({ ...formData, title: event.target.value })}
                  required
                  placeholder="e.g. October Umrah Group Arrival in Madinah"
                  className="w-full rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#4A5A53]">
                  Story Update / Caption *
                </label>
                <textarea
                  rows={4}
                  value={formData.caption}
                  onChange={(event) => setFormData({ ...formData, caption: event.target.value })}
                  required
                  placeholder="Share what took place—hotel check-in, Ziyarah moments, group reflections, or traveler experience."
                  className="w-full rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-4 rounded-2xl border border-[#E4E8E5] bg-[#F7F8F6] p-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#081B26]">
                        Photo Evidence
                      </span>
                      <p className="text-xs text-[#6D7C75]">Up to 8 real journey photos (JPG, PNG, WebP).</p>
                    </div>
                    <label className="cursor-pointer rounded-full border border-[#081B26] bg-white px-4 py-1.5 text-xs font-semibold text-[#081B26] transition hover:bg-[#081B26] hover:text-white">
                      + Add Photos
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={handleImageSelection}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {(existingImages.length > 0 || newImages.length > 0) && (
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {existingImages.map((imageUrl) => (
                        <div key={imageUrl} className="overflow-hidden rounded-xl border border-[#E4E8E5] bg-white">
                          <img src={resolveBackendUrl(imageUrl)} alt="Story attachment" className="h-24 w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeExistingImage(imageUrl)}
                            className="w-full border-t border-[#E4E8E5] py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                      {newImages.map((image) => (
                        <div key={image.key} className="overflow-hidden rounded-xl border border-[#E4E8E5] bg-white">
                          <img src={image.previewUrl} alt="New upload preview" className="h-24 w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeNewImage(image.key)}
                            className="w-full border-t border-[#E4E8E5] py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-[#E4E8E5] pt-4">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#081B26]">
                    Video Evidence (YouTube Link)
                  </label>
                  <input
                    type="url"
                    value={formData.videoUrl}
                    onChange={(event) => setFormData({ ...formData, videoUrl: event.target.value })}
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3.5 py-2.5 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                  />

                  {youtubePreviewId ? (
                    <div className="mt-3 flex flex-col gap-3 rounded-xl border border-emerald-200 bg-white p-3 sm:flex-row sm:items-center">
                      <img
                        src={youtubePreviewThumb}
                        alt="YouTube thumbnail preview"
                        className="h-28 w-full shrink-0 rounded-lg object-cover sm:h-14 sm:w-24"
                      />
                      <div className="min-w-0">
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#0B5D3B]">
                          YouTube Ready · Embedded on YouTube servers
                        </span>
                        <p className="mt-1 text-xs leading-5 text-[#4A5A53]">
                          Plays directly on the homepage and story page only when clicked.
                        </p>
                      </div>
                    </div>
                  ) : formData.videoUrl.trim() ? (
                    <p className="mt-2 text-xs text-[#6D7C75]">
                      External link saved. For inline playback on the homepage, use a standard YouTube (`youtube.com` or `youtu.be`) link.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex min-w-0 flex-col justify-between space-y-4 rounded-2xl border border-[#E4E8E5] bg-[#F7F8F6] p-4">
              <div className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Location</label>
                  <input
                    type="text"
                    value={formData.destination}
                    onChange={(event) => setFormData({ ...formData, destination: event.target.value })}
                    placeholder="Makkah, Madinah, Zanzibar..."
                    className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3.5 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Story Date</label>
                  <input
                    type="date"
                    value={formData.eventDate}
                    onChange={(event) => setFormData({ ...formData, eventDate: event.target.value })}
                    className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3.5 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#081B26]">Related Package (optional)</label>
                  <select
                    value={formData.relatedPackageId}
                    onChange={(event) => setFormData({ ...formData, relatedPackageId: event.target.value })}
                    className="w-full rounded-xl border border-[#E4E8E5] bg-white px-3.5 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:outline-none"
                  >
                    <option value="">None</option>
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>{pkg.title}</option>
                    ))}
                  </select>
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border border-[#E4E8E5] bg-white p-3 text-xs font-semibold text-[#081B26]">
                  <input
                    type="checkbox"
                    checked={formData.isPublished}
                    onChange={(event) => setFormData({ ...formData, isPublished: event.target.checked })}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#0B5D3B]"
                  />
                  <span>Publish immediately on homepage &amp; Stories page</span>
                </label>
              </div>

              <div className="space-y-2 border-t border-[#E4E8E5] pt-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#081B26] py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#0B5D3B] disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : editingMediaPostId ? 'Save Changes' : formData.isPublished ? 'Publish Story' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="w-full rounded-full border border-[#E4E8E5] bg-white py-2 text-xs font-semibold text-[#4A5A53] hover:text-[#081B26]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </StaffCardSection>
      )}

      <StaffCardSection>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <StaffFilterPills
            options={getMediaPostFilterOptions(mediaPosts)}
            value={mediaFilter}
            onChange={setMediaFilter}
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search stories..."
            className="w-full rounded-xl border border-[#E4E8E5] bg-[#F7F8F6] px-3.5 py-2 text-sm text-[#081B26] focus:border-[#081B26] focus:bg-white focus:outline-none md:w-64"
          />
        </div>

        <div className="mt-5">
          {filteredMediaPosts.length === 0 ? (
            <StaffEmptyState
              title="No travel stories yet"
              description="Post your first real photo update or YouTube video story to feature on the website."
              action={(
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="rounded-full bg-[#081B26] px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white"
                >
                  + New Story Post
                </button>
              )}
            />
          ) : (
            <div className="grid gap-5 xl:grid-cols-2">
              {filteredMediaPosts.map((post) => {
                const currentIndex = mediaPosts.findIndex((item) => item.id === post.id);
                const isFirst = currentIndex === 0;
                const isLast = currentIndex === mediaPosts.length - 1;
                const hasPhotos = hasUploadedImages(post);
                const hasVideo = Boolean(post.videoUrl);

                return (
                  <article key={post.id} className="overflow-hidden rounded-2xl border border-[#E4E8E5] bg-white shadow-xs">
                    <StoryMediaPlayer post={post} className="h-52" />

                    <div className="p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#9A7422]">
                          <span>#{currentIndex + 1}</span>
                          <span>·</span>
                          <span>{formatMediaPostDate(post.eventDate || post.createdAt)}</span>
                          {post.destination && <span>· {post.destination}</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StaffInfoPill tone={post.isPublished ? 'accent' : 'warm'}>
                            {post.isPublished ? 'Published' : 'Draft'}
                          </StaffInfoPill>
                          {hasPhotos && <StaffInfoPill tone="neutral">{post.images.length} photo{post.images.length === 1 ? '' : 's'}</StaffInfoPill>}
                          {hasVideo && <StaffInfoPill tone="info">Video</StaffInfoPill>}
                        </div>
                      </div>

                      <h3 className="font-display mt-2.5 text-xl font-semibold text-[#081B26]">{post.title}</h3>
                      {post.relatedPackage?.title && (
                        <p className="mt-1 text-xs font-medium text-[#0B5D3B]">Package: {post.relatedPackage.title}</p>
                      )}
                      <p className="mt-2 text-sm leading-6 text-[#52626D]">{post.caption}</p>

                      <div className="mt-3 flex flex-wrap gap-4 border-t border-[#E4E8E5] pt-3 text-xs text-[#6D7C75]">
                        <span>{post.engagement?.likes || 0} likes</span>
                        <span>{post.engagement?.comments || 0} comments</span>
                        <span>{post.engagement?.videoViews || 0} video plays</span>
                      </div>

                      {(post.recentComments?.length > 0 || post.recentInteractions?.length > 0) && (
                        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                          {post.recentComments?.slice(0, 1).map((comment) => (
                            <div key={comment.id} className="rounded-xl bg-[#F7F8F6] px-3 py-2 text-xs">
                              <span className="font-semibold text-[#081B26]">{comment.authorDisplayName || comment.authorName}: </span>
                              <span className="text-[#52626D]">{comment.message}</span>
                              <div className="mt-0.5 text-[10px] text-[#7A8791]">{formatMediaPostRelativeTime(comment.createdAt)}</div>
                            </div>
                          ))}
                          {post.recentInteractions?.slice(0, 1).map((interaction) => (
                            <div key={interaction.id} className="rounded-xl bg-[#F7F8F6] px-3 py-2 text-xs">
                              <span className="font-semibold text-[#081B26]">{interaction.actorName}</span>{' '}
                              <span className="text-[#52626D]">{formatMediaPostInteractionLabel(interaction.type)}</span>
                              <div className="mt-0.5 text-[10px] text-[#7A8791]">{formatMediaPostRelativeTime(interaction.createdAt)}</div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {post.isPublished && (
                          <Link
                            to={`/stories/${post.id}`}
                            className="rounded-full border border-[#E4E8E5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#081B26] hover:border-[#081B26]"
                          >
                            View Public ↗
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEdit(post)}
                          className="rounded-full bg-[#081B26] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D2B3E]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePublishToggle(post)}
                          disabled={actionPostId === post.id}
                          className="rounded-full border border-[#E4E8E5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#081B26] hover:border-[#081B26] disabled:opacity-50"
                        >
                          {post.isPublished ? 'Unpublish' : 'Publish'}
                        </button>
                        {mediaFilter === 'all' && !searchTerm && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleMove(post.id, 'up')}
                              disabled={isFirst || actionPostId === post.id}
                              className="rounded-lg border border-[#E4E8E5] bg-white px-2.5 py-1 text-xs font-semibold text-[#081B26] disabled:opacity-40"
                              title="Move up"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMove(post.id, 'down')}
                              disabled={isLast || actionPostId === post.id}
                              className="rounded-lg border border-[#E4E8E5] bg-white px-2.5 py-1 text-xs font-semibold text-[#081B26] disabled:opacity-40"
                              title="Move down"
                            >
                              ↓
                            </button>
                          </>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(post.id)}
                            disabled={actionPostId === post.id}
                            className="ml-auto rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </StaffCardSection>
    </StaffPageShell>
  );
};

export default ManageMediaPosts;
