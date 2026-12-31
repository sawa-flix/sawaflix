'use client';

import { useEffect, useState } from 'react';
import { Library } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { fetchCollections, type CollectionSummary } from '@/services/collectionsService';
import { CollectionCard } from './CollectionCard';

export default function CollectionsSection() {
  const t = useTranslations();
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty'>('loading');

  useEffect(() => {
    let cancelled = false;
    fetchCollections().then((data) => {
      if (cancelled) return;
      setCollections(data);
      setStatus(data.length > 0 ? 'ready' : 'empty');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === 'empty') return null;

  return (
    <section>
      <div className="flex items-center gap-3 mb-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color:var(--surface-hover)]">
          <Library className="w-5 h-5 text-[color:var(--foreground)]" />
        </div>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[color:var(--foreground)] tracking-tight">
            {t('home.collectionsTitle')}
          </h2>
          <p className="text-[color:var(--muted-foreground)] text-xs sm:text-sm mt-0.5">{t('home.collectionsSubtitle')}</p>
        </div>
      </div>

      <div className="scrollbar-hide overflow-x-auto pb-3">
        <div className="flex min-w-max gap-6 pr-2">
          {status === 'loading'
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-[300px] sm:w-[360px] lg:w-[400px] animate-pulse">
                  <div className="aspect-video rounded-2xl bg-[color:var(--surface-hover)]" />
                  <div className="mt-3 h-5 w-3/4 rounded bg-[color:var(--surface-hover)]" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-[color:var(--surface-hover)]" />
                </div>
              ))
            : collections.map((collection) => <CollectionCard key={collection.id} collection={collection} />)}
        </div>
      </div>
    </section>
  );
}
