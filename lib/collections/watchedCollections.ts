// Client-only, localStorage-backed "has this user seen this collection"
// tracker for the Series nav badge. No backend table for this yet —
// intentionally simple since it's just a visual "new for you" cue, not
// account-synced watch history (that's playbackProgress.service.ts's job).

const STORAGE_KEY = 'sawaflix_watched_collections';

function readWatchedIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function isCollectionWatched(id: string): boolean {
  return readWatchedIds().has(id);
}

export function markCollectionWatched(id: string): void {
  if (typeof window === 'undefined') return;
  const ids = readWatchedIds();
  if (ids.has(id)) return;
  ids.add(id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Storage full/unavailable — the badge just won't clear, not worth throwing over.
  }
}

export function countUnwatched(ids: string[]): number {
  const watched = readWatchedIds();
  return ids.filter((id) => !watched.has(id)).length;
}
