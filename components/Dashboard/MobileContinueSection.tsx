'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Play, RotateCcw } from 'lucide-react';
import { useMusic } from '@/components/MusicContext';
import { fetchCuratedMovies } from '@/components/Movie/movieApi';
import type { Movie } from '@/components/Movie/types';
import { readMusicProgress, type MusicProgressEntry } from '@/components/Music/musicProgress';
import { readAllMovieProgress, type MovieProgressEntry } from '@/components/Movie/movieProgress';

const MUSIC_FALLBACK_IMAGE = '/logos_and_pwas/android-chrome-192x192.png';

export default function MobileContinueSection() {
  const [musicEntries, setMusicEntries] = useState<MusicProgressEntry[]>([]);
  const [movieEntries, setMovieEntries] = useState<MovieProgressEntry[]>([]);
  const [movieCatalog, setMovieCatalog] = useState<Movie[]>([]);
  const { playTrack, seekTo } = useMusic();
  const movieIds = useMemo(() => movieEntries.map((entry) => entry.movieId).join('|'), [movieEntries]);

  useEffect(() => {
    const refresh = () => {
      setMusicEntries(readMusicProgress().slice(0, 3));
      setMovieEntries(readAllMovieProgress().slice(0, 3));
    };
    refresh();
    window.addEventListener('sawaflix:music-progress-updated', refresh);
    window.addEventListener('sawaflix:movie-progress-updated', refresh);
    return () => {
      window.removeEventListener('sawaflix:music-progress-updated', refresh);
      window.removeEventListener('sawaflix:movie-progress-updated', refresh);
    };
  }, []);

  useEffect(() => {
    if (!movieIds) {
      setMovieCatalog([]);
      return;
    }
    let cancelled = false;
    fetchCuratedMovies()
      .then((movies) => { if (!cancelled) setMovieCatalog(movies); })
      .catch(() => { if (!cancelled) setMovieCatalog([]); });
    return () => { cancelled = true; };
  }, [movieIds]);

  if (musicEntries.length === 0 && movieEntries.length === 0) return null;

  const formatTime = (seconds: number) => {
    const safeSeconds = Math.max(0, Math.floor(seconds || 0));
    return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, '0')}`;
  };

  return (
    <section aria-label="Continue watching and listening" className="mb-6 xl:hidden">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[color:var(--muted-foreground)]">Pick up where you left off</p>
          <h2 className="mt-1 text-base font-black text-[color:var(--foreground)]">Continue</h2>
        </div>
        <span className="shrink-0 rounded-full border border-[color:var(--border)] px-2.5 py-1 text-[9px] font-bold text-[color:var(--muted-foreground)]">Last 14 days</span>
      </div>

      <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2">
        {musicEntries.map((entry) => {
          const progress = entry.completed ? 100 : Math.min(100, entry.duration ? entry.currentTime / entry.duration * 100 : 0);
          return (
            <button
              key={`music-${entry.trackId}`}
              type="button"
              onClick={() => {
                playTrack({ id: entry.trackId, title: entry.title, artist: entry.artist, image: entry.image, src: entry.src });
                if (!entry.completed) window.setTimeout(() => seekTo(entry.currentTime), 350);
              }}
              className="group relative flex min-h-[104px] w-[min(82vw,280px)] shrink-0 snap-start items-center gap-3 overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-3 text-left shadow-sm transition active:scale-[0.99]"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[color:var(--surface-hover)]">
                <Image src={entry.image || MUSIC_FALLBACK_IMAGE} alt="" fill sizes="64px" className="object-cover" unoptimized />
                <span className="absolute inset-0 grid place-items-center bg-black/20"><span className="grid h-8 w-8 place-items-center rounded-full bg-white text-slate-950"><Play className="h-3.5 w-3.5 fill-current" /></span></span>
              </div>
              <span className="min-w-0 flex-1 self-stretch py-1">
                <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-[color:var(--muted-foreground)]">{entry.completed ? 'Listen again' : 'Continue listening'}</span>
                <span className="mt-1 block truncate text-xs font-extrabold text-[color:var(--foreground)]">{entry.title}</span>
                <span className="mt-0.5 block truncate text-[10px] text-[color:var(--muted-foreground)]">{entry.artist} · {formatTime(entry.currentTime)}</span>
                <span className="mt-2 block h-1 overflow-hidden rounded-full bg-[color:var(--border)]"><span className="block h-full rounded-full bg-[color:var(--foreground)]" style={{ width: `${progress}%` }} /></span>
              </span>
            </button>
          );
        })}

        {movieEntries.map((entry) => {
          const movie = movieCatalog.find((item) => String(item.id) === String(entry.movieId));
          const progress = entry.completed ? 100 : Math.min(100, entry.duration ? entry.currentTime / entry.duration * 100 : 0);
          return (
            <Link
              key={`movie-${entry.movieId}`}
              href={`/dashboard/movie/${encodeURIComponent(entry.movieId)}`}
              scroll={false}
              className="group relative flex min-h-[104px] w-[min(82vw,280px)] shrink-0 snap-start items-center gap-3 overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-3 shadow-sm transition active:scale-[0.99]"
            >
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[color:var(--surface-hover)]">
                {movie?.image ? <Image src={movie.image} alt="" fill sizes="64px" className="object-cover" unoptimized /> : <Image src={MUSIC_FALLBACK_IMAGE} alt="" fill sizes="64px" className="object-contain p-3" />}
                <span className="absolute inset-0 grid place-items-center bg-black/20"><span className="grid h-8 w-8 place-items-center rounded-full bg-white text-slate-950"><RotateCcw className="h-3.5 w-3.5" /></span></span>
              </span>
              <span className="min-w-0 flex-1 self-stretch py-1">
                <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-[color:var(--muted-foreground)]">{entry.completed ? 'Watch again' : 'Continue watching'}</span>
                <span className="mt-1 block truncate text-xs font-extrabold text-[color:var(--foreground)]">{movie?.title || 'Your movie'}</span>
                <span className="mt-0.5 block truncate text-[10px] text-[color:var(--muted-foreground)]">{entry.completed ? 'Finished recently' : `Resume at ${formatTime(entry.currentTime)}`}</span>
                <span className="mt-2 block h-1 overflow-hidden rounded-full bg-[color:var(--border)]"><span className="block h-full rounded-full bg-[color:var(--foreground)]" style={{ width: `${progress}%` }} /></span>
              </span>
              <ArrowUpRight className="absolute right-2 top-2 h-3.5 w-3.5 text-[color:var(--muted-foreground)] opacity-0 transition group-hover:opacity-100" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
