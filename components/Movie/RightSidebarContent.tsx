'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Play, Star, Globe, Users, Calendar, Volume2 } from 'lucide-react';
import { MovieEpisodeGuide } from './MovieEpisodeGuide';
import { RightSidebarContentProps } from './types';
import { DynamicText } from '@/components/common/DynamicText';

/**
 * RightSidebarContent Component
 * Desktop-only sidebar showing detailed movie information
 * Features: movie preview, metadata, related movies
 */
export const RightSidebarContent: React.FC<RightSidebarContentProps> = ({
  movie,
  onClose,
  moreMovies,
  onSelectMovie,
  seriesEpisodes,
  detailsHref,
}) => {
  if (!movie) return null;

  return (
    <div className="animate-fadeIn">
      {/* Sidebar Header */}
      <div className="flex justify-between items-center mb-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {movie.mediaKind !== 'movie' && (
            <span className="inline-flex items-center gap-1 rounded border border-[color:var(--border)] bg-[color:var(--surface-hover)] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[color:var(--foreground)]">
              {movie.mediaKind === 'episode' ? `S${String(movie.seasonNumber || 1).padStart(2, '0')} · E${String(movie.episodeNumber || 1).padStart(2, '0')}` : 'Series'}
            </span>
          )}
          <span className="flex items-center gap-1 rounded border border-[#FCD116]/30 bg-[#FCD116]/20 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8A6A00] dark:text-[#FCD116]">
            <Star size={10} fill="currentColor" /> Premium
          </span>
        </div>
        <button
          onClick={onClose}
          className="cursor-pointer text-[color:var(--muted-foreground)] transition-colors hover:text-[color:var(--foreground)]"
          aria-label="Close sidebar"
        >
          ✕
        </button>
      </div>

      {/* Sidebar Preview Player */}
      <div className="relative w-full aspect-video rounded-xl overflow-hidden mb-6 group cursor-pointer border border-white/10 shadow-lg">
        <Image
          src={movie.image}
          alt={movie.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-700"
          unoptimized
        />

        {/* Play Button Overlay */}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <Link
            href={detailsHref}
            className="cursor-pointer bg-[color:var(--foreground)] text-[color:var(--background)] rounded-full p-4 shadow-2xl transform scale-90 group-hover:scale-100 transition-all"
            aria-label={`View details for ${movie.title}`}
          >
            <Play size={24} fill="currentColor" className="ml-1" />
          </Link>
        </div>
      </div>

      {/* Movie Title and Rating */}
      <DynamicText
        as="h2"
        className="text-lg lg:text-xl font-bold text-[color:var(--foreground)] mb-2 line-clamp-2"
        text={movie.title}
      />
      <div className="flex items-center gap-2 mb-4 text-sm">
        <div className="flex items-center gap-1 bg-[#FCD116]/20 text-[#FCD116] px-2 py-1 rounded">
          <Star size={14} fill="currentColor" />
          <span className="font-bold">{movie.rating || 4.5}</span>
        </div>
        <span className="text-[color:var(--muted-foreground)]">•</span>
        <span className="text-[color:var(--muted-foreground)]">{movie.ageRating || '13+'}</span>
      </div>

      {/* Description */}
      <p className="text-xs lg:text-sm text-[color:var(--foreground-secondary)] mb-4 line-clamp-3">
        <DynamicText text={movie.description} />
      </p>

      <MovieEpisodeGuide
        key={`${movie.seriesId || movie.id}-${movie.id}`}
        movie={movie}
        episodes={seriesEpisodes}
        onSelectEpisode={onSelectMovie}
        onPlayEpisode={onSelectMovie}
      />

      {/* Movie Details Grid */}
      <div className="space-y-3 mb-6 pb-6 border-b border-[color:var(--border)]">
        {movie.year && (
          <DetailRow icon={<Calendar size={16} />} label="Year" value={movie.year.toString()} />
        )}
        {movie.duration && (
          <DetailRow icon={<Volume2 size={16} />} label="Duration" value={movie.duration} />
        )}
        {movie.director && (
          <DetailRow icon={<Users size={16} />} label="Director" value={movie.director} />
        )}
        {movie.language && (
          <DetailRow icon={<Globe size={16} />} label="Language" value={movie.language} />
        )}
        {movie.stars && <DetailRow icon={<Star size={16} />} label="Cast" value={movie.stars} />}
      </div>

      {/* Watch Now Button */}
      <Link
        href={detailsHref}
        className="w-full cursor-pointer bg-[color:var(--foreground)] hover:opacity-85 text-[color:var(--background)] font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg mb-6"
      >
        <Play size={18} fill="currentColor" /> Watch Now
      </Link>

      {/* Related Movies Section */}
      <div>
        <h3 className="text-sm font-bold text-[color:var(--foreground)] mb-3 uppercase tracking-wider">
          Similar Movies
        </h3>
        <div className="space-y-2">
          {moreMovies.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMovie(m)}
              className="flex w-full cursor-pointer items-center gap-3 p-2 rounded-lg text-left hover:bg-[color:var(--surface-hover)] transition-colors group"
            >
              <div className="relative w-12 h-16 rounded overflow-hidden flex-shrink-0 bg-[color:var(--surface-hover)]">
                <Image
                  src={m.image}
                  alt={m.title}
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-300"
                  unoptimized
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[color:var(--foreground-secondary)] truncate group-hover:text-[color:var(--foreground)]">
                  <DynamicText text={m.title} />
                </p>
                <p className="text-[10px] text-[color:var(--muted-foreground)]">
                  {m.rating} ★ • {m.year}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * DetailRow Component - Helper for movie details
 */
interface DetailRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

const DetailRow: React.FC<DetailRowProps> = ({ icon, label, value }) => (
  <div className="flex items-start gap-2">
    <div className="text-[color:var(--muted-foreground)] flex-shrink-0 mt-0.5">{icon}</div>
    <div className="min-w-0 flex-1">
      <p className="text-xs text-[color:var(--muted-foreground)]">{label}</p>
      <p className="text-xs font-semibold text-[color:var(--foreground)] truncate">{value}</p>
    </div>

    </div>
);

export default RightSidebarContent;
