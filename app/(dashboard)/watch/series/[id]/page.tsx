'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { ChevronLeft, ListVideo, Pause, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { fetchCollection, fetchCollections, type CollectionDetail, type CollectionSummary, type CollectionVideo } from '@/services/collectionsService';
import { DynamicText } from '@/components/common/DynamicText';
import { CollectionCard } from '@/components/Dashboard/CollectionCard';

const ReactPlayerClient = dynamic(() => import('react-player/lazy'), { ssr: false });

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export default function SeriesDetailPage() {
  const t = useTranslations();
  const router = useRouter();
  const params = useParams();
  const id = String(params?.id || '');

  const [collection, setCollection] = useState<CollectionDetail | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [moreCollections, setMoreCollections] = useState<CollectionSummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    fetchCollection(id).then((data) => {
      if (cancelled) return;
      if (data) {
        setCollection(data);
        setActiveIndex(0);
        setStatus('ready');
      } else {
        setStatus('error');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    fetchCollections().then((data) => {
      if (!cancelled) setMoreCollections(data.filter((c) => c.id !== id));
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[color:var(--border)] border-t-[color:var(--foreground)]" />
      </div>
    );
  }

  if (status === 'error' || !collection) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center px-6">
        <h1 className="text-xl font-bold text-[color:var(--foreground)]">{t('home.collectionNotFound')}</h1>
        <p className="text-sm text-[color:var(--muted-foreground)]">{t('home.collectionNotFoundDescription')}</p>
        <button
          type="button"
          onClick={() => router.push('/')}
          className="mt-2 rounded-full bg-[color:var(--surface-hover)] px-4 py-2 text-sm font-semibold text-[color:var(--foreground)] hover:opacity-80"
        >
          {t('common.close')}
        </button>
      </div>
    );
  }

  const activeVideo: CollectionVideo | undefined = collection.videos[activeIndex];

  return (
    <div className="mx-auto max-w-[1400px] px-2 sm:px-6 lg:px-8 py-4">
      <button
        type="button"
        onClick={() => router.back()}
        className="mb-4 flex items-center gap-2 text-sm font-semibold text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] transition-colors"
      >
        <ChevronLeft size={16} /> {t('common.back')}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
        {/* Player — framed in the same dark sawai texture + gradient used
            behind the onboarding map, as a decorative border/mat. */}
        <div>
          <div className="relative overflow-hidden rounded-2xl bg-[#100d1e] p-2 sm:p-3">
            <Image
              src="/logos_and_pwas/sawai.svg"
              alt=""
              fill
              aria-hidden="true"
              className="pointer-events-none object-cover object-center opacity-45"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(16,13,30,0.94)_0%,rgba(16,13,30,0.82)_54%,rgba(16,13,30,0.55)_100%)]"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#100d1e]/35 via-transparent to-[#100d1e]/75"
              aria-hidden="true"
            />
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
              {activeVideo ? (
                <ReactPlayerClient
                  url={activeVideo.media_url}
                  playing={playing}
                  controls
                  width="100%"
                  height="100%"
                  // metadata-only preload + the poster we now resolve server-side
                  // means something real paints immediately instead of a blank
                  // black box while the stream buffers.
                  config={{
                    file: {
                      attributes: {
                        poster: activeVideo.thumbnail_url || undefined,
                        preload: 'metadata',
                        playsInline: true,
                      },
                    },
                  }}
                  onEnded={() => {
                    if (activeIndex < collection.videos.length - 1) {
                      setActiveIndex(activeIndex + 1);
                      setPlaying(true);
                    } else {
                      setPlaying(false);
                    }
                  }}
                />
              ) : null}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: collection.accentColor }}
              />
              <span className="text-[11px] font-bold uppercase tracking-widest text-[color:var(--muted-foreground)]">
                {collection.theme}
              </span>
            </div>
            <DynamicText
              as="h1"
              className="mt-1 text-xl sm:text-2xl font-black text-[color:var(--foreground)] tracking-tight"
              text={collection.title}
            />
            {collection.description && (
              <p className="mt-2 text-sm text-[color:var(--muted-foreground)] leading-relaxed">
                <DynamicText text={collection.description} />
              </p>
            )}
            {activeVideo && (
              <div className="mt-4 border-t border-[color:var(--border)] pt-4">
                <DynamicText
                  as="h2"
                  className="text-base font-bold text-[color:var(--foreground)]"
                  text={activeVideo.title}
                />
                {activeVideo.description && (
                  <p className="mt-1 text-sm text-[color:var(--muted-foreground)] leading-relaxed">
                    <DynamicText text={activeVideo.description} />
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Up next list */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <ListVideo size={16} className="text-[color:var(--foreground)]" />
            <h3 className="text-sm font-bold text-[color:var(--foreground)]">
              {t('home.upNext')} · {t('common.videoCount', { count: collection.videos.length })}
            </h3>
          </div>
          <div className="flex flex-col gap-2 lg:max-h-[70vh] lg:overflow-y-auto">
            {collection.videos.map((video, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(index);
                    setPlaying(true);
                  }}
                  className={`flex items-center gap-3 rounded-xl p-2 text-left transition-colors ${
                    isActive ? 'bg-[color:var(--surface-hover)]' : 'hover:bg-[color:var(--surface-hover)]/60'
                  }`}
                >
                  <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-[color:var(--surface)]">
                    {video.thumbnail_url ? (
                      <Image src={video.thumbnail_url} alt={video.title} fill unoptimized className="object-cover" />
                    ) : null}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      {isActive && playing ? (
                        <Pause size={16} className="text-white" />
                      ) : (
                        <Play size={16} className="text-white" />
                      )}
                    </div>
                    {video.duration > 0 && (
                      <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[10px] font-bold text-white">
                        {formatDuration(video.duration)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold text-[color:var(--muted-foreground)]">
                      {index + 1}
                    </span>
                    <DynamicText
                      as="p"
                      className={`line-clamp-2 text-sm font-semibold ${
                        isActive ? 'text-[color:var(--foreground)]' : 'text-[color:var(--foreground-secondary)]'
                      }`}
                      text={video.title}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {moreCollections.length > 0 && (
        <section className="mt-10 border-t border-[color:var(--border)] pt-8">
          <h2 className="mb-5 text-lg sm:text-xl font-bold text-[color:var(--foreground)] tracking-tight">
            {t('home.moreCollectionsTitle')}
          </h2>
          <div className="scrollbar-hide overflow-x-auto pb-3">
            <div className="flex min-w-max gap-6 pr-2">
              {moreCollections.map((c) => (
                <CollectionCard key={c.id} collection={c} size="compact" />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
