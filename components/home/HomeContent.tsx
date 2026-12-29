'use client';

import { useEffect, useMemo, useState } from 'react';
import CategoryFilterBar from './CategoryFilterBar';
import MoviesShowcase from './MoviesShowcase';
import TrendingReels from './TrendingReels';
import { fetchCuratedMovies } from '@/components/Movie/movieApi';
import type { Movie } from '@/components/Movie';
import { fetchPublicFeed, filterReels, PublicContentItem, PublicFeedStatus } from './publicFeed';

export default function HomeContent() {
  const [status, setStatus] = useState<PublicFeedStatus>('loading');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [reels, setReels] = useState<PublicContentItem[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');

  const load = () => {
    setStatus('loading');
    Promise.all([
      fetchCuratedMovies().catch(() => [] as Movie[]),
      fetchPublicFeed(40).then(filterReels).catch(() => [] as PublicContentItem[]),
    ])
      .then(([movieData, reelData]) => {
        setMovies(movieData);
        setReels(reelData);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const movie of movies) {
      for (const genre of movie.genres || []) set.add(genre);
    }
    return Array.from(set).sort().slice(0, 10);
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movies.filter((m) => {
      const matchesCategory = activeCategory === 'All' || (m.genres || []).some((g) => g.toLowerCase() === activeCategory.toLowerCase());
      const matchesSearch = !q || m.title.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [movies, activeCategory, search]);

  const filteredReels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reels.filter((r) => {
      const matchesCategory = activeCategory === 'All' || (r.category || '').toLowerCase() === activeCategory.toLowerCase();
      const matchesSearch = !q || r.title.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [reels, activeCategory, search]);

  return (
    <>
      <CategoryFilterBar
        categories={categories}
        active={activeCategory}
        onChange={setActiveCategory}
        search={search}
        onSearchChange={setSearch}
      />
      <MoviesShowcase movies={filteredMovies} status={status} onRetry={load} />
      <TrendingReels reels={filteredReels} status={status} onRetry={load} />
    </>
  );
}
