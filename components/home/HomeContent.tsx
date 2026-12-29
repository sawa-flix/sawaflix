'use client';

import { useEffect, useMemo, useState } from 'react';
import CategoryFilterBar from './CategoryFilterBar';
import MoviesShowcase from './MoviesShowcase';
import TrendingReels from './TrendingReels';
import { fetchPublicFeed, splitMoviesAndReels, PublicContentItem, PublicFeedStatus } from './publicFeed';

export default function HomeContent() {
  const [status, setStatus] = useState<PublicFeedStatus>('loading');
  const [items, setItems] = useState<PublicContentItem[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');

  const load = () => {
    setStatus('loading');
    fetchPublicFeed(60)
      .then((data) => {
        setItems(data);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  };

  useEffect(load, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.category) set.add(item.category.charAt(0).toUpperCase() + item.category.slice(1));
    }
    return Array.from(set).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return items;
    return items.filter((i) => (i.category || '').toLowerCase() === activeCategory.toLowerCase());
  }, [items, activeCategory]);

  const { movies, reels } = splitMoviesAndReels(filteredItems);

  return (
    <>
      {categories.length > 0 && (
        <CategoryFilterBar categories={categories} active={activeCategory} onChange={setActiveCategory} />
      )}
      <MoviesShowcase movies={movies} status={status} onRetry={load} />
      <TrendingReels reels={reels} status={status} onRetry={load} />
    </>
  );
}
