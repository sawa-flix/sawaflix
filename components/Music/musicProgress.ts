import { playbackProgressService } from '@/services/playbackProgressService';

export interface MusicProgressEntry {
  trackId: string;
  currentTime: number;
  duration: number;
  title: string;
  artist: string;
  image: string;
  src: string;
  updatedAt: number;
  completed?: boolean;
}

const STORAGE_KEY = 'sawaflix:music-progress:v1';
const MIN_RESUME_SECONDS = 8;
const COMPLETION_BUFFER_SECONDS = 12;
const RECOMMENDATION_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

// Same throttle rationale as movieProgress.ts — the server is the
// account-wide source of truth, localStorage is a same-device instant cache.
const SERVER_SYNC_INTERVAL_MS = 20_000;
const lastServerSync = new Map<string, number>();

function syncToServer(entry: MusicProgressEntry, force = false): void {
  const last = lastServerSync.get(entry.trackId) || 0;
  if (!force && Date.now() - last < SERVER_SYNC_INTERVAL_MS) return;
  lastServerSync.set(entry.trackId, Date.now());
  void playbackProgressService.save({
    mediaType: 'music',
    mediaId: entry.trackId,
    positionSeconds: entry.currentTime,
    durationSeconds: entry.duration > 0 ? entry.duration : null,
    title: entry.title,
    artist: entry.artist,
    artworkUrl: entry.image || null,
    completed: Boolean(entry.completed),
  });
}

type MusicProgressTrack = {
  id?: string | number;
  src?: string;
  title?: string;
  artist?: string;
  image?: string;
};

export function readMusicProgress(): MusicProgressEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const values = raw ? JSON.parse(raw) as MusicProgressEntry[] : [];
    return values
      .filter((entry) => entry.currentTime >= MIN_RESUME_SECONDS)
      .filter((entry) => Date.now() - entry.updatedAt <= RECOMMENDATION_WINDOW_MS)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveMusicProgress(track: MusicProgressTrack, currentTime: number, duration: number, forceServerSync = false) {
  if (typeof window === 'undefined' || !track) return;
  const entries = readMusicProgress();
  const trackId = String(track.id || track.src || track.title || 'track');
  const completed = duration > 0 && currentTime >= duration - COMPLETION_BUFFER_SECONDS;
  const next: MusicProgressEntry = {
    trackId,
    currentTime: completed ? duration : currentTime,
    duration,
    title: String(track.title || 'Unknown track'),
    artist: String(track.artist || 'Sawa Music'),
    image: String(track.image || '/logos_and_pwas/android-chrome-192x192.png'),
    src: String(track.src || ''),
    updatedAt: Date.now(),
    completed,
  };

  const remaining = entries.filter((entry) => entry.trackId !== trackId);
  if (completed || currentTime >= MIN_RESUME_SECONDS) {
    remaining.unshift(next);
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining.slice(0, 12)));
  window.dispatchEvent(new Event('sawaflix:music-progress-updated'));

  if (completed || currentTime >= MIN_RESUME_SECONDS) {
    syncToServer(next, forceServerSync || completed);
  }
}

export function clearMusicProgress(trackId: string) {
  if (typeof window === 'undefined') return;
  try {
    const remaining = readMusicProgress().filter((entry) => entry.trackId !== trackId);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    window.dispatchEvent(new Event('sawaflix:music-progress-updated'));
  } catch {}
  lastServerSync.delete(trackId);
  void playbackProgressService.deleteItem('music', trackId);
}

// Server-authoritative "continue listening" — see fetchRemoteMovieProgress
// in movieProgress.ts for the same rationale. Falls back to the local cache
// when signed out or the request fails.
export async function fetchRemoteMusicProgress(limit = 12): Promise<MusicProgressEntry[]> {
  const items = await playbackProgressService.list('music', limit);
  if (items.length === 0) return readMusicProgress();
  return items.map((item) => ({
    trackId: item.mediaId,
    currentTime: item.positionSeconds,
    duration: item.durationSeconds || 0,
    title: item.title,
    artist: item.artist || 'Sawa Music',
    image: item.artworkUrl || '/logos_and_pwas/android-chrome-192x192.png',
    src: '',
    updatedAt: new Date(item.lastPlayedAt).getTime(),
    completed: item.completed,
  }));
}
