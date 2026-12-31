'use client';

import { useEffect, useState } from 'react';
import { Library } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { fetchCollections, type CollectionSummary } from '@/services/collectionsService';
import { CollectionCard } from '@/components/Dashboard/CollectionCard';

export default function SeriesIndexPage() {
  const t = useTranslations();
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty'>('loading');

  useEffect(() => {
    let cancelled = false;
    fetchCollections(50).then((data) => {
      if (cancelled) return;
      setCollections(data);
      setStatus(data.length > 0 ? 'ready' : 'empty');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-[1600px] px-3 sm:px-6 lg:px-8 py-6">
      <div className="flex items-center gap-3 mb-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[color:var(--surface-hover)]">
          <Library className="w-6 h-6 text-[color:var(--foreground)]" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[color:var(--foreground)] tracking-tight">
            {t('home.collectionsTitle')}
          </h1>
          <p className="text-[color:var(--muted-foreground)] text-sm mt-0.5">{t('home.collectionsSubtitle')}</p>
        </div>
      </div>

      {status === 'loading' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-video rounded-2xl bg-[color:var(--surface-hover)]" />
              <div className="mt-3 h-5 w-3/4 rounded bg-[color:var(--surface-hover)]" />
              <div className="mt-2 h-3 w-1/2 rounded bg-[color:var(--surface-hover)]" />
            </div>
          ))}
        </div>
      )}

      {status === 'empty' && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-[color:var(--border)] py-20 text-center">
          <Library className="h-10 w-10 text-[color:var(--muted-foreground)]" />
          <p className="text-sm text-[color:var(--muted-foreground)]">
            No collections published yet — check back soon.
          </p>
        </div>
      )}

      {status === 'ready' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {collections.map((collection) => (
            <CollectionCard key={collection.id} collection={collection} fluid />
          ))}
        </div>
      )}
    </div>
  );
}
