import { playbackProgressService } from '@/services/playbackProgressService';

export interface MovieProgressEntry {
  movieId: string;
  currentTime: number;
  duration: number;
  updatedAt: number;
  completed?: boolean;
  title?: string;
  artworkUrl?: string;
}

const STORAGE_KEY = 'sawaflix:movie-progress:v1';
const PROGRESS_EVENT = 'sawaflix:movie-progress-updated';
const MIN_RESUME_SECONDS = 5;
const COMPLETION_BUFFER_SECONDS = 15;
const RECOMMENDATION_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

// The server is the account-wide, cross-device source of truth; localStorage
// here is only a same-device instant-UI cache. Throttle the network write so
// a per-second player progress callback doesn't become a per-second request.
const SERVER_SYNC_INTERVAL_MS = 20_000;
const lastServerSync = new Map<string, number>();

function syncToServer(
  movieId: string,
  currentTime: number,
  duration: number,
  completed: boolean,
  meta?: { title?: string; artworkUrl?: string },
  force = false
): void {
  const last = lastServerSync.get(movieId) || 0;
  if (!force && Date.now() - last < SERVER_SYNC_INTERVAL_MS) return;
  lastServerSync.set(movieId, Date.now());
  void playbackProgressService.save({
    mediaType: 'movie',
    mediaId: movieId,
    positionSeconds: currentTime,
    durationSeconds: duration > 0 ? duration : null,
    title: meta?.title || movieId,
    artworkUrl: meta?.artworkUrl || null,
    completed,
  });
}

function readAll(): Record<string, MovieProgressEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) as Record<string, MovieProgressEntry> : {};
  } catch {
    return {};
  }
}

function notifyProgressChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(PROGRESS_EVENT));
}

export function getMovieProgress(movieId: string): MovieProgressEntry | null {
  const entry = readAll()[movieId];
  return entry && !entry.completed && entry.currentTime >= MIN_RESUME_SECONDS ? entry : null;
}

export function getLastMovieProgress(): MovieProgressEntry | null {
  const entries = Object.values(readAll())
    .filter((entry) => !entry.completed && entry.currentTime >= MIN_RESUME_SECONDS)
    .sort((left, right) => right.updatedAt - left.updatedAt);
  return entries[0] || null;
}

export function saveMovieProgress(
  movieId: string,
  currentTime: number,
  duration: number,
  meta?: { title?: string; artworkUrl?: string },
  forceServerSync = false
): void {
  if (typeof window === 'undefined' || !movieId || !Number.isFinite(currentTime)) return;
  const entries = readAll();
  const completed = duration > 0 && currentTime >= duration - COMPLETION_BUFFER_SECONDS;
  if (currentTime < MIN_RESUME_SECONDS && !completed) {
    delete entries[movieId];
  } else {
    entries[movieId] = {
      movieId,
      currentTime: completed ? duration : currentTime,
      duration,
      updatedAt: Date.now(),
      completed,
      title: meta?.title,
      artworkUrl: meta?.artworkUrl,
    };
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    notifyProgressChanged();
  } catch {
    // Playback continues when storage is unavailable or full.
  }
  if (currentTime >= MIN_RESUME_SECONDS || completed) {
    syncToServer(movieId, completed ? duration : currentTime, duration, completed, meta, forceServerSync);
  }
}

export function clearMovieProgress(movieId: string): void {
  if (typeof window === 'undefined') return;
  const entries = readAll();
  delete entries[movieId];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    notifyProgressChanged();
  } catch {
    // Ignore unavailable storage.
  }
  lastServerSync.delete(movieId);
  void playbackProgressService.deleteItem('movie', movieId);
}

export function markMovieCompleted(movieId: string, duration = 0, meta?: { title?: string; artworkUrl?: string }): void {
  if (typeof window === 'undefined' || !movieId) return;
  const entries = readAll();
  const previous = entries[movieId];
  const finalDuration = duration || previous?.duration || 0;
  syncToServer(movieId, finalDuration || previous?.currentTime || 0, finalDuration, true, meta, true);
  entries[movieId] = {
    movieId,
    currentTime: duration || previous?.duration || previous?.currentTime || 0,
    duration: duration || previous?.duration || 0,
    updatedAt: Date.now(),
    completed: true,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    notifyProgressChanged();
  } catch {
    // Keep playback successful when local storage is unavailable.
  }
}

export const MOVIE_PROGRESS_EVENT = PROGRESS_EVENT;

export function formatMovieTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainder = safeSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    : `${minutes}:${String(remainder).padStart(2, '0')}`;
}

export function readAllMovieProgress(): MovieProgressEntry[] {
  const cutoff = Date.now() - RECOMMENDATION_WINDOW_MS;
  return Object.values(readAll())
    .filter((entry) => entry.currentTime >= MIN_RESUME_SECONDS)
    .filter((entry) => entry.updatedAt >= cutoff)
    .sort((left, right) => right.updatedAt - left.updatedAt);
}

// Server-authoritative "continue watching" — works across devices, unlike
// the same-device-only localStorage cache above. Falls back to the local
// cache (readAllMovieProgress) when signed out or the request fails.
export async function fetchRemoteMovieProgress(limit = 10): Promise<MovieProgressEntry[]> {
  const items = await playbackProgressService.list('movie', limit);
  if (items.length === 0) return readAllMovieProgress();
  return items.map((item) => ({
    movieId: item.mediaId,
    currentTime: item.positionSeconds,
    duration: item.durationSeconds || 0,
    updatedAt: new Date(item.lastPlayedAt).getTime(),
    completed: item.completed,
    title: item.title,
    artworkUrl: item.artworkUrl || undefined,
  }));
}
