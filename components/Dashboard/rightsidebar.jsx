import React, { useState } from 'react';
import { useVideos } from '@/hooks/useVideos';
import { Loader2, Music, Laugh, Newspaper, Zap, Play, RotateCcw } from 'lucide-react';
import { useMusic } from '@/components/MusicContext';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { stashReelForHandoff } from '@/utils/reels/reelHandoff';
import { fetchCuratedMovies } from '@/components/Movie/movieApi';
import { MovieViewerPresence } from '@/components/Movie/MovieViewerPresence';
import { readMusicProgress, fetchRemoteMusicProgress } from '@/components/Music/musicProgress';
import { readAllMovieProgress, fetchRemoteMovieProgress } from '@/components/Movie/movieProgress';

const TOP_ARTISTS = [
  { id: 'jovi', name: 'Jovi', image: 'https://i.ibb.co/TD26rNtX/jovi-2.png' },
  { id: 'stanley-enow', name: 'Stanley Enow', image: 'https://i.ibb.co/C07Bf5B/stanley.png' },
  { id: 'blanche-bailly', name: 'Blanche Bailly', image: 'https://i.ibb.co/hK7Jq6Z/blanche.jpg' },
  { id: 'tzy-panchak', name: 'Tzy Panchak', image: 'https://i.ibb.co/3s8pM1r/tzy.jpg' }
];

const MUSIC_CARD_THUMB = "https://i.ibb.co/21Dd0zTh/sound.png";

const CATEGORIES = [
  { id: "music",  label: "Music",   icon: Music,     query: "Trending Cameroon Music 2026" },
  { id: "comedy", label: "Comedy",  icon: Laugh,     query: "Cameroon comedy viral 2026" },
  { id: "news",   label: "News",    icon: Newspaper, query: "Cameroon news shorts today" },
  { id: "viral",  label: "Viral",   icon: Zap,       query: "Cameroon viral reels 2026" },
];

const RightSidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState("music");
  const [suggestedMovies, setSuggestedMovies] = useState([]);
  const [moviesLoading, setMoviesLoading] = useState(false);
  const [musicResume, setMusicResume] = useState([]);
  const [movieResume, setMovieResume] = useState([]);
  const [resumeMovieCatalog, setResumeMovieCatalog] = useState([]);

  React.useEffect(() => {
    if (pathname?.includes('/movie')) setActiveCategory("comedy");
    else if (pathname?.includes('/blogs')) setActiveCategory("news");
    else if (pathname?.includes('/music') || pathname?.includes('/artist')) setActiveCategory("music");
    else setActiveCategory("viral");
  }, [pathname]);

  React.useEffect(() => {
    if (!pathname?.includes('/dashboard/movie')) {
      setSuggestedMovies([]);
      return;
    }

    let cancelled = false;
    setMoviesLoading(true);
    fetchCuratedMovies()
      .then((catalog) => {
        if (cancelled) return;
        const currentMovieId = decodeURIComponent(pathname.split('/').pop() || '');
        setSuggestedMovies(
          catalog
            .filter((movie) => movie.mediaKind !== 'episode' && movie.id !== currentMovieId)
            .slice(0, 8)
        );
      })
      .catch(() => {
        if (!cancelled) setSuggestedMovies([]);
      })
      .finally(() => {
        if (!cancelled) setMoviesLoading(false);
      });

    return () => { cancelled = true; };
  }, [pathname]);

  React.useEffect(() => {
    // Show the local (same-device) cache instantly, then reconcile with the
    // server's cross-device history as soon as it loads — server wins once
    // it's back, per the "server data is authoritative" rule.
    const refreshResumeLocal = () => {
      setMusicResume(readMusicProgress().slice(0, 3));
      setMovieResume(readAllMovieProgress().slice(0, 3));
    };
    const refreshResumeRemote = () => {
      fetchRemoteMusicProgress(3).then((items) => setMusicResume(items.slice(0, 3))).catch(() => {});
      fetchRemoteMovieProgress(3).then((items) => setMovieResume(items.slice(0, 3))).catch(() => {});
    };
    refreshResumeLocal();
    refreshResumeRemote();
    window.addEventListener('sawaflix:music-progress-updated', refreshResumeLocal);
    window.addEventListener('sawaflix:movie-progress-updated', refreshResumeLocal);
    return () => {
      window.removeEventListener('sawaflix:music-progress-updated', refreshResumeLocal);
      window.removeEventListener('sawaflix:movie-progress-updated', refreshResumeLocal);
    };
  }, []);

  React.useEffect(() => {
    if (movieResume.length === 0) {
      setResumeMovieCatalog([]);
      return;
    }
    let cancelled = false;
    fetchCuratedMovies()
      .then((catalog) => { if (!cancelled) setResumeMovieCatalog(catalog); })
      .catch(() => { if (!cancelled) setResumeMovieCatalog([]); });
    return () => { cancelled = true; };
  }, [movieResume.length]);

  const currentCategory = CATEGORIES.find(c => c.id === activeCategory);
  const { videos, loading, error } = useVideos(currentCategory.query);
  const { playTrack, seekTo } = useMusic();

  const featuredVideo = videos[0] || null;

  const trendingMusic = featuredVideo ? {
    title: featuredVideo.title,
    image: featuredVideo.thumbnail,
    likes: featuredVideo.likeCount || "2.3K",
    views: featuredVideo.viewCount || "5.4K",
    video: featuredVideo
  } : {
    title: 'Top Trending Music of the Week',
    image: 'https://i.ibb.co/HTg91sqB/Whats-App-Image-2026-03-19-at-7-26-55-AM.jpg',
    likes: "2.3K",
    views: "5.4K",
    video: null
  };

  const aiRecommendations = videos.slice(1, 11);

  const handleItemClick = (videoToPlay, allVideos) => {
    if (!videoToPlay) return;
    if (activeCategory === 'music') {
      playTrack(videoToPlay, allVideos);
    } else {
      // Hand the already-fetched video object to the Reels page directly —
      // it's from a different query than the culture feed Reels loads
      // server-side, so it usually wouldn't be found there by id alone.
      stashReelForHandoff(videoToPlay);
      router.push(`/dashboard/reels?cat=${encodeURIComponent(activeCategory)}&id=${encodeURIComponent(videoToPlay.id)}`);
    }
  };

  return (
    <div className="w-full h-full p-4 flex flex-col bg-[color:var(--background)] overflow-y-auto scrollbar-none border-l border-[color:var(--border)]">


      {/* Trending Section (Hidden in Music Context) */}
      {activeCategory !== 'music' && (
        <>
          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-[14px] font-black uppercase tracking-widest text-[color:var(--muted-foreground)]">Trending</h3>
              <span className="w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse" />
            </div>
            
            {loading && !featuredVideo ? (
              <div className="w-full h-56 rounded-2xl bg-[color:var(--surface)]/20 animate-pulse" />
            ) : (
              <div
                onClick={() => handleItemClick(trendingMusic.video, videos)}
                className="group cursor-pointer rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]/60 p-2 shadow-[0_14px_38px_rgba(0,0,0,0.18)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[color:var(--primary)]/35 hover:shadow-[0_20px_48px_rgba(0,0,0,0.28)]"
              >
                <div className="relative mb-3 h-48 w-full overflow-hidden rounded-xl ring-1 ring-white/10">
                  <Image
                    src={trendingMusic.image}
                    alt="Trending"
                    fill
                    sizes="(max-width: 768px) 100vw, 320px"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    priority
                    unoptimized
                  />
                  <div className="sidebar-feature-fade absolute inset-0" />
                  <div className="absolute bottom-3 left-3 right-3">
                    <span className="sidebar-feature-badge mb-2 inline-flex rounded-md px-2 py-1 text-[9px] font-black uppercase tracking-[0.16em]">Featured in Cameroon</span>
                    <h2 className="sidebar-feature-title line-clamp-2 text-[15px] font-extrabold leading-snug">
                       {trendingMusic.title}
                     </h2>
                  </div>
                </div>
                
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-3 text-[10px] font-bold text-[color:var(--muted-foreground)] uppercase tracking-wider">
                     <span>{trendingMusic.views} views</span>
                     <span>•</span>
                     <span>{trendingMusic.likes} likes</span>
                  </div>
                  <div className="w-8 h-8 bg-[color:var(--surface)]/20 rounded-full flex items-center justify-center group-hover:bg-[color:var(--surface)] group-hover:text-black transition-all">
                     <Zap size={14} className="fill-current" />
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="h-px bg-[color:var(--border)]/40 my-4" />
        </>
      )}

      {/* Top Artists (Only for Music Context) */}
      {activeCategory === 'music' && (
        <>
          <div className="space-y-4 mb-6 mt-2">
            <h3 className="px-2 text-[14px] font-black uppercase tracking-widest text-[color:var(--muted-foreground)]">Top Artists</h3>
            <div className="flex flex-col gap-2 px-2">
              {TOP_ARTISTS.map(artist => (
                 <Link href={`/dashboard/artist/${artist.id}`} key={artist.id} className="flex items-center gap-3 p-2 -mx-2 rounded-xl hover:bg-[color:var(--surface)]/10 transition-all cursor-pointer group">
                   <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-[color:var(--border)] shadow-lg group-hover:scale-105 transition-transform">
                     <img src={artist.image} alt={artist.name} className="w-full h-full object-cover" />
                   </div>
                   <div>
                     <h4 className="text-sm font-bold text-[color:var(--foreground)] group-hover:text-[color:var(--foreground)]/90">{artist.name}</h4>
                     <p className="text-[10px] text-[color:var(--muted-foreground)] uppercase tracking-wider font-bold">Artist</p>
                   </div>
                 </Link>
              ))}
            </div>
          </div>
          <div className="h-px bg-[color:var(--border)]/40 my-4" />
        </>
      )}

      {/* Continue Section */}
      {(musicResume.length > 0 || movieResume.length > 0) && (
        <section className="mb-5 space-y-3">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-[14px] font-black uppercase tracking-widest text-[color:var(--muted-foreground)]">Continue</h3>
            <span className="rounded-full border border-[color:var(--border)] px-2 py-0.5 text-[9px] font-bold text-[color:var(--muted-foreground)]">Just for you</span>
          </div>

          {musicResume.map((entry) => (
            <button
              key={`music-${entry.trackId}`}
              type="button"
              onClick={() => {
                playTrack({ id: entry.trackId, title: entry.title, artist: entry.artist, image: entry.image, src: entry.src });
                if (!entry.completed) window.setTimeout(() => seekTo(entry.currentTime), 350);
              }}
              className="group relative flex w-full gap-3 overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]/55 p-2 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[color:var(--foreground)]/20 hover:shadow-lg"
            >
              <div className="relative h-[62px] w-[62px] shrink-0 overflow-hidden rounded-xl bg-[color:var(--surface-hover)]">
                <Image src={entry.image || MUSIC_CARD_THUMB} alt={entry.title} fill sizes="62px" className="object-cover" unoptimized />
                <div className="absolute inset-0 grid place-items-center bg-black/20"><span className="grid h-8 w-8 place-items-center rounded-full bg-white text-[#100d1e] shadow-lg"><Play className="h-3.5 w-3.5 fill-current" /></span></div>
              </div>
              <div className="min-w-0 flex-1 py-1">
                <p className="mb-1 text-[9px] font-black uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">{entry.completed ? 'Listen again' : 'Continue listening'}</p>
                <p className="truncate text-xs font-extrabold text-[color:var(--foreground)]">{entry.title}</p>
                <p className="mt-1 truncate text-[10px] text-[color:var(--muted-foreground)]">{entry.artist} · {formatResumeTime(entry.currentTime)}</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-[color:var(--border)]"><div className="h-full rounded-full bg-[color:var(--foreground)]" style={{ width: `${Math.min(100, entry.duration ? entry.currentTime / entry.duration * 100 : 0)}%` }} /></div>
              </div>
            </button>
          ))}

          {movieResume.map((entry) => {
            const movie = resumeMovieCatalog.find((item) => String(item.id) === String(entry.movieId));
            const progress = entry.completed ? 100 : Math.min(100, entry.duration ? entry.currentTime / entry.duration * 100 : 0);
            return (
              <Link
                key={`movie-${entry.movieId}`}
                href={`/dashboard/movie/${encodeURIComponent(entry.movieId)}`}
                scroll={false}
                className="group relative flex w-full gap-3 overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]/55 p-2 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[color:var(--foreground)]/20 hover:shadow-lg"
              >
                <div className="relative h-[62px] w-[62px] shrink-0 overflow-hidden rounded-xl bg-[color:var(--surface-hover)]">
                  {movie?.image ? <Image src={movie.image} alt={movie.title || 'Movie'} fill sizes="62px" className="object-cover" unoptimized /> : <Image src="/logos_and_pwas/android-chrome-192x192.png" alt="SawaFlix" fill sizes="62px" className="object-contain p-3" />}
                  <div className="absolute inset-0 grid place-items-center bg-black/20"><span className="grid h-8 w-8 place-items-center rounded-full bg-white text-[#100d1e] shadow-lg"><RotateCcw className="h-3.5 w-3.5" /></span></div>
                </div>
                <div className="min-w-0 flex-1 py-1">
                  <p className="mb-1 text-[9px] font-black uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">{entry.completed ? 'Watch again' : 'Continue watching'}</p>
                  <p className="truncate text-xs font-extrabold text-[color:var(--foreground)]">{movie?.title || 'Your movie'}</p>
                  <p className="mt-1 text-[10px] text-[color:var(--muted-foreground)]">{entry.completed ? 'Finished recently · Play again' : `Resume at ${formatResumeTime(entry.currentTime)}`}</p>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-[color:var(--border)]"><div className="h-full rounded-full bg-[color:var(--foreground)]" style={{ width: `${progress}%` }} /></div>
                </div>
              </Link>
            );
          })}
          <div className="h-px bg-[color:var(--border)]/40" />
        </section>
      )}

      {/* Recommendations / Hit Songs */}
      <div className="space-y-4 mb-6">
        <h3 className="px-2 text-[14px] font-black uppercase tracking-widest text-[color:var(--muted-foreground)]">
          {pathname?.includes('/dashboard/movie') ? 'Suggested movies' : activeCategory === 'music' ? 'Hit Songs' : 'Suggested for you'}
        </h3>
        {pathname?.includes('/dashboard/movie') ? (
          moviesLoading ? (
            <div className="flex flex-col gap-4">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="flex animate-pulse gap-3 px-2">
                  <div className="h-[58px] w-[88px] shrink-0 rounded-lg bg-[color:var(--surface-hover)]" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 w-full rounded bg-[color:var(--surface-hover)]" />
                    <div className="h-2 w-2/3 rounded bg-[color:var(--surface-hover)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : suggestedMovies.length > 0 ? (
            <div className="flex flex-col gap-1">
              {suggestedMovies.map((movie) => (
                <Link
                  key={movie.id}
                  href={`/dashboard/movie/${encodeURIComponent(movie.id)}`}
                  scroll={false}
                  onClick={(event) => {
                    const routeParts = pathname?.split('/').filter(Boolean) || [];
                    const alreadyOnMovieDetails = routeParts[0] === 'dashboard' && routeParts[1] === 'movie' && routeParts.length > 2;
                    if (!alreadyOnMovieDetails) return;
                    event.preventDefault();
                    window.dispatchEvent(new CustomEvent('sawaflix:movie-selection', { detail: { movieId: movie.id } }));
                  }}
                  className="group flex w-full gap-3 rounded-xl border border-transparent p-2 text-left transition-colors hover:border-[color:var(--border)] hover:bg-[color:var(--surface-hover)]"
                >
                  <div className="relative h-[58px] w-[88px] shrink-0 overflow-hidden rounded-lg bg-[color:var(--surface-hover)]">
                    <Image
                      src={movie.image}
                      alt={movie.title}
                      fill
                      sizes="88px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      unoptimized
                    />
                    <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 py-0.5 text-[9px] font-semibold text-white">
                      {movie.duration || 'Movie'}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 py-0.5">
                    <h4 className="mb-1 line-clamp-2 text-xs font-bold leading-tight text-[color:var(--foreground)]">{movie.title}</h4>
                    <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[color:var(--muted-foreground)]">
                      {movie.year} · {movie.genres?.[0] || 'Cameroon cinema'}
                    </p>
                    <MovieViewerPresence movieId={movie.id} mode="display" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="px-2 text-xs text-[color:var(--muted-foreground)]">No movie suggestions are available right now.</p>
          )
        ) : loading ? (
           <div className="flex flex-col gap-4">
             {[1,2,3,4,5,6].map(i => (
               <div key={i} className="flex gap-3 animate-pulse px-2">
                 <div className="w-[100px] h-[56px] bg-[color:var(--surface)]/10 rounded-lg shrink-0" />
                 <div className="flex-1 py-1 space-y-2">
                   <div className="h-3 bg-[color:var(--surface)]/10 rounded w-full" />
                   <div className="h-2 bg-[color:var(--surface)]/10 rounded w-2/3" />
                 </div>
               </div>
             ))}
           </div>
        ) : (
           <div className="flex flex-col gap-1.5">
             {aiRecommendations.map((video) => (
               <SidebarVideoItem
                 key={video.id}
                 video={video}
                 activeCategory={activeCategory}
                 videos={videos}
                 handleItemClick={handleItemClick}
               />
             ))}
           </div>
        )}
      </div>
    </div>
  );
};

const formatResumeTime = (seconds) => {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainder = safe % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    : `${minutes}:${String(remainder).padStart(2, '0')}`;
};

const SidebarVideoItem = ({ video, activeCategory, videos, handleItemClick }) => {
  const initialThumb = activeCategory === 'music' ? MUSIC_CARD_THUMB : (video.thumbnail || (video.id ? `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg` : MUSIC_CARD_THUMB));
  const [imgSrc, setImgSrc] = useState(initialThumb);
  const [isHovering, setIsHovering] = useState(false);

  const previewVideoUrl = video?.videoUrl || video?.embedUrl || video?.media_url || video?.video_url || '';
  const isYouTubePreview = !!previewVideoUrl && (previewVideoUrl.includes('youtube.com') || previewVideoUrl.includes('youtu.be') || video.id?.length === 11);

  React.useEffect(() => {
    setImgSrc(initialThumb);
  }, [initialThumb]);

  return (
    <div
      onClick={() => handleItemClick(video, videos)}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onFocus={() => setIsHovering(true)}
      onBlur={() => setIsHovering(false)}
      className="group relative w-full overflow-hidden rounded-lg border border-transparent bg-[color:var(--surface)]/20 p-0.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[color:var(--border)]/60 hover:bg-[color:var(--surface)]/30 cursor-pointer"
    >
      <div className="relative h-[104px] w-full overflow-hidden rounded-md shadow-sm">
        {isHovering && isYouTubePreview ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&mute=1&controls=0&rel=0&playsinline=1&loop=1&playlist=${encodeURIComponent(video.id)}&modestbranding=1`}
            title={video.title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen={false}
            className="absolute inset-0 h-full w-full border-0 bg-black"
            tabIndex={-1}
            aria-hidden="true"
          />
        ) : isHovering && previewVideoUrl && !isYouTubePreview ? (
          <video
            src={previewVideoUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <Image
            src={imgSrc}
            alt={video.title}
            fill
            sizes="(max-width: 768px) 100vw, 180px"
            className="object-cover transition-transform duration-500 group-hover:scale-110"
            unoptimized
            onError={() => {
              if (imgSrc.includes('maxresdefault.jpg')) {
                setImgSrc(`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`);
              } else if (imgSrc !== MUSIC_CARD_THUMB) {
                setImgSrc(MUSIC_CARD_THUMB);
              }
            }}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        <div className={`absolute inset-x-0 bottom-0 p-1 transition-all duration-200 ${isHovering ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 pointer-events-none'}`}>
          <div className="rounded-md border border-white/10 bg-black/45 p-1 backdrop-blur-sm">
            <h4 className="line-clamp-2 text-[9px] font-black leading-tight text-white">{video.title}</h4>
            <p className="mt-0.5 truncate text-[7px] font-bold uppercase tracking-[0.12em] text-white/75">
              {video.channelTitle || 'Artist'}
            </p>
          </div>
        </div>

        {!isHovering && (
          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20 backdrop-blur-md border border-white/20 shadow-lg">
              <span className="ml-0.5 text-lg text-white">▶</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RightSidebar;
