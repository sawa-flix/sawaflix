'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Lock, Play, RefreshCw, Volume2, VolumeX, X } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import AuthModal from '@/components/Dashboard/AuthModal';
import { fetchPublicFeed, splitMoviesAndReels, PublicContentItem, PublicFeedStatus } from './publicFeed';

const FREE_REEL_LIMIT = 3;
const WATCHED_STORAGE_KEY = 'sawaflix_guest_reels_watched';

function readWatched(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(WATCHED_STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function HoverPreview({ item }: { item: PublicContentItem }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (hovering) v.play().catch(() => {});
    else {
      v.pause();
      v.currentTime = 0;
    }
  }, [hovering]);

  return (
    <div
      className="relative h-full w-full"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      {item.cover_url && !hovering && (
        <Image src={item.cover_url} alt={item.title} fill sizes="180px" className="object-cover" />
      )}
      {item.media_url && (
        <video
          ref={videoRef}
          src={item.media_url}
          muted
          loop
          playsInline
          preload="none"
          className={`h-full w-full object-cover ${hovering ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  );
}

function ReelCard({
  item,
  locked,
  onOpen,
}: {
  item: PublicContentItem;
  locked: boolean;
  onOpen: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      whileHover={{ y: locked ? 0 : -6 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="group relative aspect-9/16 w-[140px] shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-[var(--surface)] shadow-[0_8px_24px_rgba(0,0,0,0.35)] sm:w-[170px]"
    >
      <HoverPreview item={item} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/5 to-transparent" />
      <p className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 truncate text-xs font-bold text-white">{item.title}</p>

      {!locked && (
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#171326] shadow-lg">
            <Play size={14} fill="currentColor" className="ml-0.5" />
          </span>
        </div>
      )}

      {locked && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/55 backdrop-blur-[2px]">
          <Lock size={20} className="text-white" />
          <span className="px-2 text-center text-[11px] font-semibold text-white">Sign in to watch</span>
        </div>
      )}
    </motion.button>
  );
}

function ReelPlayerModal({ item, onClose }: { item: PublicContentItem; onClose: () => void }) {
  const [muted, setMuted] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative aspect-9/16 w-full max-w-[380px] overflow-hidden rounded-2xl bg-black shadow-2xl"
      >
        <video
          src={item.media_url || undefined}
          autoPlay
          muted={muted}
          loop
          playsInline
          controls={false}
          className="h-full w-full object-contain"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-10">
          <p className="pointer-events-none text-sm font-bold text-white">{item.title}</p>
        </div>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="absolute bottom-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25"
        >
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
        >
          <X size={16} />
        </button>
      </motion.div>
    </motion.div>
  );
}

export default function TrendingReels() {
  const [status, setStatus] = useState<PublicFeedStatus>('loading');
  const [reels, setReels] = useState<PublicContentItem[]>([]);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [watched, setWatched] = useState<string[]>([]);
  const [playing, setPlaying] = useState<PublicContentItem | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const load = () => {
    setStatus('loading');
    fetchPublicFeed(40)
      .then((items) => {
        setReels(splitMoviesAndReels(items).reels.slice(0, 10));
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, []);
  useEffect(() => setWatched(readWatched()), []);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.user));
    });
    return () => {
      active = false;
    };
  }, []);

  const handleOpen = (item: PublicContentItem) => {
    const alreadyCounted = watched.includes(item.id);
    const freeSlotsUsed = watched.length;

    if (!signedIn && !alreadyCounted && freeSlotsUsed >= FREE_REEL_LIMIT) {
      setAuthOpen(true);
      return;
    }

    setPlaying(item);
    if (!signedIn && !alreadyCounted) {
      const next = [...watched, item.id];
      setWatched(next);
      window.localStorage.setItem(WATCHED_STORAGE_KEY, JSON.stringify(next));
    }
  };

  const remaining = signedIn ? Infinity : Math.max(0, FREE_REEL_LIMIT - watched.length);

  return (
    <section className="bg-[var(--background-secondary)] px-5 py-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Flame size={18} className="text-[var(--primary)]" />
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--foreground)] sm:text-3xl">Trending Reels</h2>
            </div>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              {signedIn
                ? 'Short, sharp and made for Cameroon — keep scrolling.'
                : remaining > 0
                ? `${remaining} free reel${remaining === 1 ? '' : 's'} left before sign-in.`
                : 'You’ve used your free reels — sign in for unlimited.'}
            </p>
          </div>
        </div>

        {status === 'error' ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] py-12 text-center">
            <p className="text-sm text-[var(--muted-foreground)]">Couldn&apos;t load reels right now.</p>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
            >
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        ) : status === 'ready' && reels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] py-12 text-center text-sm text-[var(--muted-foreground)]">
            New reels are dropping soon — check back shortly.
          </div>
        ) : (
          <div className="flex gap-3.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {status === 'loading'
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="aspect-9/16 w-[140px] shrink-0 animate-pulse rounded-2xl bg-[var(--surface)] sm:w-[170px]" />
                ))
              : reels.map((r, i) => {
                  const alreadyCounted = watched.includes(r.id);
                  const locked = !signedIn && !alreadyCounted && watched.length >= FREE_REEL_LIMIT;
                  return <ReelCard key={r.id} item={r} locked={locked} onOpen={() => handleOpen(r)} />;
                })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {playing && <ReelPlayerModal item={playing} onClose={() => setPlaying(null)} />}
      </AnimatePresence>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} promptMessage="to keep the reels coming" />
    </section>
  );
}
