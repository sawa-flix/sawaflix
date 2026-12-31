'use client'
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { LoaderCircle, Play, ChevronRight, ChevronLeft, Film, Search, TrendingUp, BookOpen, Video as VideoIcon, Heart, MessageCircle, Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DynamicText } from '@/components/common/DynamicText';

import { MOVIES_DATA } from '../Movie/constants';
import { fetchCuratedMovies } from '../Movie/movieApi';
import { prepareWatermarkedVideoSource } from '@/lib/reels/ffmpegWatermark';
import { sanityFetch, urlFor } from '@/lib/sanity/client';
import { getStories, getCategories } from '@/lib/sanity/queries';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthSession } from '@/hooks/useAuthSession';
import { useAuthModal } from '@/contexts/AuthModalContext';
import { useHomeSearchStore } from '@/store/homeSearchStore';
import { stashReelForHandoff } from '@/utils/reels/reelHandoff';
import CultureInfiniteFeed from './CultureInfiniteFeed';
import CollectionsSection from './CollectionsSection';
import type { Video } from '@/types/youtube';

const PILL_TABS = [
  { id: 'all' },
  { id: 'news' },
  { id: 'music' },
  { id: 'comedy' },
  { id: 'tourism' },
  { id: 'heritage' },
  { id: 'culture' },
  { id: 'cinema' },
  { id: 'announcement' }
];

function formatCount(n: string | number | undefined): string {
  if (!n) return '0';
  const num = parseInt(String(n), 10);
  if (isNaN(num)) return '0';
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
  if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
  return String(num);
}

function formatRelativeTime(dateString: string): string {
  if (!dateString) return 'Recently';
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const diffMs = now - then;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

function ReelPreviewCardItem({ reel, activeCategory }: { reel: Video; activeCategory: string }) {
  const initialThumb = reel.thumbnail || (reel.id ? `https://i.ytimg.com/vi/${reel.id}/hqdefault.jpg` : 'https://i.ibb.co/WWhx2c0g/sawaflixmusic-cover.png');
  const [imgSrc, setImgSrc] = useState(initialThumb);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPreviewReady, setIsPreviewReady] = useState(false);
  const nativeVideoRef = useRef<HTMLVideoElement | null>(null);
  const [processedPreviewSrc, setProcessedPreviewSrc] = useState<string | null>(null);
  const triggerPreview = useCallback(() => {
    setIsPreviewReady(false);
    setIsPreviewing(true);
    requestAnimationFrame(() => {
      const video = nativeVideoRef.current;
      if (!video) return;
      video.muted = true;
      video.volume = 0;
      video.currentTime = 0;
      video.play().catch(() => {});
    });
  }, []);
  const stopPreview = useCallback(() => {
    setIsPreviewing(false);
    setIsPreviewReady(false);
    const video = nativeVideoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
  }, []);
  const videoUrl = reel.videoUrl || reel.embedUrl || '';
  const isYouTube = reel.origin ? reel.origin === 'youtube' : reel.id.length === 11;
  const isNative = !isYouTube;
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_API_URL || 'https://adminapi.sawaflix.com';
  let previewSrc = videoUrl && !videoUrl.includes('youtube.com') && !videoUrl.includes('youtu.be')
    ? videoUrl
    : reel.id ? `${adminUrl}/api/admin/upload/stream/${reel.id}` : '';

  if (isNative && (previewSrc.includes('localhost:') || previewSrc.includes('127.0.0.1:'))) {
    try {
      const parsedUrl = new URL(previewSrc);
      previewSrc = `${adminUrl}${parsedUrl.pathname}${parsedUrl.search}`;
    } catch {
      previewSrc = '';
    }
  }

  const canUseHover = (event: React.PointerEvent<HTMLAnchorElement>) => event.pointerType === 'mouse';

  useEffect(() => {
    setImgSrc(initialThumb);
  }, [initialThumb]);

  useEffect(() => {
    let cancelled = false;
    let revocableObjectUrl: string | null = null;

    if (!isPreviewing || !isNative || !previewSrc || !previewSrc.startsWith('http')) return;

    prepareWatermarkedVideoSource(previewSrc)
      .then((source) => {
        if (cancelled) {
          if (source.startsWith('blob:')) URL.revokeObjectURL(source);
          return;
        }
        revocableObjectUrl = source.startsWith('blob:') ? source : null;
        setProcessedPreviewSrc(source);
      })
      .catch(() => setProcessedPreviewSrc(previewSrc));

    return () => {
      cancelled = true;
      if (revocableObjectUrl) URL.revokeObjectURL(revocableObjectUrl);
    };
  }, [isPreviewing, isNative, previewSrc]);

  useEffect(() => {
    if (!isPreviewing || !nativeVideoRef.current) return;

    const videoElement = nativeVideoRef.current;
    videoElement.muted = true;
    videoElement.playsInline = true;
    videoElement.play().catch(() => {
      // Autoplay can be blocked until user interaction; the hover state is the interaction.
    });
  }, [isPreviewing, processedPreviewSrc]);

  return (
    <Link
      key={reel.id}
      href={`/watch/reels?cat=${encodeURIComponent(activeCategory)}&id=${encodeURIComponent(reel.id)}`}
      onClick={() => stashReelForHandoff(reel)}
      onPointerEnter={(event) => { if (canUseHover(event)) triggerPreview(); }}
      onPointerLeave={(event) => { if (canUseHover(event)) stopPreview(); }}
      onPointerCancel={stopPreview}
      onFocus={triggerPreview}
      onBlur={stopPreview}
      className="relative w-[210px] sm:w-[240px] lg:w-[280px] aspect-[9/16] flex-shrink-0 snap-start rounded-xl overflow-hidden cursor-pointer group/card border border-[color:var(--border)] hover:border-[color:var(--primary)] transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
    >
      <Image
        src={imgSrc}
        alt={reel.title || 'Reel'}
        fill
        className="object-cover group-hover/card:scale-105 transition-transform duration-500"
        unoptimized
        onError={() => {
          if (imgSrc.includes('maxresdefault.jpg')) {
            setImgSrc(`https://i.ytimg.com/vi/${reel.id}/hqdefault.jpg`);
          } else if (imgSrc !== 'https://i.ibb.co/WWhx2c0g/sawaflixmusic-cover.png') {
            setImgSrc('https://i.ibb.co/WWhx2c0g/sawaflixmusic-cover.png');
          }
        }}
      />
      {isPreviewing && isNative && previewSrc && (
        <video
          ref={nativeVideoRef}
          src={processedPreviewSrc || previewSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          onLoadedData={() => setIsPreviewReady(true)}
          onCanPlay={() => setIsPreviewReady(true)}
          onError={() => { setIsPreviewing(false); setIsPreviewReady(false); }}
          className={`pointer-events-none absolute inset-0 z-[1] h-full w-full bg-black object-cover transition-opacity duration-200 ${isPreviewReady ? 'opacity-100' : 'opacity-100'}`}
        />
      )}
      {isPreviewing && isYouTube && (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(reel.id)}?autoplay=1&mute=1&controls=0&rel=0&playsinline=1&loop=1&playlist=${encodeURIComponent(reel.id)}&modestbranding=1`}
          title={`Muted preview: ${reel.title || 'Reel'}`}
          allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
          tabIndex={-1}
          aria-hidden="true"
          onLoad={() => setIsPreviewReady(true)}
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full border-0 bg-black opacity-100"
        />
      )}
      {isPreviewing && !isPreviewReady && ((isNative && previewSrc) || isYouTube) && (
        <div role="status" aria-label="Loading video preview" className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center bg-black/15">
          <LoaderCircle className="h-7 w-7 animate-spin text-white drop-shadow-md" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

      {!isPreviewing && <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity duration-300">
        <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20">
          <Play size={24} className="text-white fill-white ml-1" />
        </div>
      </div>}

      <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-1">
        <DynamicText
          as="h3"
          className="text-white text-sm font-bold line-clamp-2 leading-tight drop-shadow-md"
          text={reel.title}
        />
        <p className="text-white/70 text-xs truncate">
          @{reel.channelTitle?.replace(/\s+/g, '_').toLowerCase() || 'sawaflix'}
        </p>
      </div>
    </Link>
  );
}

interface DashboardLandingProps {
  onPlayReel: (video: any) => void;
  reels: any[];
  activeCategory: string;
  onCategoryChange: (category: string) => void;
}

export default function DashboardLanding({ onPlayReel, reels, activeCategory, onCategoryChange }: DashboardLandingProps) {
  const t = useTranslations();
  const router = useRouter();
  const { isAuthenticated } = useAuthSession();
  const { openAuthModal } = useAuthModal();
  const { query: homeSearchQuery, results: homeSearchResults, clear: clearHomeSearch } = useHomeSearchStore();
  const [heroItem, setHeroItem] = useState<{
    id: string;
    type: 'admin_video' | 'blog' | 'movie';
    title: string;
    subtitle?: string;
    image: string;
    badge: string;
    targetUrl: string;
    videoId?: string;
  } | null>(null);
  const [adminVideos, setAdminVideos] = useState<any[]>([]);
  const [curatedMovies, setCuratedMovies] = useState<any[]>([]);
  const [stories, setStories] = useState<any[]>([]);
  const [storyCategories, setStoryCategories] = useState<any[]>([]);
  const [loadingStories, setLoadingStories] = useState(true);
  const [isHeroVideoPlaying, setIsHeroVideoPlaying] = useState(false);
  const [storyStatsMap, setStoryStatsMap] = useState<Record<string, { likesCount: number; viewsCount: number; commentsCount: number }>>({});


  const moviesScrollRef = useRef<HTMLDivElement>(null);
  const longFormScrollRef = useRef<HTMLDivElement>(null);
  const reelsPreviewScrollRef = useRef<HTMLDivElement>(null);
  const topStoriesScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetchCuratedMovies()
      .then((movies) => {
        if (!active) return;
        setCuratedMovies(movies.slice(0, 8));
      })
      .catch(() => {
        if (active) setCuratedMovies([]);
      });

    return () => {
      active = false;
    };
  }, []);

  // Fetch admin uploaded content for the banner pool
  useEffect(() => {
    async function fetchAdminContent() {
      try {
        const adminUrl = process.env.NEXT_PUBLIC_ADMIN_API_URL || process.env.NEXT_PUBLIC_API_URL || 'https://api.sawaflix.com';
        const res = await fetch(`${adminUrl}/api/public/featured`, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json?.data && Array.isArray(json.data) && json.data.length > 0) {
            setAdminVideos(json.data);
            return;
          }
        }
      } catch (e) {}

      // Direct fallback to Supabase contents table
      try {
        const { createClient } = await import('@/utils/supabase/client');
        const supabase = createClient();
        const { data } = await supabase
          .from('contents')
          .select('*')
          .eq('visibility', 'public')
          .order('created_at', { ascending: false })
          .limit(5);

        if (data && data.length > 0) {
          setAdminVideos(data.map((c: any) => ({
            id: c.id,
            type: 'admin_video',
            title: c.title,
            description: c.description,
            image: c.cover_url || c.poster_url || c.banner_url || '',
            badge: 'SawaFlix Original',
            action_url: `/watch/reels?id=${c.id}`
          })));
        }
      } catch (sbErr) {}
    }
    fetchAdminContent();
  }, []);

  // Rotate between editorial covers, featured uploads, and movie posters.
  const heroPool = useMemo(() => {
    const pool: Array<{
      id: string;
      type: 'admin_video' | 'blog' | 'movie';
      title: string;
      subtitle?: string;
      image: string;
      badge: string;
      targetUrl: string;
      videoId?: string;
    }> = [];

    // 1. Admin Uploaded Videos
    adminVideos.forEach((v: any) => {
      const image = v.cover_url || v.poster_url || v.banner_url;
      if (!image || /ytimg\.com|youtube\.com|\/vi\/|hqdefault|mqdefault|sddefault|maxresdefault/i.test(image)) return;
      pool.push({
        id: v.id || v._id,
        type: 'admin_video',
        title: v.title || 'SawaFlix Original',
        subtitle: v.description || 'Watch now exclusively on SawaFlix',
        image,
        badge: 'SawaFlix Original',
        targetUrl: v.action_url || `/watch/reels?id=${v.id || v._id}`
      });
    });

    // 2. Blog Stories from Sanity, using each article's own cover image
    (stories || []).slice(0, 6).forEach((s: any) => {
      if (!s.mainImage?.asset) return;
      let imgUrl = '';
      try {
        if (s.mainImage) imgUrl = urlFor(s.mainImage).width(1200).height(600).url();
      } catch (e) {}

      const sTitle = typeof s.title === 'object' ? (s.title?.en || s.title?.fr || 'Area Tory Story') : (s.title || 'Area Tory Story');
      const sExcerpt = typeof s.excerpt === 'object' ? (s.excerpt?.en || s.excerpt?.fr || 'Read the full cultural story on SawaFlix') : (s.excerpt || 'Read the full cultural story on SawaFlix');

      pool.push({
        id: s._id,
        type: 'blog',
        title: sTitle,
        subtitle: sExcerpt,
        image: imgUrl,
        badge: 'Area Tory Story',
        targetUrl: `/watch/blogs/${s.slug?.current || s._id}`
      });
    });

    // 3. Movies use the real curated movie feed from the movie catalog, with a fallback to the local poster set.
    const movieItems = (curatedMovies.length > 0 ? curatedMovies : MOVIES_DATA)
      .filter((movie: any) => movie.image && !movie.image.includes('/sawa.png'))
      .map((movie: any) => ({
        id: String(movie.id),
        title: movie.title,
        image: movie.image || movie.thumbnail_url,
        subtitle: `${movie.genres?.[0] || 'Cameroonian cinema'} • ${movie.year || 'Now streaming'}`,
        videoId: movie.youtube_video_id || movie.videoId || undefined,
      }));
    const seenMovieImages = new Set<string>();
    movieItems
      .filter((movie: any) => {
        if (seenMovieImages.has(movie.image)) return false;
        seenMovieImages.add(movie.image);
        return true;
      })
      .slice(0, 6)
      .forEach((m: any) => {
      pool.push({
        id: m.id,
        type: 'movie',
        title: m.title,
        subtitle: m.subtitle || 'Cameroonian cinema',
        image: m.image,
        badge: 'Trending movie',
        targetUrl: `/watch/movie/${encodeURIComponent(m.id)}`,
        videoId: m.videoId,
      });
    });

    return pool;
  }, [adminVideos, curatedMovies, stories]);

  // Pick random banner item and rotate every 3 minutes
  useEffect(() => {
    if (heroPool.length === 0) return;
    const getRandomItem = () => heroPool[Math.floor(Math.random() * heroPool.length)];
    setHeroItem(getRandomItem());
    const interval = setInterval(() => {
      setHeroItem(getRandomItem());
    }, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, [heroPool]);

  // Handle banner play/read navigation
  const handleBannerClick = () => {
    if (!heroItem) return;
    if (heroItem.type === 'movie') {
      router.push(heroItem.targetUrl || '/watch/movie');
      return;
    }
    if (!isAuthenticated) {
      const reason = heroItem.type === 'blog' ? 'to read this story' : 'to watch this video';
      openAuthModal(reason);
      return;
    }
    router.push(heroItem.targetUrl);
  };

  // Fetch Sanity Stories using getStories() like StoryGrid does
  useEffect(() => {
    const fetchStories = async () => {
      setLoadingStories(true);
      try {
        const [storiesData, categoriesData] = await Promise.all([
          getStories(),
          getCategories()
        ]);
        if (storiesData) {
          setStories(storiesData);
          const ids = storiesData.map((s: any) => s._id || s.slug?.current).filter(Boolean);
          if (ids.length > 0) {
            fetch('/api/stories/batch-stats', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ storyIds: ids }),
            })
              .then((r) => r.json())
              .then((res) => {
                if (res?.stats) setStoryStatsMap(res.stats);
              })
              .catch(() => {});
          }
        }
        if (categoriesData) setStoryCategories(categoriesData);

      } catch (err) {
        console.error('Failed to fetch stories:', err);
      } finally {
        setLoadingStories(false);
      }
    };
    fetchStories();
  }, []);

  // Filter stories by global activeCategory
  const filteredStories = useMemo(() => {
    if (activeCategory === 'all') return stories;
    return stories.filter((s) => {
      const catTitle = s.category?.title;
      const catTitleStr = typeof catTitle === 'object'
        ? (catTitle?.en || catTitle?.fr || '')
        : (catTitle || '');
      return s.category?.slug?.current === activeCategory || catTitleStr.toLowerCase() === activeCategory;
    });
  }, [stories, activeCategory]);

  const topStoriesByComments = useMemo(
    () => [...filteredStories].sort((first, second) => {
      const firstKey = first._id || first.slug?.current;
      const secondKey = second._id || second.slug?.current;
      const firstComments = storyStatsMap[firstKey]?.commentsCount ?? first.commentsCount ?? 0;
      const secondComments = storyStatsMap[secondKey]?.commentsCount ?? second.commentsCount ?? 0;
      return secondComments - firstComments;
    }),
    [filteredStories, storyStatsMap]
  );

  // Image fallback logic from StoryGrid
  const getImageUrl = (image: any, fallbackIndex: number) => {
    if (image?.asset) {
      return urlFor(image).width(800).height(500).fit('crop').url();
    }
    const fallbacks = [
      "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=2070&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?q=80&w=2070&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1542601906990-b4d3fb852ba3?q=80&w=2070&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1514525253361-bee8718a74a2?q=80&w=1964&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1526218626217-dc65a29bb444?q=80&w=1974&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=2059&auto=format&fit=crop",
    ];
    return fallbacks[fallbackIndex % fallbacks.length];
  };

  const scrollLeft = (ref: React.RefObject<HTMLDivElement | null>) => {
    if (ref.current) ref.current.scrollBy({ left: -300, behavior: 'smooth' });
  };
  const scrollRight = (ref: React.RefObject<HTMLDivElement | null>) => {
    if (ref.current) ref.current.scrollBy({ left: 300, behavior: 'smooth' });
  };



  // Sample of the same feed, shown as a row of vertical reel cards linking
  // into the real Reels page (/watch/reels?id=...) — deep-link support
  // there jumps straight to the tapped video. When a home-page search has
  // results (see store/homeSearchStore.ts), this row shows those instead —
  // picking a card is a search result, still opening into the real Reels
  // page rather than playing in place.
  const reelsPreview = useMemo(
    () => (homeSearchResults.length > 0 ? homeSearchResults : (reels || []).slice(0, 10)),
    [reels, homeSearchResults]
  );

  // Long-form videos (news, comedy, etc.) — filter for non-short content
  const longFormVideos = useMemo(() => {
    return (reels || []).filter((v: any) => {
      const title = (v.title || '').toLowerCase();
      return title.includes('news') || title.includes('comedy') || title.includes('interview')
        || title.includes('documentary') || title.includes('movie') || title.includes('film')
        || title.includes('report') || title.includes('show');
    }).slice(0, 10);
  }, [reels]);

  // Trending news — random subset of stories
  const trendingNews = useMemo(() => {
    if (!stories.length) return [];
    const shuffled = [...stories].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }, [stories]);

  // Deterministic progress values for continue watching (pure function avoids SSR hydration mismatch)
  const progressValues = useMemo(() => {
    return MOVIES_DATA.slice(0, 8).map((_, i) => ((i * 37 + 13) % 60) + 20);
  }, []);

  const reelsRef = useRef<HTMLDivElement>(null);

  // Handle scroll for reels
  const handleScrollToReels = () => {
    reelsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };



  return (
    <div className="w-full pb-12" style={{ zoom: 0.9 }}>
      {/* Navigation Pills — sticky */}
      <div className="sticky top-0 z-40 bg-[color:var(--surface)]/95 backdrop-blur-xl py-3 mb-6 flex items-center gap-3 overflow-x-auto no-scrollbar border-b border-[color:var(--border)] px-2 sm:px-6 lg:px-8">
        {PILL_TABS.slice(0, 1).map((tab, idx) => (
          <button
            key={`${tab.id}-${idx}`}
            onClick={() => onCategoryChange(tab.id)}
            className={`px-5 py-1.5 rounded-full text-sm font-medium tracking-tight transition-all duration-300 flex-shrink-0 ${
              activeCategory === tab.id
                ? 'bg-[color:var(--foreground)] text-[color:var(--background)] border border-[color:var(--foreground)]'
                : 'bg-transparent text-[color:var(--muted-foreground)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--foreground)] border border-[color:var(--border)]'
            }`}
          >
            {t(`tabs.${tab.id === 'all' ? 'forYou' : tab.id}`)}
          </button>
        ))}

        {/* Reels navigates to its own page rather than filtering in-page content. */}
        <Link
          href={`/watch/reels?cat=${encodeURIComponent(activeCategory)}`}
          className="px-5 py-1.5 rounded-full text-sm font-medium tracking-tight transition-all duration-300 flex-shrink-0 bg-transparent text-[color:var(--muted-foreground)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--foreground)] border border-[color:var(--border)]"
        >
          {t('tabs.reels')}
        </Link>

        {PILL_TABS.slice(1).map((tab, idx) => (
          <button
            key={`${tab.id}-${idx}`}
            onClick={() => onCategoryChange(tab.id)}
            className={`px-5 py-1.5 rounded-full text-sm font-medium tracking-tight transition-all duration-300 flex-shrink-0 ${
              activeCategory === tab.id
                ? 'bg-[color:var(--foreground)] text-[color:var(--background)] border border-[color:var(--foreground)]'
                : 'bg-transparent text-[color:var(--muted-foreground)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--foreground)] border border-[color:var(--border)]'
            }`}
          >
            {t(`tabs.${tab.id === 'all' ? 'forYou' : tab.id}`)}
          </button>
        ))}
      </div>

      <div className="px-2 sm:px-6 lg:px-8 flex flex-col gap-10">

        {/* ═══ Dynamic Hero Banner (Featured upload, blog cover, or movie poster) ═══ */}
        {heroItem && (
          <section 
            onClick={handleBannerClick}
            onMouseEnter={() => heroItem.type === 'movie' && setIsHeroVideoPlaying(true)}
            onMouseLeave={() => heroItem.type === 'movie' && setIsHeroVideoPlaying(false)}
            onFocus={() => heroItem.type === 'movie' && setIsHeroVideoPlaying(true)}
            onBlur={() => heroItem.type === 'movie' && setIsHeroVideoPlaying(false)}
            className="relative w-full aspect-[16/9] sm:aspect-[21/9] rounded-2xl sm:rounded-[2rem] overflow-hidden group shadow-2xl border border-[color:var(--border)] bg-[color:var(--surface)] cursor-pointer"
          >
            {heroItem.videoId && heroItem.type === 'movie' && isHeroVideoPlaying && (
              <div className="absolute inset-0 z-10 animate-[fadeIn_300ms_ease-out]">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(heroItem.videoId)}?autoplay=1&mute=1&controls=0&rel=0&playsinline=1&loop=1&playlist=${encodeURIComponent(heroItem.videoId)}`}
                  title={heroItem.title}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  className="h-full w-full border-0 object-cover"
                />
              </div>
            )}
            <Image
              src={heroItem.image}
              alt={heroItem.title}
              fill
              className={`object-cover transition-transform duration-700 ${heroItem.videoId && heroItem.type === 'movie' ? `group-hover:scale-[1.08] ${isHeroVideoPlaying ? 'opacity-20' : 'opacity-100'}` : 'group-hover:scale-[1.03]'}`}
              unoptimized
              priority
              sizes="100vw"
            />
            {/* Dark gradient for high contrast reading */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/40 to-transparent" />

            {/* Top-right item type badge */}
            <div className="absolute top-4 right-4 z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase border bg-white/30 text-black border-white/20">
                {heroItem.badge}
              </span>
            </div>

            {/* Center Play / Read button */}
            <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform duration-500"
              >
                <div className="absolute inset-0 bg-[#CE1126] rounded-full scale-0 group-hover:scale-100 transition-transform duration-500" />
                {heroItem.type === 'blog' ? (
                  <BookOpen size={28} className="text-white relative z-10" />
                ) : (
                  <Play size={32} className="text-white relative z-10 ml-2 fill-current" />
                )}
              </div>
            </div>

            {/* Bottom-left movie title badge — intentionally white over image */}
            <div className="absolute bottom-4 left-4 z-10">
              <DynamicText
                as="span"
                className="px-3 py-1 bg-black/50 backdrop-blur-md rounded-full text-white text-xs font-bold border border-white/10 inline-block"
                text={heroItem.title}
              />
            </div>
          </section>
        )}

        {/* ═══ Reels Preview — links into the real /watch/reels feed, or
            a home-page search's results while one is active ═══ */}
        {reelsPreview.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 relative">
                  <Image src="/logos_and_pwas/loaderLogo.png" alt="" fill sizes="24px" className="object-contain" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-[color:var(--foreground)] tracking-tight">
                  {homeSearchQuery ? t('home.searchResultsFor', { query: homeSearchQuery }) : t('home.reelsSectionTitle')}
                </h2>
              </div>
              <Link href={`/watch/reels?cat=${encodeURIComponent(activeCategory)}`} className="text-[color:var(--primary)] text-sm font-bold hover:opacity-75 transition-opacity">{t('common.viewAll')}</Link>
            </div>

            <div className="relative group/slider">
              <div
                ref={reelsPreviewScrollRef}
                className="flex overflow-x-auto gap-4 snap-x snap-mandatory no-scrollbar pb-4"
              >
                {reelsPreview.map((reel: any) => (
                  <ReelPreviewCardItem
                    key={reel.id}
                    reel={reel}
                    activeCategory={activeCategory}
                  />
                ))}
            </div>

              <button onClick={() => scrollLeft(reelsPreviewScrollRef)} className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-[color:var(--surface)]/90 backdrop-blur-md text-[color:var(--foreground)] rounded-full opacity-0 group-hover/slider:opacity-100 transition-opacity z-10">
                <ChevronLeft size={20} />
              </button>
              <button onClick={() => scrollRight(reelsPreviewScrollRef)} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-[color:var(--surface)]/90 backdrop-blur-md text-[color:var(--foreground)] rounded-full opacity-0 group-hover/slider:opacity-100 transition-opacity z-10">
                <ChevronRight size={20} />
              </button>
            </div>
          </section>
        )}

        {/* ═══ SawaFlix Collections ═══ */}
        <CollectionsSection />

        {/* ═══ Long-Form Videos (News, Comedy, etc.) ═══ */}
        {longFormVideos.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-[#CE1126]" />
                <h2 className="text-xl sm:text-2xl font-bold text-[color:var(--foreground)] tracking-tight">{t('home.newsAndComedy')}</h2>
              </div>
              <button onClick={() => onCategoryChange('news')} className="text-[#CE1126] text-sm font-bold hover:text-red-400 transition-colors">{t('common.viewAll')}</button>
            </div>

            <div className="relative group/slider">
              <div
                ref={longFormScrollRef}
                className="flex overflow-x-auto gap-4 snap-x snap-mandatory no-scrollbar pb-4"
              >
                {longFormVideos.map((video: any) => (
                  <div
                    key={video.id}
                    onClick={() => {
                      if (!isAuthenticated) {
                        openAuthModal('to watch videos');
                        return;
                      }
                      onPlayReel(video);
                    }}
                    className="relative w-[260px] sm:w-[300px] flex-shrink-0 snap-start flex flex-col gap-3 cursor-pointer group/card"
                  >
                    <div className="relative aspect-video rounded-xl overflow-hidden border border-white/5 group-hover/card:border-white/20 transition-colors">
                      <Image
                        src={video.thumbnail || `https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`}
                        alt={video.title}
                        fill
                        className="object-cover group-hover/card:scale-105 transition-transform duration-500"
                        unoptimized
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover/card:bg-black/40 transition-colors" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity duration-300">
                        <div className="w-12 h-12 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20">
                          <Play size={24} className="text-white fill-white ml-1" />
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 px-1">
                      <DynamicText as="h3" className="text-[color:var(--foreground)] text-sm font-bold truncate" text={video.title} />
                      <p className="text-[color:var(--muted-foreground)] text-xs truncate">{video.channelTitle}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => scrollLeft(longFormScrollRef)} className="absolute left-2 top-[40%] -translate-y-1/2 p-2 bg-black/60 backdrop-blur-md text-white rounded-full opacity-0 group-hover/slider:opacity-100 transition-opacity z-10">
                <ChevronLeft size={20} />
              </button>
              <button onClick={() => scrollRight(longFormScrollRef)} className="absolute right-2 top-[40%] -translate-y-1/2 p-2 bg-black/60 backdrop-blur-md text-white rounded-full opacity-0 group-hover/slider:opacity-100 transition-opacity z-10">
                <ChevronRight size={20} />
              </button>
            </div>
          </section>
        )}

        {/* ═══ Top Stories Section ═══ */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-4 gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[color:var(--foreground)] tracking-tight">{t('stories.topStories')}</h2>
              <p className="text-[color:var(--muted-foreground)] text-sm">{t('stories.topStoriesSubtitle')}</p>
            </div>
          </div>

          <div className="relative">
          <div
            ref={topStoriesScrollRef}
            className="flex overflow-x-auto gap-4 snap-x snap-mandatory no-scrollbar pb-5 sm:gap-6"
            aria-label="Top stories, horizontally scrollable"
          >
            {loadingStories ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-[220px] sm:w-[240px] lg:w-[260px] shrink-0 aspect-[3/4] rounded-xl bg-[color:var(--surface)]/70 animate-pulse snap-start" />
              ))
            ) : topStoriesByComments.length > 0 ? (
              topStoriesByComments.slice(0, 8).map((story: any, index: number) => {
                const dateText = formatRelativeTime(story.publishedAt);
                const storyKey = story._id || story.slug?.current;
                const neonStats = storyStatsMap[storyKey];
                const likes = neonStats ? neonStats.likesCount : (story.likes ?? 0);
                const views = neonStats ? neonStats.viewsCount : (story.views ?? 0);
                const comments = neonStats ? neonStats.commentsCount : 0;
                
                return (
                  <div
                    key={story._id}
                    className="relative w-[220px] sm:w-[240px] lg:w-[260px] shrink-0 snap-start group/card cursor-pointer transition-all duration-300"
                  >
                    <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden mb-3 bg-[color:var(--surface)] shadow-lg group-hover/card:shadow-2xl">
                      <div
                        className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover/card:scale-105"
                        style={{ backgroundImage: `url(${getImageUrl(story.mainImage, index)})` }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

                      {/* Category badge */}
                      <div className="absolute top-3 left-3">
                        <span
                          className="px-2 py-0.5 text-white text-[9px] font-bold rounded-md tracking-widest backdrop-blur-md uppercase"
                          style={{ backgroundColor: (story.category?.color || "#555") + "D0" }}
                        >
                          {typeof story.category?.title === 'object'
                            ? (story.category.title?.en || story.category.title?.fr || "Story")
                            : (story.category?.title || "Story")}
                        </span>
                      </div>

                      {/* Read time badge top-right */}
                      <div className="absolute top-3 right-3">
                        <span className="px-2 py-0.5 bg-black/50 text-white/70 text-[9px] font-semibold rounded-md backdrop-blur-md">
                          {story.readTime || "3 min"}
                        </span>
                      </div>
                    </div>

                    <div className="px-1">
                      <h3 className="text-sm lg:text-base font-bold text-[color:var(--foreground)] tracking-tight truncate group-hover/card:text-[color:var(--primary)] transition-colors mb-1">
                        {typeof story.title === 'object'
                          ? (story.title?.en || story.title?.fr || '')
                          : (story.title || '')}
                      </h3>

                      <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--muted-foreground)] gap-2">
                        <span className="truncate">{dateText}</span>
                        <span className="flex shrink-0 items-center gap-1" title="Comments">
                          <MessageCircle className="w-3 h-3" />
                          <span>{formatCount(comments)}</span>
                        </span>
                      </div>

                      {/* Stats Row */}
                      <div className="flex items-center justify-between pt-2 mt-2 border-t border-[color:var(--border)] text-[color:var(--muted-foreground)]">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1.5 transition-colors" title="Likes">
                            <Image
                              src="/logos_and_pwas/like.png"
                              alt="Likes"
                              width={14}
                              height={14}
                              className="w-3.5 h-3.5 object-contain"
                            />
                            <span className="font-mono text-[10px] font-medium text-[color:var(--foreground-secondary)]">{formatCount(likes)}</span>
                          </span>
                        </div>
                        <span className="flex items-center gap-1" title="Views">
                          <Eye className="w-3 h-3" />
                          <span className="font-mono text-[10px] font-medium">{formatCount(views)}</span>
                        </span>
                      </div>

                      {/* Link overlay — triggers NProgress top loader */}
                      {isAuthenticated ? (
                        <Link
                          href={`/watch/blogs/${story.slug?.current || story._id}`}
                          className="absolute inset-0 z-10"
                          aria-label={story.title}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => openAuthModal('to read stories')}
                          className="absolute inset-0 z-10 w-full h-full cursor-pointer opacity-0"
                          aria-label={story.title}
                        />
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full py-10 text-center text-[color:var(--muted-foreground)] bg-[color:var(--surface)]/70 rounded-xl border border-[color:var(--border)]/40 w-full">
                No stories found for this category.
              </div>
            )}
          </div>
          {!loadingStories && topStoriesByComments.length > 1 && (
            <div className="mt-1 flex items-center justify-between gap-4 text-xs text-[color:var(--muted-foreground)]">
              <span className="flex items-center gap-2">
                <span className="h-px w-8 bg-[color:var(--border)]" />
                Swipe or scroll to explore stories
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollLeft(topStoriesScrollRef)}
                  aria-label="Scroll stories left"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--foreground)] transition-colors hover:bg-[color:var(--surface-hover)]"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRight(topStoriesScrollRef)}
                  aria-label="Scroll stories right"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--foreground)] transition-colors hover:bg-[color:var(--surface-hover)]"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
          </div>
        </section>
 
        {/* ═══ Cameroonian Culture Infinite Feed ═══ */}
        <CultureInfiniteFeed
          onPlayVideo={onPlayReel}
          activeCategory={activeCategory}
        />

        {/* ═══ Continue Watching Section ═══ */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Film className="w-5 h-5 text-amber-500" />
              <h2 className="text-xl sm:text-2xl font-bold text-[color:var(--foreground)] tracking-tight">{t('movies.continueWatching')}</h2>
            </div>
            <button onClick={() => onCategoryChange('cinema')} className="text-[#CE1126] text-sm font-bold hover:text-red-400 transition-colors">{t('common.viewAll')}</button>
          </div>

          <div className="relative group/slider">
            <div
              ref={moviesScrollRef}
              className="flex overflow-x-auto gap-4 snap-x snap-mandatory no-scrollbar pb-4"
            >
              {MOVIES_DATA.slice(0, 8).map((movie: any, idx: number) => (
                <div
                  key={movie.id}
                  onClick={() => {
                    if (!isAuthenticated) {
                      openAuthModal('to watch movies');
                      return;
                    }
                    router.push('/watch/movie');
                  }}
                  className="relative w-[260px] sm:w-[300px] flex-shrink-0 snap-start flex flex-col gap-3 cursor-pointer group/card"
                >
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-white/5 group-hover/card:border-white/20 transition-colors">
                    <Image
                      src={movie.image}
                      alt={movie.title}
                      fill
                      className="object-cover group-hover/card:scale-105 transition-transform duration-500"
                      unoptimized
                    />
                    <div className="absolute inset-0 bg-black/20 group-hover/card:bg-black/40 transition-colors" />

                    {/* Red progress bar */}
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                      <div className="h-full bg-[#CE1126]" style={{ width: progressValues[idx] ? `${progressValues[idx]}%` : '0%' }} />
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity duration-300">
                      <div className="w-12 h-12 bg-black/50 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20">
                        <Play size={24} className="text-white fill-white ml-1" />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 px-1">
                    <DynamicText as="h3" className="text-[color:var(--foreground)] text-sm font-bold truncate group-hover/card:text-[color:var(--foreground)]/80 transition-colors" text={movie.title} />
                    <div className="flex items-center gap-2 text-[color:var(--muted-foreground)] text-xs">
                      <span>{movie.genres[0]}</span>
                      <span>•</span>
                      <span>{movie.duration}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button onClick={() => scrollLeft(moviesScrollRef)} className="absolute left-2 top-[40%] -translate-y-1/2 p-2 bg-black/60 backdrop-blur-md text-white rounded-full opacity-0 group-hover/slider:opacity-100 transition-opacity z-10">
              <ChevronLeft size={20} />
            </button>
            <button onClick={() => scrollRight(moviesScrollRef)} className="absolute right-2 top-[40%] -translate-y-1/2 p-2 bg-black/60 backdrop-blur-md text-white rounded-full opacity-0 group-hover/slider:opacity-100 transition-opacity z-10">
              <ChevronRight size={20} />
            </button>
          </div>
        </section>

      </div>
    </div>
  );
}
