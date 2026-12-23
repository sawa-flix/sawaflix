import { BACKEND_URL } from "@/lib/apiConfig";
import { createClient } from "@/utils/supabase/client";

export type PlaybackMediaType = "movie" | "music";

export interface PlaybackProgressItem {
  mediaType: PlaybackMediaType;
  mediaId: string;
  positionSeconds: number;
  durationSeconds: number | null;
  title: string;
  artist: string | null;
  artworkUrl: string | null;
  completed: boolean;
  lastPlayedAt: string;
}

export interface SavePlaybackProgressInput {
  mediaType: PlaybackMediaType;
  mediaId: string;
  positionSeconds: number;
  durationSeconds: number | null;
  title: string;
  artist?: string | null;
  artworkUrl?: string | null;
  completed?: boolean;
}

async function getAuthHeader(): Promise<Record<string, string> | null> {
  try {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token) {
      return { Authorization: `Bearer ${session.access_token}` };
    }
  } catch {
    // Guest — server-backed resume isn't available without a session.
  }
  return null;
}

// This service is account-wide, cross-device resume history — the server is
// authoritative (per workspace notification/playback rules). Every call is
// best-effort: a logged-out user or a flaky network should never block
// playback, so every method swallows its own errors.
export const playbackProgressService = {
  async list(mediaType?: PlaybackMediaType, limit = 20): Promise<PlaybackProgressItem[]> {
    const authHeader = await getAuthHeader();
    if (!authHeader) return [];
    try {
      const params = new URLSearchParams({ limit: String(limit) });
      if (mediaType) params.set("mediaType", mediaType);
      const res = await fetch(`${BACKEND_URL}/api/playback-progress?${params}`, {
        headers: { ...authHeader },
      });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data.items) ? data.items : [];
    } catch (err) {
      console.warn("[playbackProgressService] list failed:", err);
      return [];
    }
  },

  async save(input: SavePlaybackProgressInput): Promise<void> {
    const authHeader = await getAuthHeader();
    if (!authHeader) return;
    try {
      await fetch(`${BACKEND_URL}/api/playback-progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify(input),
      });
    } catch (err) {
      console.warn("[playbackProgressService] save failed:", err);
    }
  },

  async deleteItem(mediaType: PlaybackMediaType, mediaId: string): Promise<void> {
    const authHeader = await getAuthHeader();
    if (!authHeader) return;
    try {
      await fetch(
        `${BACKEND_URL}/api/playback-progress/${encodeURIComponent(mediaType)}/${encodeURIComponent(mediaId)}`,
        { method: "DELETE", headers: { ...authHeader } }
      );
    } catch (err) {
      console.warn("[playbackProgressService] deleteItem failed:", err);
    }
  },

  async clear(mediaType?: PlaybackMediaType): Promise<void> {
    const authHeader = await getAuthHeader();
    if (!authHeader) return;
    try {
      const params = mediaType ? `?mediaType=${mediaType}` : "";
      await fetch(`${BACKEND_URL}/api/playback-progress${params}`, {
        method: "DELETE",
        headers: { ...authHeader },
      });
    } catch (err) {
      console.warn("[playbackProgressService] clear failed:", err);
    }
  },
};
