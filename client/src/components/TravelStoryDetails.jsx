import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from '../lib/api';
import { useAuth } from '../contexts/AuthContext.jsx';
import { PublicPageHeader, PublicPageShell } from './PublicPageShell.jsx';
import StoryMediaPlayer from './StoryMediaPlayer.jsx';
import {
  extractYouTubeVideoId,
  formatMediaPostDate,
  formatMediaPostRelativeTime,
  getMediaPostImageUrls,
} from '../lib/mediaPosts.js';
import {
  getOrCreateMediaPostVisitorKey,
  hasTrackedMediaPostInteraction,
  markMediaPostInteractionTracked,
} from '../lib/mediaPostEngagement.js';

const DEFAULT_COMMENT_FORM = {
  authorName: '',
  authorLocation: '',
  message: '',
};

const ICONS = {
  heartFilled: '\u2665',
  heartOutline: '\u2661',
};

const TravelStoryDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [commentForm, setCommentForm] = useState(DEFAULT_COMMENT_FORM);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState(null);
  const [commentMessage, setCommentMessage] = useState(null);
  const [likeSubmitting, setLikeSubmitting] = useState(false);
  const [videoSubmitting, setVideoSubmitting] = useState(false);
  const [hasLiked, setHasLiked] = useState(false);
  const [hasTrackedVideo, setHasTrackedVideo] = useState(false);
  const signedInDisplayName = String(user?.username || user?.name || user?.email || '').trim();
  const isSignedIn = Boolean(user?.id);

  useEffect(() => {
    setHasLiked(hasTrackedMediaPostInteraction(id, 'LIKE'));
    setHasTrackedVideo(hasTrackedMediaPostInteraction(id, 'VIDEO_VIEW'));
  }, [id]);

  useEffect(() => {
    if (!isSignedIn || !signedInDisplayName) {
      return;
    }

    setCommentForm((currentForm) => ({
      ...currentForm,
      authorName: signedInDisplayName,
    }));
  }, [isSignedIn, signedInDisplayName]);

  useEffect(() => {
    const fetchStory = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await axios.get(`/media-posts/${id}`);
        setStory(response.data);
      } catch (requestError) {
        setError(requestError.response?.data?.msg || 'This travel story is not available right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchStory();
  }, [id]);

  const handleLike = async () => {
    if (!story || likeSubmitting || hasLiked) {
      return;
    }

    setLikeSubmitting(true);
    setCommentError(null);

    try {
      const response = await axios.post(`/media-posts/${id}/interactions`, {
        type: 'LIKE',
        visitorKey: getOrCreateMediaPostVisitorKey(),
      });

      markMediaPostInteractionTracked(id, 'LIKE');
      setHasLiked(true);
      setStory((currentStory) => (
        currentStory
          ? {
              ...currentStory,
              engagement: response.data?.engagement || currentStory.engagement,
            }
          : currentStory
      ));
    } catch (requestError) {
      setCommentError(requestError.response?.data?.msg || 'Unable to save your like right now.');
    } finally {
      setLikeSubmitting(false);
    }
  };

  const handleWatchVideo = async () => {
    if (!story?.videoUrl) {
      return;
    }

    setCommentError(null);

    try {
      if (!hasTrackedVideo && !videoSubmitting) {
        setVideoSubmitting(true);

        const response = await axios.post(`/media-posts/${id}/interactions`, {
          type: 'VIDEO_VIEW',
          visitorKey: getOrCreateMediaPostVisitorKey(),
        });

        markMediaPostInteractionTracked(id, 'VIDEO_VIEW');
        setHasTrackedVideo(true);
        setStory((currentStory) => (
          currentStory
            ? {
                ...currentStory,
                engagement: response.data?.engagement || currentStory.engagement,
              }
            : currentStory
        ));
      }
    } catch (requestError) {
      setCommentError(requestError.response?.data?.msg || 'Unable to open the video right now.');
      return;
    } finally {
      setVideoSubmitting(false);
    }

    window.open(story.videoUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCommentSubmit = async (event) => {
    event.preventDefault();
    setCommentSubmitting(true);
    setCommentError(null);
    setCommentMessage(null);

    try {
      const payload = {
        ...commentForm,
        authorName: isSignedIn ? signedInDisplayName : commentForm.authorName,
      };
      const response = await axios.post(`/media-posts/${id}/comments`, payload);

      setStory((currentStory) => (
        currentStory
          ? {
              ...currentStory,
              comments: [response.data.comment, ...(currentStory.comments || [])],
              engagement: response.data.engagement || currentStory.engagement,
            }
          : currentStory
      ));
      setCommentForm((currentForm) => ({
        ...currentForm,
        authorName: isSignedIn ? signedInDisplayName : currentForm.authorName,
        message: '',
      }));
      setCommentMessage('Your reply is now part of this story.');
    } catch (requestError) {
      setCommentError(requestError.response?.data?.msg || 'Unable to send your comment right now.');
    } finally {
      setCommentSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PublicPageShell>
        <div className="animate-pulse space-y-6">
          <div className="h-56 rounded-[1.75rem] bg-white" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_360px]">
            <div className="h-[28rem] rounded-[1.75rem] bg-white" />
            <div className="h-[28rem] rounded-[1.75rem] bg-white" />
          </div>
        </div>
      </PublicPageShell>
    );
  }

  if (error || !story) {
    return (
      <PublicPageShell>
        <div className="rounded-[1.75rem] border border-red-200 bg-red-50 px-5 py-5 text-sm text-red-700">
          {error || 'This travel story could not be found.'}
        </div>
      </PublicPageShell>
    );
  }

  return (
    <div className="bg-[#F7F8F6] text-[#0D1B24]">
      <PublicPageHeader
        eyebrow="Travel Story"
        title={story.title}
        description="Read the full update, react to the post, and continue only when you are ready for the next step."
        coverImage={getMediaPostImageUrls(story)[0] || '/hero-travel.jpg'}
      />

      <PublicPageShell background="stone" contentClassName="py-12">
      <div className="space-y-8">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.08fr)_380px]">
          <section className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_28px_rgba(8,27,38,0.06)]">
            <StoryMediaPlayer
              post={story}
              className="h-[21rem] sm:h-[24rem] lg:h-[28rem]"
              imageClassName="h-full w-full object-contain p-3 sm:p-4"
              onVideoPlay={() => {
                if (!hasTrackedVideo && !videoSubmitting) {
                  setVideoSubmitting(true);
                  axios.post(`/media-posts/${id}/interactions`, {
                    type: 'VIDEO_VIEW',
                    visitorKey: getOrCreateMediaPostVisitorKey(),
                  }).then((response) => {
                    markMediaPostInteractionTracked(id, 'VIDEO_VIEW');
                    setHasTrackedVideo(true);
                    setStory((currentStory) => (
                      currentStory
                        ? {
                            ...currentStory,
                            engagement: response.data?.engagement || currentStory.engagement,
                          }
                        : currentStory
                    ));
                  }).catch(() => {}).finally(() => setVideoSubmitting(false));
                }
              }}
            />

            <div className="space-y-5 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#F7F8F6] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7422]">
                  {formatMediaPostDate(story.eventDate || story.createdAt)}
                </span>
                {story.destination ? (
                  <span className="rounded-full bg-[#F7F8F6] px-3 py-1 text-[11px] font-semibold text-[#52626D]">
                    {story.destination}
                  </span>
                ) : null}
                {story.relatedPackage?.title ? (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-[#0B5D3B]">
                    Related to {story.relatedPackage.title}
                  </span>
                ) : null}
              </div>

              <div className="rounded-2xl bg-[#F7F8F6] p-5">
                <h2 className="font-display text-2xl font-semibold text-[#081B26]">Story update</h2>
                <p className="mt-2.5 text-sm leading-7 text-[#52626D]">{story.caption}</p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-[#52626D]">
                <button
                  type="button"
                  onClick={handleLike}
                  disabled={hasLiked || likeSubmitting}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 transition ${
                    hasLiked
                      ? 'bg-[#fff3f5] text-[#b42318]'
                      : 'border border-[#DCE2DE] bg-white text-[#081B26] hover:bg-[#F7F8F6]'
                  } disabled:cursor-not-allowed disabled:opacity-80`}
                >
                  <span className={`text-lg leading-none ${hasLiked ? 'text-[#b42318]' : 'text-[#081B26]'}`}>
                    {hasLiked ? ICONS.heartFilled : ICONS.heartOutline}
                  </span>
                  <span>{likeSubmitting ? '...' : story.engagement?.likes || 0}</span>
                </button>
                <span>{story.engagement?.comments || 0} comments</span>
              </div>

              <div className="flex flex-wrap gap-3">
                {story.videoUrl ? (
                  <button
                    type="button"
                    onClick={handleWatchVideo}
                    disabled={videoSubmitting}
                    className="rounded-full bg-[#081B26] px-5 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#0B5694] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {videoSubmitting
                      ? 'Opening...'
                      : extractYouTubeVideoId(story.videoUrl)
                        ? 'Open on YouTube ↗'
                        : 'Watch Video ↗'}
                  </button>
                ) : null}
                {story.relatedPackage?.id ? (
                  <Link
                    to={`/packages/${story.relatedPackage.id}`}
                    className="rounded-full border border-[#DCE2DE] bg-white px-5 py-3 text-sm font-black uppercase tracking-[0.14em] text-[#081B26] transition hover:bg-[#F7F8F6]"
                  >
                    View related package
                  </Link>
                ) : (
                  <Link
                    to="/stories"
                    className="rounded-full border border-[#DCE2DE] bg-white px-5 py-3 text-sm font-black uppercase tracking-[0.14em] text-[#081B26] transition hover:bg-[#F7F8F6]"
                  >
                    Back to stories
                  </Link>
                )}
              </div>

              {commentError ? (
                <div className="rounded-[1.25rem] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {commentError}
                </div>
              ) : null}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-2xl bg-white p-6 shadow-[0_6px_28px_rgba(8,27,38,0.06)]">
              <h2 className="font-display text-2xl font-semibold text-[#081B26]">Join the conversation</h2>
              <p className="mt-2 text-sm leading-6 text-[#52626D]">
                Reply to this story, leave a note, or share what stood out before you continue anywhere else.
              </p>

              <form onSubmit={handleCommentSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  {isSignedIn ? (
                    <div className="rounded-xl bg-[#F7F8F6] px-4 py-3 sm:col-span-2">
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7422]">Replying as</span>
                      <div className="mt-1.5 text-sm font-semibold text-[#081B26]">{signedInDisplayName}</div>
                    </div>
                  ) : (
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Name</span>
                      <input
                        type="text"
                        value={commentForm.authorName}
                        onChange={(event) => setCommentForm((currentForm) => ({ ...currentForm, authorName: event.target.value }))}
                        className="w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] outline-none transition focus:border-[#0B5694]"
                        required
                      />
                    </label>
                  )}
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Location</span>
                    <input
                      type="text"
                      value={commentForm.authorLocation}
                      onChange={(event) => setCommentForm((currentForm) => ({ ...currentForm, authorLocation: event.target.value }))}
                      placeholder="Optional"
                      className="w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] outline-none transition focus:border-[#0B5694]"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-[#081B26]">Reply</span>
                  <textarea
                    value={commentForm.message}
                    onChange={(event) => setCommentForm((currentForm) => ({ ...currentForm, message: event.target.value }))}
                    rows={4}
                    placeholder="Write your comment or reaction here..."
                    className="w-full rounded-xl border border-[#DCE2DE] bg-white px-4 py-2.5 text-sm text-[#0D1B24] outline-none transition focus:border-[#0B5694]"
                    required
                  />
                </label>

                <button
                  type="submit"
                  disabled={commentSubmitting}
                  className="w-full rounded-full bg-[#081B26] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#0B5694] disabled:opacity-70"
                >
                  {commentSubmitting ? 'Sending...' : 'Post Reply'}
                </button>

                {commentMessage ? (
                  <div className="rounded-[1.25rem] border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {commentMessage}
                  </div>
                ) : null}
              </form>
            </section>

            <section className="rounded-[1.75rem] border border-[#E4E8E5] bg-white p-5 shadow-[0_14px_40px_rgba(16,28,45,0.05)] sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-black text-[#081B26]">Recent replies</h2>
                <span className="text-sm font-semibold text-[#52626D]">
                  {story.comments?.length || 0} shown
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {story.comments?.length ? story.comments.map((comment) => (
                  <article key={comment.id} className="rounded-[1.35rem] border border-[#E4E8E5] bg-[#F7F8F6] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-black text-[#081B26]">{comment.authorDisplayName || comment.authorName}</h3>
                        <p className="mt-1 text-xs text-[#7a828f]">
                          {[comment.authorLocation, formatMediaPostRelativeTime(comment.createdAt)].filter(Boolean).join(' - ')}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-7 text-[#52626D]">{comment.message}</p>
                  </article>
                )) : (
                  <div className="rounded-[1.35rem] border border-dashed border-[#DCE2DE] bg-[#F7F8F6] px-4 py-5 text-sm leading-6 text-[#52626D]">
                    No replies yet. Be the first to leave a note on this story.
                  </div>
                )}
              </div>
            </section>
          </aside>
        </div>

        {story.relatedStories?.length ? (
          <section className="rounded-[1.85rem] border border-[#E4E8E5] bg-white p-5 shadow-[0_14px_40px_rgba(16,28,45,0.05)] sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-[#9A7422]">More Stories</p>
                <h2 className="mt-2 text-2xl font-black text-[#081B26]">Keep browsing the travel feed</h2>
              </div>
              <Link to="/stories" className="text-sm font-black uppercase tracking-[0.16em] text-[#081B26] transition hover:text-[#9A7422]">
                View all stories
              </Link>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-3">
              {story.relatedStories.map((relatedStory) => (
                <article key={relatedStory.id} className="overflow-hidden rounded-[1.5rem] border border-[#E4E8E5] bg-[#F7F8F6]">
                  <StoryMediaPlayer
                    post={relatedStory}
                    className="h-52 border-b border-[#E4E8E5]"
                    linkTo={`/stories/${relatedStory.id}`}
                  />
                  <div className="space-y-3 p-4">
                    <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[#9A7422]">
                      {formatMediaPostDate(relatedStory.eventDate || relatedStory.createdAt)}
                    </div>
                    <h3 className="text-xl font-black text-[#081B26]">
                      <Link to={`/stories/${relatedStory.id}`} className="transition hover:text-[#081B26]">
                        {relatedStory.title}
                      </Link>
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#52626D]">
                      <span>{relatedStory.engagement?.likes || 0} likes</span>
                      <span>{relatedStory.engagement?.comments || 0} comments</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </div>
      </PublicPageShell>
    </div>
  );
};

export default TravelStoryDetails;
