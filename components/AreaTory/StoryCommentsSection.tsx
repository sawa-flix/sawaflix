'use client';

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  CornerDownRight,
  Send,
  Loader2,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuthSession } from '@/hooks/useAuthSession';
import { useAuthModal } from '@/contexts/AuthModalContext';
import Image from 'next/image';

interface CommentReply {
  id: string;
  storyId: string;
  userId: string;
  userName: string;
  userAvatar: string | null;
  userRole?: string;
  content: string;
  parentId: string | null;
  createdAt: string;
  likesCount: number;
  isLikedByMe: boolean;
}

interface CommentItem {
  id: string;
  storyId: string;
  userId: string;
  userName: string;
  userAvatar: string | null;
  userRole?: string;
  content: string;
  parentId: string | null;
  isPinned: boolean;
  createdAt: string;
  likesCount: number;
  isLikedByMe: boolean;
  replies: CommentReply[];
  repliesCount: number;
}

interface StoryCommentsSectionProps {
  storyId: string;
  storyTitle: string;
  isSidebarMode?: boolean;
  onClose?: () => void;
  onCommentCountChange?: (count: number) => void;
}

const CULTURAL_REACTIONS = [
  { emoji: '🇨🇲', label: 'Cameroon Pride', text: '🇨🇲 Proud Cameroon culture! ' },
  { emoji: '🔥', label: 'Fire Tory', text: '🔥 This Tory is straight fire! ' },
  { emoji: '👏', label: 'Pure Gold', text: '👏 Incredible storytelling! ' },
  { emoji: '❤️', label: 'Respect', text: '❤️ Deep respect to the creators. ' },
  { emoji: '🍿', label: 'Sweet Story', text: '🍿 Story sweet die! ' },
];
const COMMENTS_PAGE_SIZE = 30;
const commentsPageCache = new Map<string, {
  comments: CommentItem[];
  totalDiscussionCount: number;
  hasMore: boolean;
  nextCursor: string | null;
}>();

const getCommentsCacheKey = (storyId: string, sortBy: 'top' | 'newest') => `${storyId}:${sortBy}`;

function formatTimeAgo(dateString: string): string {
  try {
    const diff = Date.now() - new Date(dateString).getTime();
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return 'Just now';
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const days = Math.floor(hr / 24);
    if (days < 30) return `${days}d ago`;
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

export default function StoryCommentsSection({
  storyId,
  storyTitle,
  isSidebarMode = false,
  onClose,
  onCommentCountChange,
}: StoryCommentsSectionProps) {
  const { user, isAuthenticated } = useAuthSession();
  const { openAuthModal } = useAuthModal();

  const [sortBy, setSortBy] = useState<'top' | 'newest'>('top');
  const [comments, setComments] = useState<CommentItem[]>(() => commentsPageCache.get(getCommentsCacheKey(storyId, sortBy))?.comments ?? []);
  const [totalDiscussionCount, setTotalDiscussionCount] = useState(() => commentsPageCache.get(getCommentsCacheKey(storyId, sortBy))?.totalDiscussionCount ?? 0);
  const [loading, setLoading] = useState(() => !commentsPageCache.has(getCommentsCacheKey(storyId, sortBy)));
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newComment, setNewComment] = useState('');

  // Replying state: stores the parent comment ID
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  // Accordion state for replies visibility
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});

  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const commentTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const onCommentCountChangeRef = useRef(onCommentCountChange);
  const draftStorageKey = `sawa_draft_comment_${storyId}`;

  useEffect(() => {
    onCommentCountChangeRef.current = onCommentCountChange;
  }, [onCommentCountChange]);

  // Restore draft if any saved from guest attempt
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedDraft = sessionStorage.getItem(draftStorageKey);
      if (savedDraft) {
        setNewComment(savedDraft);
      }
    }
  }, [draftStorageKey]);

  // Fetch one bounded page; background refreshes retain already loaded older comments.
  const fetchComments = useCallback(async (
    sortOrder = sortBy,
    cursor?: string,
    append = false,
    silent = false,
    signal?: AbortSignal
  ) => {
    if (!silent && !append) setLoading(true);
    if (append) setLoadingMore(true);
    try {
      const params = new URLSearchParams({ sort: sortOrder, limit: String(COMMENTS_PAGE_SIZE) });
      if (cursor) params.set('cursor', cursor);
      const res = await fetch(
        `/api/stories/${encodeURIComponent(storyId)}/comments?${params.toString()}`,
        { signal }
      );
      if (!res.ok) throw new Error(`Comments request failed (${res.status})`);
      const data = await res.json();
      if (Array.isArray(data.comments)) {
        const cacheKey = getCommentsCacheKey(storyId, sortOrder);
        commentsPageCache.set(cacheKey, {
          comments: data.comments,
          totalDiscussionCount: data.totalCount ?? 0,
          hasMore: Boolean(data.hasMore),
          nextCursor: data.nextCursor ?? null,
        });
        setComments((current) => {
          if (append) {
            const existingIds = new Set(current.map((comment) => comment.id));
            return [...current, ...data.comments.filter((comment: CommentItem) => !existingIds.has(comment.id))];
          }
          if (silent) {
            const refreshedIds = new Set(data.comments.map((comment: CommentItem) => comment.id));
            return [...data.comments, ...current.filter((comment) => !refreshedIds.has(comment.id))];
          }
          return data.comments;
        });
        setTotalDiscussionCount(data.totalCount ?? 0);
        setHasMore(Boolean(data.hasMore));
        setNextCursor(data.nextCursor ?? null);
        setLoadError(false);
        onCommentCountChangeRef.current?.(data.totalCount ?? 0);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        console.error('[StoryComments] Error fetching comments:', err);
        if (!silent && !append) setLoadError(true);
      }
    } finally {
      if (!silent && !append) setLoading(false);
      if (append) setLoadingMore(false);
    }
  }, [sortBy, storyId]);

  useEffect(() => {
    const controller = new AbortController();
    let refreshing = false;
    const cachedPage = commentsPageCache.get(getCommentsCacheKey(storyId, sortBy));
    if (cachedPage) {
      setComments(cachedPage.comments);
      setTotalDiscussionCount(cachedPage.totalDiscussionCount);
      setHasMore(cachedPage.hasMore);
      setNextCursor(cachedPage.nextCursor);
      setLoading(false);
    } else {
      setComments([]);
      setTotalDiscussionCount(0);
      setHasMore(false);
      setNextCursor(null);
      setLoading(true);
    }
    setLoadError(false);
    void fetchComments(sortBy, undefined, false, Boolean(cachedPage), controller.signal);

    const pollInterval = setInterval(() => {
      if (document.visibilityState !== 'visible' || refreshing) return;
      refreshing = true;
      void fetchComments(sortBy, undefined, false, true, controller.signal).finally(() => {
        refreshing = false;
      });
    }, 30000);

    return () => {
      controller.abort();
      clearInterval(pollInterval);
    };
  }, [fetchComments, sortBy, storyId]);

  const handleLoadMore = () => {
    if (hasMore && nextCursor && !loadingMore) {
      void fetchComments(sortBy, nextCursor, true);
    }
  };

  // Handle posting a root comment
  const handleSubmitComment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const content = newComment.trim();
    if (!content) return;

    if (!isAuthenticated) {
      // Save draft so user doesn't lose what they typed
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(draftStorageKey, content);
      }
      openAuthModal('to join the discussion on Area Tory');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(storyId)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to post comment');

      // Prepend newly created comment
      setComments((prev) => [data.comment, ...prev]);
      setTotalDiscussionCount((count) => count + 1);
      setNewComment('');
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(draftStorageKey);
      }
      onCommentCountChange?.(totalDiscussionCount + 1);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Unable to post comment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle posting a reply
  const handlePostReply = async (parentId: string) => {
    const content = replyText.trim();
    if (!content) return;

    if (!isAuthenticated) {
      openAuthModal('to reply to comments on Area Tory');
      return;
    }

    setReplySubmitting(true);
    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(storyId)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, parentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to post reply');

      // Append reply to corresponding parent comment
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === parentId) {
            return {
              ...c,
              replies: [...c.replies, data.comment],
              repliesCount: c.repliesCount + 1,
            };
          }
          return c;
        })
      );
      setTotalDiscussionCount((count) => count + 1);
      onCommentCountChange?.(totalDiscussionCount + 1);

      // Auto expand replies for this parent
      setExpandedReplies((prev) => ({ ...prev, [parentId]: true }));
      setReplyingToId(null);
      setReplyText('');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Unable to post reply. Please try again.');
    } finally {
      setReplySubmitting(false);
    }
  };

  // Handle liking a comment
  const handleToggleCommentLike = async (commentId: string, isReply = false, parentId?: string) => {
    if (!isAuthenticated) {
      openAuthModal('to like comments on Area Tory');
      return;
    }

    // Optimistic toggle
    setComments((prev) =>
      prev.map((c) => {
        if (!isReply && c.id === commentId) {
          const nextLiked = !c.isLikedByMe;
          return {
            ...c,
            isLikedByMe: nextLiked,
            likesCount: Math.max(0, c.likesCount + (nextLiked ? 1 : -1)),
          };
        }
        if (isReply && c.id === parentId) {
          return {
            ...c,
            replies: c.replies.map((r) => {
              if (r.id === commentId) {
                const nextLiked = !r.isLikedByMe;
                return {
                  ...r,
                  isLikedByMe: nextLiked,
                  likesCount: Math.max(0, r.likesCount + (nextLiked ? 1 : -1)),
                };
              }
              return r;
            }),
          };
        }
        return c;
      })
    );

    try {
      const res = await fetch(
        `/api/stories/${encodeURIComponent(storyId)}/comments/${encodeURIComponent(commentId)}/like`,
        { method: 'POST' }
      );
      const data = await res.json();
      if (data.error) throw new Error(data.error);
    } catch (err) {
      console.error('[StoryComments] Like comment failed:', err);
      // Revert if needed by refetching
      fetchComments();
    }
  };

  const handleAppendReaction = (text: string) => {
    setNewComment((prev) => prev + text);
    (commentInputRef.current ?? commentTextareaRef.current)?.focus();
  };

  const totalDiscussionsCount = totalDiscussionCount || comments.reduce(
    (acc, c) => acc + 1 + (c.repliesCount || 0),
    0
  );

  // Reels-style sidebar / bottom-sheet mode
  if (isSidebarMode) {
    return (
      <div className="flex flex-col h-full w-full bg-[color:var(--background)] overflow-hidden select-text relative">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(229,9,20,0.07),transparent_38%)] pointer-events-none" />

        {/* Reels-style Header */}
        <div className="relative z-10 flex items-center justify-between border-b border-[color:var(--border)] px-4 py-3.5 shrink-0 bg-[color:var(--surface)]/95 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <h2 aria-live="polite" className="text-sm font-bold text-[color:var(--foreground)]">
              Comments <span className="ml-1 text-xs font-medium text-[color:var(--muted-foreground)]">{totalDiscussionsCount}</span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Subtle Sort Filter */}
            <div className="flex items-center bg-[color:var(--background)] border border-[color:var(--border)] rounded-full p-0.5">
              <button
                type="button"
                onClick={() => setSortBy('top')}
                className={`px-3 py-1 rounded-full text-[10px] font-semibold transition-all cursor-pointer ${
                  sortBy === 'top' ? 'bg-[color:var(--foreground)] text-[color:var(--background)]' : 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]'
                }`}
              >
                Top
              </button>
              <button
                type="button"
                onClick={() => setSortBy('newest')}
                className={`px-3 py-1 rounded-full text-[10px] font-semibold transition-all cursor-pointer ${
                  sortBy === 'newest' ? 'bg-[color:var(--foreground)] text-[color:var(--background)]' : 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]'
                }`}
              >
                Newest
              </button>
            </div>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close comments"
                className="rounded-full p-2 text-[color:var(--muted-foreground)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--foreground)] transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Comments List */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10">
          {loading ? (
            <div aria-label="Loading comments" className="space-y-6 py-1">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="flex gap-3 animate-pulse">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-[color:var(--surface-hover)]" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="h-3 w-28 rounded bg-[color:var(--surface-hover)]" />
                    <div className="h-3 w-full rounded bg-[color:var(--surface-hover)]/70" />
                    <div className="h-3 w-2/3 rounded bg-[color:var(--surface-hover)]/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="flex min-h-48 flex-col items-center justify-center text-center">
              <MessageSquare className="mb-3 h-6 w-6 text-[color:var(--muted-foreground)]" />
              <p className="text-sm font-semibold text-[color:var(--foreground)]">Comments didn&apos;t load</p>
              <p className="mt-1 text-xs text-[color:var(--muted-foreground)]">Check your connection and try again.</p>
              <button type="button" onClick={() => void fetchComments()} className="mt-4 rounded-full bg-[color:var(--foreground)] px-4 py-2 text-xs font-bold text-[color:var(--background)] transition hover:opacity-85">
                Try again
              </button>
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="text-2xl mb-2">🇨🇲</div>
              <p className="text-sm text-[color:var(--foreground)] font-bold mb-1">No comments yet</p>
              <p className="text-xs text-[color:var(--muted-foreground)] mb-4">Be the first to share your perspective on this story!</p>
              <button
                type="button"
                onClick={() => commentInputRef.current?.focus()}
                className="px-4 py-1.5 rounded-full bg-[color:var(--surface)] hover:bg-[color:var(--surface-hover)] border border-[color:var(--border)] font-bold text-xs text-[color:var(--foreground)] transition-all cursor-pointer"
              >
                Add a comment
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {comments.map((comment) => (
                <li key={comment.id} className="flex gap-3 text-left">
                  {/* User Avatar */}
                  <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-[color:var(--surface-hover)] border border-[color:var(--border)]">
                    {comment.userAvatar ? (
                      <Image
                        src={comment.userAvatar}
                        alt={comment.userName}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-xs text-[color:var(--foreground)] bg-[color:var(--surface-hover)]">
                        {comment.userName?.[0]?.toUpperCase() || 'U'}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* Header: Name + Badge + Time */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[color:var(--foreground)]">{comment.userName}</span>
                      {comment.userRole && !['member', 'viewer', 'user'].includes(comment.userRole.toLowerCase()) && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-[color:var(--surface-hover)] border border-[color:var(--border)] text-[8px] font-black uppercase text-[color:var(--muted-foreground)]">
                          <ShieldCheck className="w-2.5 h-2.5 text-[color:var(--muted-foreground)]" />
                          {comment.userRole}
                        </span>
                      )}
                      {comment.isPinned && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/30 text-[8px] font-black uppercase text-amber-500">
                          Pinned
                        </span>
                      )}
                      <span className="text-[10px] text-[color:var(--muted-foreground)]">{formatTimeAgo(comment.createdAt)}</span>
                    </div>

                    {/* Text */}
                    <p className="mt-0.5 text-sm text-[color:var(--foreground-secondary)] break-words leading-relaxed">{comment.content}</p>

                    {/* Actions: Like, Reply, Toggle Replies */}
                    <div className="mt-1.5 flex items-center gap-4 text-xs">
                      {/* Like */}
                      <button
                        type="button"
                        onClick={() => handleToggleCommentLike(comment.id, false)}
                        className={`flex items-center gap-1.5 transition-colors cursor-pointer ${
                          comment.isLikedByMe ? 'text-red-500 font-bold' : 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]'
                        }`}
                        aria-label={comment.isLikedByMe ? 'Unlike comment' : 'Like comment'}
                      >
                        <Image
                          src="/logos_and_pwas/like.png"
                          alt="Like"
                          width={14}
                          height={14}
                          className={`w-3.5 h-3.5 object-contain transition-transform ${
                            comment.isLikedByMe ? 'scale-110 drop-shadow-[0_0_6px_rgba(239,68,68,0.5)]' : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                        <span className="font-mono text-[10px]">{comment.likesCount > 0 ? comment.likesCount : 'Like'}</span>
                      </button>

                      {/* Reply */}
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingToId(replyingToId === comment.id ? null : comment.id);
                          setReplyText('');
                        }}
                        className="text-[11px] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-colors cursor-pointer"
                      >
                        Reply
                      </button>

                      {/* Replies Toggle */}
                      {comment.repliesCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedReplies((prev) => ({
                              ...prev,
                              [comment.id]: !prev[comment.id],
                            }))
                          }
                          className="flex items-center gap-1 text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] text-[11px] font-medium transition-colors cursor-pointer ml-auto"
                        >
                          {expandedReplies[comment.id] ? (
                            <>
                              <ChevronUp size={13} />
                              <span>Hide {comment.repliesCount} {comment.repliesCount === 1 ? 'reply' : 'replies'}</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown size={13} />
                              <span>View {comment.repliesCount} {comment.repliesCount === 1 ? 'reply' : 'replies'}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Inline Reply Composer */}
                    <AnimatePresence>
                      {replyingToId === comment.id && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-2.5 pt-2 border-t border-[color:var(--border)]"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={`Reply to @${comment.userName}...`}
                              className="flex-1 rounded-full bg-[color:var(--surface-hover)] px-3 py-1.5 text-xs text-[color:var(--foreground)] placeholder-[color:var(--muted-foreground)] outline-none border border-[color:var(--border)] focus:border-[color:var(--foreground)]/30"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingToId(null);
                                setReplyText('');
                              }}
                              className="text-[10px] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] px-1.5 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePostReply(comment.id)}
                              disabled={replySubmitting || !replyText.trim()}
                              className="px-3 py-1 rounded-full bg-[color:var(--foreground)] text-[color:var(--background)] text-xs font-bold hover:opacity-90 disabled:opacity-30 flex items-center gap-1 cursor-pointer"
                            >
                              {replySubmitting ? <Loader2 size={12} className="animate-spin" /> : <span>Reply</span>}
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Nested Replies List */}
                    <AnimatePresence>
                      {expandedReplies[comment.id] && comment.replies?.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-3 pl-3 border-l border-[color:var(--border)] space-y-3"
                        >
                          {comment.replies.map((reply) => (
                            <div key={reply.id} className="flex gap-2.5">
                              <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full bg-[color:var(--surface-hover)] border border-[color:var(--border)]">
                                {reply.userAvatar ? (
                                  <Image
                                    src={reply.userAvatar}
                                    alt={reply.userName}
                                    fill
                                    unoptimized
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center font-bold text-[10px] text-[color:var(--foreground)]">
                                    {reply.userName?.[0]?.toUpperCase() || 'U'}
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[11px] font-bold text-[color:var(--foreground)]">{reply.userName}</span>
                                  <span className="text-[9px] text-[color:var(--muted-foreground)]">{formatTimeAgo(reply.createdAt)}</span>
                                </div>
                                <p className="mt-0.5 text-xs text-[color:var(--foreground-secondary)] break-words leading-relaxed">{reply.content}</p>
                                <div className="mt-1 flex items-center gap-3 text-[10px]">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleCommentLike(reply.id, true, comment.id)}
                                    className={`flex items-center gap-1 transition-colors cursor-pointer ${
                                      reply.isLikedByMe ? 'text-red-500 font-bold' : 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]'
                                    }`}
                                  >
                                    <Image
                                      src="/logos_and_pwas/like.png"
                                      alt="Like"
                                      width={12}
                                      height={12}
                                      className={`w-3 h-3 object-contain ${reply.isLikedByMe ? 'scale-110' : 'opacity-70'}`}
                                    />
                                    <span className="font-mono">{reply.likesCount > 0 ? reply.likesCount : 'Like'}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!loading && !loadError && hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--surface-hover)]/50 px-4 py-2 text-xs font-semibold text-[color:var(--muted-foreground)] transition hover:border-[color:var(--border)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--foreground)] disabled:opacity-50"
              >
                {loadingMore && <Loader2 size={13} className="animate-spin" />}
                {loadingMore ? 'Loading...' : 'Load more comments'}
              </button>
            </div>
          )}
        </div>

        {/* Pinned Bottom Composer - exactly matching ReelComments */}
        <div className="relative z-10 border-t border-[color:var(--border)] px-4 pt-3 pb-4 bg-[color:var(--surface)]/95 backdrop-blur-xl shrink-0">
          {/* Cultural Quick Reactions */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none mb-2">
            {CULTURAL_REACTIONS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleAppendReaction(item.text)}
                className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[color:var(--surface)] hover:bg-[color:var(--surface-hover)] border border-[color:var(--border)] text-[11px] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-all shrink-0 cursor-pointer active:scale-95"
              >
                <span>{item.emoji}</span>
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmitComment} className="flex items-center gap-2">
            <input
              ref={commentInputRef}
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={isAuthenticated ? "Add a comment..." : "Sign in to comment..."}
              aria-label="Add a comment"
              className="flex-1 rounded-full bg-[color:var(--background)] px-4 py-2.5 text-sm text-[color:var(--foreground)] placeholder-[color:var(--muted-foreground)] outline-none focus:bg-[color:var(--surface)] border border-[color:var(--border)] transition-colors"
            />
            <button
              type="submit"
              disabled={!newComment.trim() || submitting}
              aria-label="Send comment"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--foreground)] text-[color:var(--background)] transition-colors hover:opacity-95 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-sm active:scale-95"
            >
              {submitting ? (
                <Loader2 size={16} className="animate-spin text-[color:var(--background)]" />
              ) : (
                <Send size={16} className="text-[color:var(--background)]" />
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <section
      id="story-comments"
      className="mt-16 pt-12 pb-8 px-6 sm:px-8 border border-white/10 rounded-3xl bg-[#07090E] relative overflow-hidden scroll-mt-20"
    >
      {/* High-Performance African Indigo Textile / Sawai Pattern Background */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none opacity-30 mix-blend-screen"
        style={{ backgroundImage: "url('/logos_and_pwas/sawai.svg')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07090E]/90 via-[#07090E]/75 to-[#07090E]/95 pointer-events-none" />

      <div className="relative z-10">
        {/* Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-2.5">
              Discussions
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300 font-mono font-bold">
                {totalDiscussionsCount}
              </span>
            </h3>
            <p className="text-xs text-zinc-400 font-medium">
              Share your perspective and connect with fellow readers.
            </p>
          </div>
        </div>

        {/* Sorting Pills */}
        <div className="flex items-center gap-1 p-1 bg-white/5 border border-white/10 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setSortBy('top')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              sortBy === 'top'
                ? 'bg-white text-black shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Top Discussions
          </button>
          <button
            type="button"
            onClick={() => setSortBy('newest')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              sortBy === 'newest'
                ? 'bg-white text-black shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Latest First
          </button>
        </div>
      </div>

      {/* Cultural Quick-Reaction Chips */}
          <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 shrink-0">
              Quick vibe:
            </span>
            {CULTURAL_REACTIONS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleAppendReaction(item.text)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/30 text-xs text-zinc-300 hover:text-white transition-all shrink-0 cursor-pointer active:scale-95 shadow-sm"
              >
                <span>{item.emoji}</span>
                <span className="font-medium text-[11px]">{item.label}</span>
              </button>
            ))}
          </div>

          {/* Main Comment Composer */}
          <div className="relative mb-10 bg-white/[0.03] border border-white/10 rounded-2xl p-4 sm:p-5 backdrop-blur-xl transition-all focus-within:border-white/30 focus-within:bg-white/[0.05]">
            <div className="flex items-start gap-3.5">
              <div className="relative w-10 h-10 rounded-full bg-white/10 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                {user?.user_metadata?.avatar_url || user?.user_metadata?.picture ? (
                  <Image
                    src={user.user_metadata.avatar_url || user.user_metadata.picture}
                    alt="Your Avatar"
                    fill
                    className="object-cover"
                  />
                ) : (
                  <UserIcon className="w-5 h-5 text-zinc-400" />
                )}
              </div>

              <div className="flex-1">
                <textarea
                  ref={commentTextareaRef}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder={
                    isAuthenticated
                      ? 'Join the conversation on this story… (Max 1500 chars)'
                      : 'What are your thoughts on this story? Sign in to post.'
                  }
                  rows={3}
                  maxLength={1500}
                  className="w-full bg-transparent text-white text-sm placeholder-zinc-500 resize-none outline-none leading-relaxed"
                />

                <div className="flex items-center justify-between pt-3 border-t border-white/5 mt-2">
                  <span className="text-[11px] font-mono text-zinc-500">
                    {newComment.length}/1500
                  </span>

                  <div className="flex items-center gap-2">
                    {newComment.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setNewComment('')}
                        className="text-xs text-zinc-500 hover:text-zinc-300 font-bold px-3 py-1.5 transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSubmitComment()}
                      disabled={submitting || !newComment.trim()}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-white/90 disabled:opacity-30 disabled:cursor-not-allowed text-[#0B0E14] font-bold text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-sm active:scale-95"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                          <span>Posting…</span>
                        </>
                      ) : (
                        <>
                          <span>Post Comment</span>
                          <Send className="w-3 h-3 text-black" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-4 py-8">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 animate-pulse flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-full bg-white/10 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="w-32 h-3 bg-white/10 rounded" />
                <div className="w-full h-3 bg-white/5 rounded" />
                <div className="w-3/4 h-3 bg-white/5 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && comments.length === 0 && (
        <div className="text-center py-16 px-4 bg-white/[0.02] border border-dashed border-white/10 rounded-2xl my-6">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-2xl">
            🇨🇲
          </div>
          <h4 className="text-base font-bold text-white mb-1">
            Be the First to Share Your Thoughts
          </h4>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto mb-5 leading-relaxed">
            No one has commented on &quot;{storyTitle}&quot; yet. Spark the discussion for the SawaFlix community!
          </p>
          <button
            type="button"
            onClick={() => commentTextareaRef.current?.focus()}
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white hover:text-black font-bold text-xs transition-all cursor-pointer"
          >
            Drop a comment
          </button>
        </div>
      )}

      {/* Comments List */}
      {!loading && comments.length > 0 && (
        <div className="space-y-6">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="p-5 sm:p-6 rounded-2xl bg-white/[0.02] border border-white/10 hover:border-white/20 transition-all duration-300"
            >
              {/* Comment Header */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="relative w-9 h-9 rounded-full bg-gradient-to-tr from-zinc-700 to-zinc-800 flex items-center justify-center font-black text-white text-xs shrink-0 overflow-hidden shadow-md">
                    {comment.userAvatar ? (
                      <Image
                        src={comment.userAvatar}
                        alt={comment.userName}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      comment.userName?.[0]?.toUpperCase() || 'U'
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-white">
                        {comment.userName}
                      </span>
                      {comment.userRole && !['member', 'viewer', 'user'].includes(comment.userRole.toLowerCase()) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 border border-white/20 text-[9px] font-black uppercase text-zinc-300">
                          <ShieldCheck className="w-2.5 h-2.5 text-zinc-400" />
                          {comment.userRole}
                        </span>
                      )}
                      {comment.isPinned && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/30 text-[9px] font-black uppercase text-amber-400">
                          Pinned
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-zinc-500 font-medium">
                      {formatTimeAgo(comment.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Comment Body */}
              <p className="text-zinc-200 text-sm leading-relaxed mb-4 whitespace-pre-wrap">
                {comment.content}
              </p>

              {/* Comment Actions Row */}
              <div className="flex items-center gap-4 text-xs">
                {/* Like Button */}
                <button
                  type="button"
                  onClick={() => handleToggleCommentLike(comment.id, false)}
                  className={`flex items-center gap-1.5 transition-colors cursor-pointer px-2 py-1 rounded-full ${
                    comment.isLikedByMe
                      ? 'text-red-400 bg-red-500/10 font-bold'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                  aria-label={comment.isLikedByMe ? 'Unlike comment' : 'Like comment'}
                >
                  <Image
                    src="/logos_and_pwas/like.png"
                    alt="Like"
                    width={16}
                    height={16}
                    className={`w-4 h-4 object-contain transition-transform ${
                      comment.isLikedByMe ? 'scale-110 drop-shadow-[0_0_6px_rgba(239,68,68,0.5)]' : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                  <span className="font-mono text-[11px]">{comment.likesCount > 0 ? comment.likesCount : 'Like'}</span>
                </button>

                {/* Reply Button */}
                <button
                  type="button"
                  onClick={() => {
                    setReplyingToId(replyingToId === comment.id ? null : comment.id);
                    setReplyText('');
                  }}
                  className="flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <CornerDownRight className="w-3.5 h-3.5" />
                  <span>Reply</span>
                </button>

                {/* Replies Accordion Toggle */}
                {comment.repliesCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedReplies((prev) => ({
                        ...prev,
                        [comment.id]: !prev[comment.id],
                      }))
                    }
                    className="flex items-center gap-1 text-zinc-300 hover:text-white font-bold text-xs ml-auto transition-colors cursor-pointer"
                  >
                    {expandedReplies[comment.id] ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>Hide {comment.repliesCount} {comment.repliesCount === 1 ? 'reply' : 'replies'}</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>View {comment.repliesCount} {comment.repliesCount === 1 ? 'reply' : 'replies'}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Inline Reply Composer */}
              <AnimatePresence>
                {replyingToId === comment.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 pt-4 border-t border-white/5 overflow-hidden"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                        <UserIcon className="w-4 h-4 text-zinc-400" />
                      </div>
                      <div className="flex-1">
                        <textarea
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={`Replying to @${comment.userName}…`}
                          rows={2}
                          maxLength={1000}
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white text-xs placeholder-zinc-500 resize-none outline-none focus:border-white/30"
                          autoFocus
                        />
                        <div className="flex items-center justify-end gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingToId(null);
                              setReplyText('');
                            }}
                            className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white font-bold transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePostReply(comment.id)}
                            disabled={replySubmitting || !replyText.trim()}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white hover:bg-white/90 disabled:opacity-30 text-[#0B0E14] font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm active:scale-95"
                          >
                            {replySubmitting ? (
                              <Loader2 className="w-3 h-3 animate-spin text-black" />
                            ) : (
                              <span>Reply</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Nested Replies Section (1-Level Indentation) */}
              <AnimatePresence>
                {expandedReplies[comment.id] && comment.replies?.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 pt-4 border-l-2 border-white/10 pl-4 sm:pl-6 ml-2 sm:ml-4 space-y-4 overflow-hidden"
                  >
                    {comment.replies.map((reply) => (
                      <div
                        key={reply.id}
                        className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5"
                      >
                        <div className="flex items-center gap-2.5 mb-2">
                          <div className="relative w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-[10px] text-zinc-300 shrink-0 overflow-hidden">
                            {reply.userAvatar ? (
                              <Image
                                src={reply.userAvatar}
                                alt={reply.userName}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              reply.userName?.[0]?.toUpperCase() || 'U'
                            )}
                          </div>
                          <span className="font-bold text-xs text-white">
                            {reply.userName}
                          </span>
                          {reply.userRole && !['member', 'viewer', 'user'].includes(reply.userRole.toLowerCase()) && (
                            <span className="px-1.5 py-0.2 rounded bg-white/10 border border-white/15 text-[8px] font-black uppercase text-zinc-300">
                              {reply.userRole}
                            </span>
                          )}
                          <span className="text-[10px] text-zinc-500">
                            {formatTimeAgo(reply.createdAt)}
                          </span>
                        </div>

                        <p className="text-zinc-300 text-xs leading-relaxed mb-2 whitespace-pre-wrap">
                          {reply.content}
                        </p>

                        <div className="flex items-center gap-3 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleToggleCommentLike(reply.id, true, comment.id)}
                            className={`flex items-center gap-1.5 transition-colors cursor-pointer px-2 py-0.5 rounded-full ${
                              reply.isLikedByMe ? 'text-red-400 bg-red-500/10 font-bold' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
                            }`}
                            aria-label={reply.isLikedByMe ? 'Unlike reply' : 'Like reply'}
                          >
                            <Image
                              src="/logos_and_pwas/like.png"
                              alt="Like"
                              width={14}
                              height={14}
                              className={`w-3.5 h-3.5 object-contain transition-transform ${
                                reply.isLikedByMe ? 'scale-110 drop-shadow-[0_0_6px_rgba(239,68,68,0.5)]' : 'opacity-70 hover:opacity-100'
                              }`}
                            />
                            <span className="font-mono text-[10px]">{reply.likesCount > 0 ? reply.likesCount : 'Like'}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      )}
      </div>
    </section>
  );
}
