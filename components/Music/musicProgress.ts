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

export function saveMusicProgress(track: MusicProgressTrack, currentTime: number, duration: number) {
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
}

export function clearMusicProgress(trackId: string) {
  if (typeof window === 'undefined') return;
  try {
    const remaining = readMusicProgress().filter((entry) => entry.trackId !== trackId);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    window.dispatchEvent(new Event('sawaflix:music-progress-updated'));
  } catch {}
}
