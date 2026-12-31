export interface CollectionSummary {
  id: string;
  title: string;
  description: string | null;
  theme: string;
  accentColor: string;
  coverUrl: string | null;
  itemCount: number;
}

export interface CollectionVideo {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  duration: number;
  media_url: string;
}

export interface CollectionDetail {
  id: string;
  title: string;
  description: string | null;
  theme: string;
  accentColor: string;
  coverUrl: string | null;
  videos: CollectionVideo[];
}

const ADMIN_API_URL =
  process.env.NEXT_PUBLIC_ADMIN_API_URL || process.env.NEXT_PUBLIC_API_URL || 'https://api.sawaflix.com';

/** "SawaFlix Collections" — published playlists from the admin portal. Fails
 * soft (empty array) so a backend hiccup never breaks the home feed. */
export async function fetchCollections(limit = 12): Promise<CollectionSummary[]> {
  try {
    const res = await fetch(`${ADMIN_API_URL}/api/public/playlists?limit=${limit}`, { cache: 'no-store' });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchCollection(id: string): Promise<CollectionDetail | null> {
  try {
    const res = await fetch(`${ADMIN_API_URL}/api/public/playlists/${id}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}
