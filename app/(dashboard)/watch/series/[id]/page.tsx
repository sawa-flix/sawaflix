'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import type ReactPlayer from 'react-player';
import {
  Bookmark,
  ChevronLeft,
  Heart,
  ListVideo,
  Maximize,
  MessageCircle,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Send,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  fetchCollection,
  fetchCollections,
  type CollectionDetail,
  type CollectionSummary,
  type CollectionVideo,
} from '@/services/collectionsService';
import { DynamicText } from '@/components/common/DynamicText';
import { CollectionCard } from '@/components/Dashboard/CollectionCard';
import { markCollectionWatched } from '@/lib/collections/watchedCollections';
import { useVideoStats, patchStatsCache } from '@/hooks/useVideoStats';
import { useComments } from '@/hooks/useComments';
import { videoInteractivityService } from '@/services/videoInteractivityService';
import { useAuthSession } from '@/hooks/useAuthSession';
import { useAuthModal } from '@/contexts/AuthModalContext';
import { useFavorites } from '@/contexts/FavoriteContext';
import { LiveInteractionToasts } from '@/components/Dashboard/LiveInteractionToasts';

const ReactPlayerClient = dynamic(() => import('react-player/lazy'), { ssr: false });

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export default function SeriesDetailPage() {
  const t = useTranslations();
  const router = useRouter();
  const params = useParams();
  const id = String(params?.id || '');
  const { isAuthenticated } = useAuthSession();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { openAuthModal } = useAuthModal();

  const [collection, setCollection] = useState<CollectionDetail | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [activeIndex, setActiveIndex] = useState(0);
  const [moreCollections, setMoreCollections] = useState<CollectionSummary[]>([]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);

  // Custom player chrome state, mirroring MovieVideoPlayer's look & feel.
  const playerRef = useRef<ReactPlayer | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [ready, setReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [playbackError, setPlaybackError] = useState(false);
  // Theater-mode toggle, not the OS Fullscreen API — a bigger in-page
  // player, not a full-page/edge-to-edge takeover on desktop. On mobile it
  // does go edge-to-edge, with a plain dark backdrop (no sawai texture).
  const [expanded, setExpanded] = useState(false);
  const resumeTimeRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    fetchCollection(id).then((data) => {
      if (cancelled) return;
      if (data) {
        setCollection(data);
        setActiveIndex(0);
        setStatus('ready');
        markCollectionWatched(id);
      } else {
        setStatus('error');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    fetchCollections().then((data) => {
      if (!cancelled) setMoreCollections(data.filter((c) => c.id !== id));
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const activeVideo: CollectionVideo | undefined = collection?.videos[activeIndex];

  const { stats, refetch: refetchStats } = useVideoStats(activeVideo?.id || null);
  const { comments, addComment } = useComments(activeVideo?.id || null);

  useEffect(() => {
    setReady(false);
    setPlaybackError(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  }, [activeVideo?.id]);

  useEffect(() => () => {
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
  }, []);

  useEffect(() => {
    resumeTimeRef.current = currentTime;
  }, [currentTime]);

  // Toggling theater mode remounts the player (it moves to a different DOM
  // position), which would otherwise restart playback from 0 — seek back to
  // where it was the instant the new instance is ready.
  const handleReady = useCallback(() => {
    setReady(true);
    setPlaybackError(false);
    if (resumeTimeRef.current > 0) {
      playerRef.current?.seekTo(resumeTimeRef.current, 'seconds');
    }
  }, []);

  const showControlsBriefly = () => {
    setControlsVisible(true);
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    if (isPlaying) {
      controlsTimer.current = setTimeout(() => setControlsVisible(false), 3200);
    }
  };

  const seekBy = (seconds: number) => {
    const nextTime = Math.max(0, Math.min(duration, currentTime + seconds));
    playerRef.current?.seekTo(nextTime, 'seconds');
    setCurrentTime(nextTime);
  };

  const seekToPercent = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fraction = Number(event.target.value) / 100;
    playerRef.current?.seekTo(fraction, 'fraction');
    setCurrentTime(fraction * duration);
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (!nextMuted && volume === 0) setVolume(0.75);
  };

  const changeRate = (rate: number) => {
    setPlaybackRate(rate);
    const internalPlayer = playerRef.current?.getInternalPlayer();
    if (typeof internalPlayer?.setPlaybackRate === 'function') internalPlayer.setPlaybackRate(rate);
    setSettingsOpen(false);
  };

  const toggleExpanded = () => setExpanded((v) => !v);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  const handleLike = useCallback(() => {
    if (!activeVideo) return;
    if (!isAuthenticated) {
      openAuthModal('to like this video');
      return;
    }
    const wasLiked = Boolean(stats?.isLiked);
    const currentCount = parseInt(stats?.likeCount || '0', 10) || 0;
    patchStatsCache(activeVideo.id, {
      isLiked: !wasLiked,
      likeCount: String(Math.max(0, currentCount + (wasLiked ? -1 : 1))),
    });
    refetchStats();
    videoInteractivityService
      .toggleLike(activeVideo.id)
      .then((res) => {
        patchStatsCache(activeVideo.id, {
          isLiked: res.liked,
          likeCount: String(res.likesCount),
        });
        refetchStats();
      })
      .catch(() => {
        patchStatsCache(activeVideo.id, { isLiked: wasLiked, likeCount: String(currentCount) });
        refetchStats();
      });
  }, [activeVideo, isAuthenticated, openAuthModal, stats, refetchStats]);

  const handlePostComment = async () => {
    if (!activeVideo || !commentText.trim()) return;
    if (!isAuthenticated) {
      openAuthModal('to comment');
      return;
    }
    setPosting(true);
    try {
      const { comment } = await videoInteractivityService.postComment(activeVideo.id, commentText.trim());
      addComment({
        id: comment.id,
        author: (comment as any).userName || 'You',
        authorProfileImage: (comment as any).userAvatar || '',
        text: (comment as any).content || commentText.trim(),
        likeCount: 0,
        publishedAt: new Date().toISOString(),
      } as any);
      setCommentText('');
    } catch (err) {
      console.error('[SeriesDetailPage] postComment failed:', err);
    } finally {
      setPosting(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[color:var(--border)] border-t-[color:var(--foreground)]" />
      </div>
    );
  }

  if (status === 'error' || !collection) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center px-6">
        <h1 className="text-xl font-bold text-[color:var(--foreground)]">{t('home.collectionNotFound')}</h1>
        <p className="text-sm text-[color:var(--muted-foreground)]">{t('home.collectionNotFoundDescription')}</p>
        <button
          type="button"
          onClick={() => router.push('/')}
          className="mt-2 rounded-full bg-[color:var(--surface-hover)] px-4 py-2 text-sm font-semibold text-[color:var(--foreground)] hover:opacity-80"
        >
          {t('common.close')}
        </button>
      </div>
    );
  }

  const likeCount = parseInt(stats?.likeCount || '0', 10) || 0;
  const isLiked = Boolean(stats?.isLiked);

  const playerBody = (
    <div
      ref={containerRef}
      className="group/player relative aspect-video w-full overflow-hidden rounded-xl bg-black"
      onMouseMove={showControlsBriefly}
      onMouseEnter={() => setControlsVisible(true)}
      onMouseLeave={() => {
        if (isPlaying) setControlsVisible(false);
      }}
    >
      {activeVideo && (
        <div className="absolute inset-0 z-0">
          <ReactPlayerClient
            key={activeVideo.id}
            ref={playerRef}
            url={activeVideo.media_url}
            width="100%"
            height="100%"
            playing={isPlaying}
            muted={muted}
            volume={volume}
            playbackRate={playbackRate}
            controls={false}
            playsinline
            progressInterval={500}
            onReady={handleReady}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onProgress={(state) => setCurrentTime(state.playedSeconds)}
            onDuration={(d) => setDuration(d)}
            onEnded={() => {
              setIsPlaying(false);
              if (collection && activeIndex < collection.videos.length - 1) {
                setActiveIndex(activeIndex + 1);
                setIsPlaying(true);
              }
            }}
            onError={() => setPlaybackError(true)}
            config={{
              file: {
                attributes: {
                  poster: activeVideo.thumbnail_url || undefined,
                  preload: 'metadata',
                  playsInline: true,
                },
              },
            }}
          />
        </div>
      )}

      {!ready && !playbackError && activeVideo && (
        <div className="absolute inset-0 z-10 overflow-hidden bg-[color:var(--surface)]" aria-label="Loading video">
          {activeVideo.thumbnail_url && (
            <Image
              src={activeVideo.thumbnail_url}
              alt=""
              fill
              priority
              sizes="(max-width: 768px) 100vw, 1200px"
              unoptimized
              className="scale-105 object-cover opacity-40 blur-sm"
            />
          )}
          <div className="absolute inset-0 bg-black/35" />
          <div className="absolute inset-x-0 bottom-0 space-y-4 bg-gradient-to-t from-black/90 to-transparent px-4 pb-4 pt-16 sm:px-7 sm:pb-6">
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-white/70" />
            </div>
          </div>
        </div>
      )}

      {playbackError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/90 px-5 text-center text-white">
          <p className="text-sm font-semibold">This video couldn't be played.</p>
        </div>
      )}

      {ready && !playbackError && <LiveInteractionToasts />}

      {/* SawaFlix watermark, top-right */}
      <div className="pointer-events-none absolute right-3 top-3 z-30 flex items-center gap-2 rounded-lg bg-black/35 px-2 py-1.5 shadow-lg backdrop-blur-sm sm:right-5 sm:top-4">
        <Image src="/logos_and_pwas/android-chrome-192x192.png" alt="SawaFlix" width={26} height={26} className="rounded-md object-contain" />
        <span className="text-xs font-extrabold text-white drop-shadow sm:text-sm">SawaFlix</span>
      </div>

      {!playbackError && (
        <>
          <div
            className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-5 transition-opacity duration-300 sm:gap-8 ${
              controlsVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="Back 10 seconds"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition-transform hover:scale-105 sm:h-12 sm:w-12"
            >
              <RotateCcw size={20} />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-black shadow-xl transition-transform hover:scale-105 sm:h-[68px] sm:w-[68px]"
            >
              {isPlaying ? <Pause size={27} fill="currentColor" /> : <Play size={27} fill="currentColor" className="ml-1" />}
            </button>
            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="Forward 10 seconds"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition-transform hover:scale-105 sm:h-12 sm:w-12"
            >
              <RotateCw size={20} />
            </button>
          </div>

          <div
            className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/55 to-transparent px-3 pb-3 pt-12 text-white transition-opacity duration-300 sm:px-5 sm:pb-4 ${
              controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <input
              type="range"
              min="0"
              max="100"
              value={duration > 0 ? (currentTime / duration) * 100 : 0}
              onChange={seekToPercent}
              aria-label="Seek"
              className="mb-2 h-1 w-full cursor-pointer appearance-none rounded-full bg-white/25 accent-white"
              style={{
                background: `linear-gradient(to right, #fff ${duration > 0 ? (currentTime / duration) * 100 : 0}%, rgba(255,255,255,.28) 0)`,
              }}
            />
            <div className="flex items-center gap-1.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-white/15"
              >
                {isPlaying ? <Pause size={19} /> : <Play size={19} />}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute' : 'Mute'}
                className="flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-white/15"
              >
                {muted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0) setMuted(false);
                }}
                aria-label="Volume"
                className="hidden w-20 accent-white sm:block"
              />
              <span className="whitespace-nowrap text-[10px] font-medium tabular-nums text-white/80 sm:text-xs">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
              <div className="ml-auto flex items-center gap-1">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen((o) => !o)}
                    aria-label="Playback settings"
                    className="flex h-9 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-white hover:bg-white/15"
                  >
                    <Settings size={17} />
                    <span className="hidden sm:inline">{playbackRate}x</span>
                  </button>
                  {settingsOpen && (
                    <div className="absolute bottom-full right-0 mb-2 min-w-24 overflow-hidden rounded-lg border border-white/15 bg-black/90 p-1 shadow-xl backdrop-blur">
                      <p className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/50">Speed</p>
                      {PLAYBACK_RATES.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => changeRate(rate)}
                          className={`block w-full rounded px-2 py-1.5 text-left text-xs hover:bg-white/10 ${rate === playbackRate ? 'font-bold text-white' : 'text-white/70'}`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={toggleExpanded}
                  aria-label={expanded ? 'Exit theater mode' : 'Theater mode'}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-white/15"
                >
                  {expanded ? <Minimize2 size={18} /> : <Maximize size={18} />}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1600px] px-2 sm:px-6 lg:px-8 py-4">
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {expanded && (
              // Plain dark backdrop, deliberately no sawai texture here —
              // full edge-to-edge on mobile, a large centered player on
              // larger screens, with a soft ambient glow in the
              // collection's own accent color.
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-0 sm:p-10"
                onClick={(e) => {
                  if (e.target === e.currentTarget) toggleExpanded();
                }}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-25 blur-[120px]"
                  style={{ background: `radial-gradient(circle at 50% 35%, ${collection.accentColor}, transparent 60%)` }}
                />
                <button
                  type="button"
                  onClick={toggleExpanded}
                  aria-label="Exit theater mode"
                  className="absolute right-3 top-3 z-[110] flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 sm:right-6 sm:top-6"
                >
                  <Minimize2 size={20} />
                </button>
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="relative h-full w-full sm:h-auto sm:max-w-[1400px] sm:rounded-2xl sm:shadow-[0_40px_120px_rgba(0,0,0,0.6)] sm:overflow-hidden sm:ring-1 sm:ring-white/10"
                >
                  {playerBody}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <button
        type="button"
        onClick={() => router.back()}
        className="mb-4 flex items-center gap-2 text-sm font-semibold text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-colors"
      >
        <ChevronLeft size={16} /> {t('common.back')}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        {/* Player */}
        <div>
          {expanded ? (
            // Theater mode moved the real player into the fixed overlay
            // below — this stays as a placeholder in its normal grid slot.
            <button
              type="button"
              onClick={toggleExpanded}
              className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl bg-[color:var(--surface-hover)] text-sm font-semibold text-[color:var(--muted-foreground)]"
            >
              {activeVideo?.thumbnail_url && (
                <Image src={activeVideo.thumbnail_url} alt="" fill unoptimized className="object-cover opacity-30" />
              )}
              <span className="relative z-10">Playing in theater mode — tap to return</span>
            </button>
          ) : (
            // Framed in the same dark sawai texture + gradient used behind
            // the onboarding map, as a decorative border/mat.
            <div className="relative overflow-hidden rounded-2xl bg-[#100d1e] p-2 sm:p-3">
              <Image
                src="/logos_and_pwas/sawai.svg"
                alt=""
                fill
                aria-hidden="true"
                className="pointer-events-none object-cover object-center opacity-45"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(16,13,30,0.94)_0%,rgba(16,13,30,0.82)_54%,rgba(16,13,30,0.55)_100%)]"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#100d1e]/35 via-transparent to-[#100d1e]/75"
                aria-hidden="true"
              />
              {playerBody}
            </div>
          )}

          <div className="mt-4">
            {activeVideo && (
              <>
                <DynamicText
                  as="h1"
                  className="text-lg sm:text-xl font-black text-[color:var(--foreground)] tracking-tight"
                  text={activeVideo.title}
                />

                {/* Interactivity — right under the title, impossible to miss,
                    before any description copy. */}
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleLike}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                      isLiked
                        ? 'bg-[#E50914]/12 text-[#E50914]'
                        : 'bg-[color:var(--surface-hover)] text-[color:var(--foreground)] hover:opacity-80'
                    }`}
                  >
                    <Heart size={18} className={isLiked ? 'fill-[#E50914] text-[#E50914]' : ''} />
                    {likeCount > 0 ? likeCount : 'Like'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      toggleFavorite({
                        id: activeVideo.id,
                        contentId: activeVideo.id,
                        title: activeVideo.title,
                        thumbnail: activeVideo.thumbnail_url,
                        type: 'series',
                      })
                    }
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                      isFavorite(activeVideo.id)
                        ? 'bg-amber-400/15 text-amber-400'
                        : 'bg-[color:var(--surface-hover)] text-[color:var(--foreground)] hover:opacity-80'
                    }`}
                  >
                    <Bookmark size={18} className={isFavorite(activeVideo.id) ? 'fill-amber-400 text-amber-400' : ''} />
                    Favorite
                  </button>

                  <button
                    type="button"
                    onClick={() => setCommentsOpen((o) => !o)}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                      commentsOpen
                        ? 'bg-[color:var(--foreground)] text-[color:var(--background)]'
                        : 'bg-[color:var(--surface-hover)] text-[color:var(--foreground)] hover:opacity-80'
                    }`}
                  >
                    <MessageCircle size={18} />
                    {comments.length > 0 ? comments.length : 'Comment'}
                  </button>
                </div>

                {activeVideo.description && (
                  <p className="mt-3 text-sm text-[color:var(--muted-foreground)] leading-relaxed">
                    <DynamicText text={activeVideo.description} />
                  </p>
                )}

                {/* Collection context — secondary to the video itself */}
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-[color:var(--surface-hover)]/50 px-3 py-2.5">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: collection.accentColor }} />
                  <span className="text-xs text-[color:var(--muted-foreground)]">Part of</span>
                  <DynamicText as="span" className="truncate text-xs font-bold text-[color:var(--foreground)]" text={collection.title} />
                  <span className="ml-auto shrink-0 text-[10px] font-bold uppercase tracking-widest text-[color:var(--muted-foreground)]">
                    {collection.theme}
                  </span>
                </div>

                {commentsOpen && (
                  <div className="mt-4 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handlePostComment();
                        }}
                        placeholder="Add a comment..."
                        className="flex-1 rounded-lg border border-[color:var(--border)] bg-[color:var(--background)] px-3 py-2 text-sm text-[color:var(--foreground)] placeholder:text-[color:var(--muted-foreground)] focus:outline-none focus:border-[color:var(--foreground)]/25"
                      />
                      <button
                        type="button"
                        onClick={() => void handlePostComment()}
                        disabled={posting || !commentText.trim()}
                        aria-label="Post comment"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--surface-hover)] text-[color:var(--foreground)] disabled:opacity-40"
                      >
                        <Send size={16} />
                      </button>
                    </div>

                    <div className="mt-4 flex flex-col gap-4 max-h-80 overflow-y-auto">
                      {comments.length === 0 ? (
                        <p className="text-sm text-[color:var(--muted-foreground)]">Be the first to comment.</p>
                      ) : (
                        comments.map((c) => (
                          <div key={c.id} className="flex gap-3">
                            <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-[color:var(--surface-hover)]">
                              {c.authorProfileImage && (
                                <Image src={c.authorProfileImage} alt={c.author} fill unoptimized className="object-cover" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[color:var(--foreground)]">{c.author}</p>
                              <p className="mt-0.5 text-sm text-[color:var(--foreground-secondary)]">{c.text}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Up next list */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <ListVideo size={16} className="text-[color:var(--foreground)]" />
            <h3 className="text-sm font-bold text-[color:var(--foreground)]">
              {t('home.upNext')} · {t('common.videoCount', { count: collection.videos.length })}
            </h3>
          </div>
          <div className="flex flex-col gap-2 lg:max-h-[70vh] lg:overflow-y-auto">
            {collection.videos.map((video, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(index);
                    setIsPlaying(true);
                  }}
                  className={`flex items-center gap-3 rounded-xl p-2 text-left transition-colors ${
                    isActive ? 'bg-[color:var(--surface-hover)]' : 'hover:bg-[color:var(--surface-hover)]/60'
                  }`}
                >
                  <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-[color:var(--surface)]">
                    {video.thumbnail_url ? (
                      <Image src={video.thumbnail_url} alt={video.title} fill unoptimized className="object-cover" />
                    ) : null}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      {isActive && isPlaying ? <Pause size={16} className="text-white" /> : <Play size={16} className="text-white" />}
                    </div>
                    {video.duration > 0 && (
                      <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[10px] font-bold text-white">
                        {formatDuration(video.duration)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold text-[color:var(--muted-foreground)]">{index + 1}</span>
                    <DynamicText
                      as="p"
                      className={`line-clamp-2 text-sm font-semibold ${
                        isActive ? 'text-[color:var(--foreground)]' : 'text-[color:var(--foreground-secondary)]'
                      }`}
                      text={video.title}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {moreCollections.length > 0 && (
        <section className="mt-10 border-t border-[color:var(--border)] pt-8">
          <h2 className="mb-5 text-lg sm:text-xl font-bold text-[color:var(--foreground)] tracking-tight">
            {t('home.moreCollectionsTitle')}
          </h2>
          <div className="scrollbar-hide overflow-x-auto pb-3">
            <div className="flex min-w-max gap-6 pr-2">
              {moreCollections.map((c) => (
                <CollectionCard key={c.id} collection={c} size="compact" />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
