'use client';

import React from 'react';
import Image from 'next/image';
import { Play, Star, X, Globe, Users, Calendar, Volume2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { MovieEpisodeGuide } from './MovieEpisodeGuide';
import { MovieDetailSheetProps } from './types';
import { DynamicText } from '@/components/common/DynamicText';

/**
 * MovieDetailSheet Component
 * Mobile-only bottom sheet for displaying movie details
 * Features: full-screen mobile view, swipe-down to close
 */
export const MovieDetailSheet: React.FC<MovieDetailSheetProps> = ({
  movie,
  seriesEpisodes,
  onSelectMovie,
  onClose,
  onWatchNow,
}) => {
  const t = useTranslations();
  return (
    <div className="fixed inset-0 z-50 xl:hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        role="button"
        tabIndex={0}
        aria-label="Close details"
      />

      {/* Bottom Sheet */}
      <div className="absolute bottom-0 left-0 right-0 max-h-[86dvh] flex flex-col bg-[color:var(--surface)] border-t border-[color:var(--border)] rounded-t-2xl overflow-hidden shadow-2xl">
        {/* Drag Handle */}
        <div className="flex justify-center pt-3 pb-2 shrink-0">
          <div className="w-12 h-1 bg-[color:var(--muted-foreground)]/30 rounded-full" />
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 cursor-pointer bg-[color:var(--background)]/70 p-2 text-[color:var(--foreground)] transition-colors hover:bg-[color:var(--background)] border border-[color:var(--border)] rounded-full"
          aria-label="Close details"
        >
          <X size={20} />
        </button>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 w-full">
          <div className="px-3 pb-4">
            {/* Movie Image */}
            <div className="relative w-full h-40 sm:h-48 rounded-xl overflow-hidden mb-4 shadow-xl shrink-0">
              <Image
                src={movie.image}
                alt={movie.title}
                fill
                className="object-cover"
                unoptimized
              />
              {/* Play Button */}
              <button
                onClick={() => onWatchNow(movie)}
                className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/40 transition-colors group hover:bg-black/50"
              >
                <div className="bg-[color:var(--foreground)] text-[color:var(--background)] hover:scale-110 rounded-full p-3 shadow-2xl transition-transform">
                  <Play size={28} fill="currentColor" className="ml-1" />
                </div>
              </button>
            </div>

            {/* Title and Rating */}
            <DynamicText as="h2" className="text-xl lg:text-2xl font-bold text-[color:var(--foreground)] mb-2" text={movie.title} />
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center gap-1 bg-[#FCD116]/20 text-[#FCD116] px-3 py-1 rounded-full">
                <Star size={16} fill="currentColor" />
                <span className="font-bold">{movie.rating || 4.5}</span>
              </div>
              <span className="text-[color:var(--muted-foreground)]">•</span>
              <span className="text-[color:var(--muted-foreground)]">{movie.year}</span>
              <span className="text-[color:var(--muted-foreground)]">•</span>
              <span className="bg-[color:var(--surface-hover)] border border-[color:var(--border)] text-[color:var(--foreground)] px-2 py-0.5 rounded text-xs font-semibold">
                {movie.ageRating || '13+'}
              </span>
            </div>

            {/* Description */}
            <p className="text-[color:var(--foreground-secondary)] text-[13px] mb-4 leading-relaxed"><DynamicText text={movie.description} /></p>

            <MovieEpisodeGuide
              key={`${movie.seriesId || movie.id}-${movie.id}`}
              movie={movie}
              episodes={seriesEpisodes}
              onSelectEpisode={onSelectMovie}
              onPlayEpisode={onWatchNow}
            />

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-3 mb-4 pb-4 border-b border-[color:var(--border)]">
              {movie.year && (
                <DetailCell icon={<Calendar size={18} />} label={t('movies.year')} value={movie.year.toString()} />
              )}
              {movie.duration && (
                <DetailCell icon={<Volume2 size={18} />} label={t('movies.duration')} value={movie.duration} />
              )}
              {movie.country && (
                <DetailCell icon={<Globe size={18} />} label={t('movies.country')} value={movie.country} />
              )}
              {movie.ageRating && (
                <DetailCell icon={<Users size={18} />} label={t('movies.rating')} value={movie.ageRating} />
              )}
            </div>

            {/* Additional Details */}
            {(movie.director || movie.writer || movie.language) && (
              <div className="space-y-3 mb-2 pb-2">
                {movie.director && (
                  <div>
                    <p className="text-xs text-[color:var(--muted-foreground)] font-semibold mb-1">{t('movies.director').toUpperCase()}</p>
                    <p className="text-sm text-[color:var(--foreground)]">{movie.director}</p>
                  </div>
                )}
                {movie.writer && (
                  <div>
                    <p className="text-xs text-gray-400 font-semibold mb-1">{t('movies.writer').toUpperCase()}</p>
                    <p className="text-sm text-[color:var(--foreground)]">{movie.writer}</p>
                  </div>
                )}
                {movie.stars && (
                  <div>
                    <p className="text-xs text-gray-400 font-semibold mb-1">{t('movies.cast').toUpperCase()}</p>
                    <p className="text-sm text-[color:var(--foreground)]">{movie.stars}</p>
                  </div>
                )}
                {movie.language && (
                  <div>
                    <p className="text-xs text-gray-400 font-semibold mb-1">{t('movies.language').toUpperCase()}</p>
                    <p className="text-sm text-[color:var(--foreground)]">{movie.language}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Watch Now Button */}
        <div className="w-full p-3 bg-[color:var(--surface)] border-t border-[color:var(--border)] shrink-0 z-20">
          <button
            onClick={() => onWatchNow(movie)}
            className="w-full cursor-pointer bg-[color:var(--foreground)] py-3 font-bold text-[color:var(--background)] transition-all hover:opacity-85 shadow-lg active:scale-95 rounded-lg flex items-center justify-center gap-2"
          >
            <Play size={20} fill="currentColor" /> {t('movies.watchNow')}
          </button>
        </div>

      </div>
    </div>
  );
};

/**
 * DetailCell Component - Helper for detail grid
 */
interface DetailCellProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

const DetailCell: React.FC<DetailCellProps> = ({ icon, label, value }) => (
  <div className="bg-[color:var(--surface-hover)] rounded-lg p-2.5">
    <div className="text-[color:var(--muted-foreground)] mb-1">{icon}</div>
    <p className="text-[11px] text-[color:var(--muted-foreground)] font-semibold">{label}</p>
    <p className="text-[13px] text-[color:var(--foreground)] font-semibold mt-1">{value}</p>
  </div>
);

export default MovieDetailSheet;
