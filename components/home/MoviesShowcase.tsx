'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Film, Play, RefreshCw, ArrowRight } from 'lucide-react';
import AuthModal from '@/components/Dashboard/AuthModal';
import { fetchPublicFeed, splitMoviesAndReels, PublicContentItem, PublicFeedStatus } from './publicFeed';

function MovieCard({ item, onSelect }: { item: PublicContentItem; onSelect: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="group relative w-[168px] shrink-0 cursor-pointer text-left sm:w-[200px]"
    >
      <div className="relative aspect-2/3 w-full overflow-hidden rounded-xl bg-[var(--surface)] shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
        {item.cover_url ? (
          <Image
            src={item.cover_url}
            alt={item.title}
            fill
            sizes="200px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--muted-foreground)]">
            <Film size={28} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#171326] shadow-lg">
            <Play size={16} fill="currentColor" className="ml-0.5" />
          </span>
        </div>
      </div>
      <p className="mt-2.5 truncate text-sm font-semibold text-[var(--foreground)]">{item.title}</p>
      {item.category && <p className="truncate text-xs text-[var(--muted-foreground)]">{item.category}</p>}
    </motion.button>
  );
}

function CardSkeleton() {
  return (
    <div className="w-[168px] shrink-0 sm:w-[200px]">
      <div className="aspect-2/3 w-full animate-pulse rounded-xl bg-[var(--surface)]" />
      <div className="mt-2.5 h-3.5 w-3/4 animate-pulse rounded bg-[var(--surface)]" />
    </div>
  );
}

export default function MoviesShowcase() {
  const [status, setStatus] = useState<PublicFeedStatus>('loading');
  const [movies, setMovies] = useState<PublicContentItem[]>([]);
  const [authOpen, setAuthOpen] = useState(false);

  const load = () => {
    setStatus('loading');
    fetchPublicFeed(40)
      .then((items) => {
        setMovies(splitMoviesAndReels(items).movies.slice(0, 12));
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, []);

  return (
    <section className="bg-[var(--background)] px-5 py-14 sm:px-8 lg:px-12" style={{ colorScheme: 'inherit' }}>
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--foreground)] sm:text-3xl">Movies & Shows</h2>
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">Stories from across Cameroon, ready whenever you are.</p>
          </div>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-[var(--primary)] hover:underline sm:flex"
          >
            See all <ArrowRight size={14} />
          </button>
        </div>

        {status === 'error' ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] py-12 text-center">
            <p className="text-sm text-[var(--muted-foreground)]">Couldn&apos;t load movies right now.</p>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
            >
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        ) : status === 'ready' && movies.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] py-12 text-center text-sm text-[var(--muted-foreground)]">
            New movies are on the way — check back soon.
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {status === 'loading'
              ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)
              : movies.map((m) => <MovieCard key={m.id} item={m} onSelect={() => setAuthOpen(true)} />)}
          </div>
        )}
      </div>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} promptMessage="to watch this and everything else on SawaFlix" />
    </section>
  );
}
