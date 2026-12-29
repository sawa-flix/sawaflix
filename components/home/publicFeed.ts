// Shared shape + fetch helper for the public, unauthenticated landing-page
// sections (Movies, Trending Reels). Backed by /api/feed/public, which is
// CDN-cached (s-maxage=60) and needs no auth — safe for anonymous visitors.

export interface PublicContentItem {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  content_type?: string | null;
  format?: string | null;
  media_url?: string | null;
  cover_url?: string | null;
  duration?: number | null;
  created_at?: string;
}

export type PublicFeedStatus = 'loading' | 'ready' | 'error';

const isReel = (item: PublicContentItem) =>
  item.format === 'short' || item.category === 'reel' || item.category === 'reels' || (item.duration != null && item.duration <= 60);

export async function fetchPublicFeed(limit = 40): Promise<PublicContentItem[]> {
  const res = await fetch(`/api/feed/public?limit=${limit}`);
  if (!res.ok) throw new Error(`Public feed request failed (${res.status})`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to load content');
  return (json.data || []) as PublicContentItem[];
}

export function splitMoviesAndReels(items: PublicContentItem[]) {
  const reels = items.filter((i) => isReel(i) && i.content_type !== 'audio');
  const movies = items.filter((i) => !isReel(i) && i.content_type !== 'audio');
  return { movies, reels };
}
