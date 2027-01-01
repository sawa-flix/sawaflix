'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ListVideo, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CollectionSummary } from '@/services/collectionsService';
import { DynamicText } from '@/components/common/DynamicText';
import { isCollectionWatched } from '@/lib/collections/watchedCollections';

interface CollectionCardProps {
  collection: CollectionSummary;
  size?: 'default' | 'compact';
  /** Fill the parent (a CSS grid cell) instead of a fixed width — for grid
   * layouts like the /watch/series index page, as opposed to the fixed-width
   * horizontal-scroll rows this card was originally built for. */
  fluid?: boolean;
}

/** One "SawaFlix Collection" card — layered, accent-tinted stack with a
 * play affordance on hover. Shared between the home feed row, the
 * "More Collections" row on a detail page, and the /watch/series grid. */
export function CollectionCard({ collection, size = 'default', fluid = false }: CollectionCardProps) {
  const t = useTranslations();
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    setIsNew(!isCollectionWatched(collection.id));
  }, [collection.id]);

  const width = fluid
    ? 'w-full'
    : size === 'compact'
      ? 'w-[300px] sm:w-[340px]'
      : 'w-[340px] sm:w-[420px] lg:w-[460px] xl:w-[500px]';

  return (
    <Link href={`/watch/series/${collection.id}`} className={`group ${width} ${fluid ? '' : 'flex-shrink-0'}`}>
      <div className="relative aspect-video transition-transform duration-300 ease-out group-hover:-translate-y-1.5">
        <div
          className="absolute inset-x-6 -top-4 bottom-4 rounded-3xl opacity-20 blur-[1px] transition-opacity duration-300 group-hover:opacity-35"
          style={{ backgroundColor: collection.accentColor }}
        />
        <div
          className="absolute inset-x-3.5 -top-2 bottom-2 rounded-3xl opacity-45"
          style={{ backgroundColor: collection.accentColor }}
        />
        <div className="absolute inset-x-2 -top-1 bottom-1 rounded-3xl bg-[color:var(--surface-elevated)] border border-[color:var(--border)]" />
        <div className="relative h-full w-full overflow-hidden rounded-3xl border border-[color:var(--border)] bg-[color:var(--surface)] shadow-lg transition-shadow duration-300 group-hover:shadow-2xl">
          {collection.coverUrl ? (
            <Image
              src={collection.coverUrl}
              alt={collection.title}
              fill
              unoptimized
              sizes="(max-width: 640px) 340px, (max-width: 1024px) 420px, 500px"
              className="object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[color:var(--surface-hover)]">
              <ListVideo className="w-12 h-12 text-[color:var(--muted-foreground)]" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/10" />

          <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
            <span
              className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-sm"
              style={{ backgroundColor: `${collection.accentColor}CC` }}
            >
              {collection.theme}
            </span>
            {isNew && (
              <span className="flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                {t('common.new')}
              </span>
            )}
          </div>

          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur-xl border border-white/30 scale-75 group-hover:scale-100 transition-transform duration-300">
              <Play size={28} className="text-white fill-white ml-1" />
            </div>
          </div>

          <div className="absolute bottom-3.5 right-3.5 flex items-center gap-1.5 rounded-lg bg-black/80 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm">
            <ListVideo size={14} />
            {t('common.videoCount', { count: collection.itemCount })}
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex items-start gap-2.5">
        <div className="relative mt-0.5 h-5 w-5 shrink-0 overflow-hidden rounded-full">
          <Image src="/logos_and_pwas/android-chrome-192x192.png" alt="SawaFlix" fill className="object-contain" />
        </div>
        <div className="min-w-0">
          <DynamicText
            as="h3"
            className="text-lg sm:text-xl font-bold text-[color:var(--foreground)] line-clamp-1 group-hover:text-[color:var(--foreground)]/80 transition-colors"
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
