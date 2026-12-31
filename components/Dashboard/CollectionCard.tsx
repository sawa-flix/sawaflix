'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ListVideo, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CollectionSummary } from '@/services/collectionsService';
import { DynamicText } from '@/components/common/DynamicText';

interface CollectionCardProps {
  collection: CollectionSummary;
  size?: 'default' | 'compact';
}

/** One "SawaFlix Collection" card — layered, accent-tinted stack with a
 * play affordance on hover. Shared between the home feed row and the
 * "More Collections" row on a collection's own detail page. */
export function CollectionCard({ collection, size = 'default' }: CollectionCardProps) {
  const t = useTranslations();
  const width =
    size === 'compact' ? 'w-[260px] sm:w-[300px]' : 'w-[300px] sm:w-[360px] lg:w-[400px]';

  return (
    <Link href={`/watch/series/${collection.id}`} className={`group ${width} flex-shrink-0`}>
      <div className="relative aspect-video transition-transform duration-300 ease-out group-hover:-translate-y-1">
        <div
          className="absolute inset-x-5 -top-3 bottom-3 rounded-2xl opacity-20"
          style={{ backgroundColor: collection.accentColor }}
        />
        <div
          className="absolute inset-x-3 -top-1.5 bottom-1.5 rounded-2xl opacity-45"
          style={{ backgroundColor: collection.accentColor }}
        />
        <div className="absolute inset-x-1.5 -top-0.5 bottom-0.5 rounded-2xl bg-[color:var(--surface-elevated)] border border-[color:var(--border)]" />
        <div className="relative h-full w-full overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] shadow-lg transition-shadow duration-300 group-hover:shadow-2xl">
          {collection.coverUrl ? (
            <Image
              src={collection.coverUrl}
              alt={collection.title}
              fill
              unoptimized
              sizes="(max-width: 640px) 300px, (max-width: 1024px) 360px, 400px"
              className="object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[color:var(--surface-hover)]">
              <ListVideo className="w-10 h-10 text-[color:var(--muted-foreground)]" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

          <div
            className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-sm"
            style={{ backgroundColor: `${collection.accentColor}CC` }}
          >
            {collection.theme}
          </div>

          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 backdrop-blur-xl border border-white/30 scale-75 group-hover:scale-100 transition-transform duration-300">
              <Play size={26} className="text-white fill-white ml-1" />
            </div>
          </div>

          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-black/80 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm">
            <ListVideo size={14} />
            {t('common.videoCount', { count: collection.itemCount })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2.5">
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: collection.accentColor }} />
        <div className="min-w-0">
          <DynamicText
            as="h3"
            className="text-base sm:text-lg font-bold text-[color:var(--foreground)] line-clamp-1 group-hover:text-[color:var(--foreground)]/80 transition-colors"
            text={collection.title}
          />
          {collection.description && (
            <DynamicText
              as="p"
              className="mt-0.5 text-xs sm:text-sm text-[color:var(--muted-foreground)] line-clamp-1"
              text={collection.description}
            />
          )}
        </div>
      </div>
    </Link>
  );
}
