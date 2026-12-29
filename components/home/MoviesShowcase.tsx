'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Film, Play, RefreshCw, ArrowRight } from 'lucide-react';
import AuthModal from '@/components/Dashboard/AuthModal';
import type { Movie } from '@/components/Movie';
import type { PublicFeedStatus } from './publicFeed';

function MovieCard({ item, onSelect }: { item: Movie; onSelect: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="group relative w-[148px] shrink-0 cursor-pointer text-left sm:w-[200px]"
    >
      <div className="relative aspect-2/3 w-full overflow-hidden rounded-xl bg-[#1a1530] shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 148px, 200px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/30">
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
      <p className="mt-2.5 truncate text-sm font-semibold text-white">{item.title}</p>
      {item.genres?.[0] && <p className="truncate text-xs text-white/50">{item.genres[0]}</p>}
    </motion.button>
  );
}

function CardSkeleton() {
  return (
    <div className="w-[148px] shrink-0 sm:w-[200px]">
      <div className="aspect-2/3 w-full animate-pulse rounded-xl bg-[#1a1530]" />
      <div className="mt-2.5 h-3.5 w-3/4 animate-pulse rounded bg-[#1a1530]" />
    </div>
  );
}

interface MoviesShowcaseProps {
  movies: Movie[];
  status: PublicFeedStatus;
  onRetry: () => void;
}

export default function MoviesShowcase({ movies, status, onRetry }: MoviesShowcaseProps) {
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <section className="bg-[#100d1e] px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">Movies & Shows</h2>
            <p className="mt-1 text-sm text-white/55">Stories from across Cameroon, ready whenever you are.</p>
          </div>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-[#ff5a3d] hover:underline sm:flex"
          >
            See all <ArrowRight size={14} />
          </button>
        </div>

        {status === 'error' ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/5 py-12 text-center">
            <p className="text-sm text-white/55">Couldn&apos;t load movies right now.</p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15"
            >
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        ) : status === 'ready' && movies.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center text-sm text-white/45">
            Nothing here yet for this filter — try another one.
          </div>
        ) : (
          <div className="flex gap-3.5 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
