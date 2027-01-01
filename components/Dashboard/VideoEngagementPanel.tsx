'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Heart, MessageCircle, Send } from 'lucide-react';
import { DynamicText } from '@/components/common/DynamicText';
import { ExpandableText } from '@/components/common/ExpandableText';
import { useSimulatedEngagement } from '@/hooks/useSimulatedEngagement';
import type { CollectionDetail, CollectionVideo } from '@/services/collectionsService';

const AVATAR_PALETTE = ['#E50914', '#10B981', '#4F46E5', '#D4A017', '#EC4899', '#06B6D4'];
function avatarColor(name: string): string {
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

interface CommentLike {
  id: string;
  author: string;
  text: string;
  authorProfileImage?: string;
  simulated?: boolean;
}

interface VideoEngagementPanelProps {
  video: CollectionVideo;
  collection: CollectionDetail;
  likeCount: number;
  isLiked: boolean;
  onLike: () => void;
  favorited: boolean;
  onToggleFavorite: () => void;
  comments: CommentLike[];
  commentText: string;
  onCommentTextChange: (value: string) => void;
  onPostComment: () => void;
  posting: boolean;
  /** Theater mode forces comments visible immediately — no extra tap needed,
   * especially on mobile where there's nowhere else to see them. */
  forceCommentsOpen?: boolean;
}

export function VideoEngagementPanel({
  video,
  collection,
  likeCount,
  isLiked,
  onLike,
  favorited,
  onToggleFavorite,
  comments,
  commentText,
  onCommentTextChange,
  onPostComment,
  posting,
  forceCommentsOpen = false,
}: VideoEngagementPanelProps) {
  const [commentsOpen, setCommentsOpen] = useState(forceCommentsOpen);
  useEffect(() => {
    if (forceCommentsOpen) setCommentsOpen(true);
  }, [forceCommentsOpen]);

  const { likeBoost, recentLikers, simulatedComments } = useSimulatedEngagement(video.id);
  const displayLikeCount = likeCount + likeBoost;
  const allComments = useMemo<CommentLike[]>(() => [...simulatedComments, ...comments], [simulatedComments, comments]);

  return (
    <div>
      <DynamicText as="h1" className="text-lg sm:text-xl font-black text-[color:var(--foreground)] tracking-tight" text={video.title} />

      {/* Simulated "liked by" social proof — live, ambient, not real data */}
      <AnimatePresence>
        {recentLikers.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-2 flex items-center gap-2"
          >
            <div className="flex -space-x-2">
              {recentLikers.slice(0, 4).map((name, i) => (
                <div
                  key={`${name}-${i}`}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[9px] font-bold text-white ring-2 ring-[color:var(--background)]"
                  style={{ backgroundColor: avatarColor(name) }}
                >
                  {name[0]}
                </div>
              ))}
            </div>
            <span className="text-xs text-[color:var(--muted-foreground)]">
              Liked by <span className="font-semibold text-[color:var(--foreground)]">{recentLikers[0]}</span>
              {displayLikeCount > 1 && <> and {Math.max(displayLikeCount - 1, recentLikers.length - 1)} others</>}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onLike}
          className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all active:scale-95 sm:py-2 ${
            isLiked
              ? 'bg-[#E50914]/12 text-[#E50914]'
              : 'bg-[color:var(--surface-hover)] text-[color:var(--foreground)] hover:opacity-80'
          }`}
        >
          <motion.span animate={isLiked ? { scale: [1, 1.3, 1] } : {}} transition={{ duration: 0.3 }}>
            <Heart size={18} className={isLiked ? 'fill-[#E50914] text-[#E50914]' : ''} />
          </motion.span>
          <AnimatePresence mode="popLayout">
            <motion.span
              key={displayLikeCount}
              initial={{ y: -6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 6, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="tabular-nums"
            >
              {displayLikeCount > 0 ? displayLikeCount : 'Like'}
            </motion.span>
          </AnimatePresence>
        </button>

        <button
          type="button"
          onClick={onToggleFavorite}
          className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all active:scale-95 sm:py-2 ${
            favorited
              ? 'bg-amber-400/15 text-amber-400'
              : 'bg-[color:var(--surface-hover)] text-[color:var(--foreground)] hover:opacity-80'
          }`}
        >
          <Bookmark size={18} className={favorited ? 'fill-amber-400 text-amber-400' : ''} />
          Favorite
        </button>

        <button
          type="button"
          onClick={() => setCommentsOpen((o) => !o)}
          className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-all active:scale-95 sm:py-2 ${
            commentsOpen
              ? 'bg-[color:var(--foreground)] text-[color:var(--background)]'
              : 'bg-[color:var(--surface-hover)] text-[color:var(--foreground)] hover:opacity-80'
          }`}
        >
          <MessageCircle size={18} />
          {allComments.length > 0 ? allComments.length : 'Comment'}
        </button>
      </div>

      {video.description && (
        <ExpandableText
          text={video.description}
          className="mt-3 text-sm text-[color:var(--muted-foreground)] leading-relaxed"
        />
      )}

      {/* Collection context — secondary to the video itself */}
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-[color:var(--surface-hover)]/50 px-3 py-2.5">
        <div className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full">
          <Image src="/logos_and_pwas/android-chrome-192x192.png" alt="SawaFlix" fill className="object-contain" />
        </div>
        <span className="text-xs text-[color:var(--muted-foreground)]">Part of</span>
        <DynamicText as="span" className="truncate text-xs font-bold text-[color:var(--foreground)]" text={collection.title} />
        <span className="ml-auto shrink-0 text-[10px] font-bold uppercase tracking-widest text-[color:var(--muted-foreground)]">
          {collection.theme}
        </span>
      </div>

      {commentsOpen && (
        <div className="mt-4 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-4 sm:p-4">
          <div className="mb-3 flex items-center gap-2">
            <h3 className="text-sm font-bold text-[color:var(--foreground)]">Comments</h3>
            <span className="text-sm text-[color:var(--muted-foreground)]">{allComments.length}</span>
            {simulatedComments.length > 0 && (
              <span className="ml-auto flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#E50914]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E50914]" />
                Live
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => onCommentTextChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onPostComment();
              }}
              placeholder="Add a comment..."
              className="flex-1 rounded-full border border-[color:var(--border)] bg-[color:var(--background)] px-4 py-2.5 text-sm text-[color:var(--foreground)] placeholder:text-[color:var(--muted-foreground)] focus:outline-none focus:border-[color:var(--foreground)]/25"
            />
            <button
              type="button"
              onClick={onPostComment}
              disabled={posting || !commentText.trim()}
              aria-label="Post comment"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--surface-hover)] text-[color:var(--foreground)] transition-transform active:scale-95 disabled:opacity-40"
            >
              <Send size={16} />
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-4 max-h-80 overflow-y-auto">
            {allComments.length === 0 ? (
              <p className="text-sm text-[color:var(--muted-foreground)]">Be the first to comment.</p>
            ) : (
              <AnimatePresence initial={false}>
                {allComments.map((c) => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex gap-3"
                  >
                    <div
                      className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[color:var(--surface-hover)] sm:h-8 sm:w-8"
                      style={!c.authorProfileImage ? { backgroundColor: avatarColor(c.author) } : undefined}
                    >
                      {c.authorProfileImage ? (
                        <Image src={c.authorProfileImage} alt={c.author} fill unoptimized className="object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-white">
                          {c.author[0]}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[color:var(--foreground)]">{c.author}</p>
                      <p className="mt-0.5 text-sm text-[color:var(--foreground-secondary)]">{c.text}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
