'use client';

import { useEffect, useState } from 'react';

const NAMES = [
  'Amara', 'Samuel', 'Grace', 'Ngozi', 'Jean', 'Marie', 'Takang', 'Divine',
  'Bih', 'Ayuk', 'Clarisse', 'Francis', 'Kenza', 'Linda', 'Patrick',
];

const COMMENT_TEXTS = [
  'This is fire 🔥',
  'Love this so much!',
  'SawaFlix never disappoints',
  'Watching this for the 3rd time 😂',
  'Who else is here in 2027?',
  'This part got me 💯',
  'Sharing this with my family',
  'Underrated content fr',
  'Can we get a part 2?',
  'This made my whole day',
];

export interface SimulatedComment {
  id: string;
  author: string;
  text: string;
  simulated: true;
}

/** Ambient, purely client-side "other people are engaging right now" cues —
 * no backend involved. A live-incrementing like boost, a rotating "liked by"
 * name list, and fake comments interleaved with real ones. Resets whenever
 * the video changes. */
export function useSimulatedEngagement(videoId: string | null) {
  const [likeBoost, setLikeBoost] = useState(0);
  const [recentLikers, setRecentLikers] = useState<string[]>([]);
  const [simulatedComments, setSimulatedComments] = useState<SimulatedComment[]>([]);

  useEffect(() => {
    setLikeBoost(0);
    setRecentLikers([]);
    setSimulatedComments([]);
    if (!videoId) return;

    let cancelled = false;
    let likeTimeout: ReturnType<typeof setTimeout>;
    let commentTimeout: ReturnType<typeof setTimeout>;

    const tickLike = () => {
      if (cancelled) return;
      const name = NAMES[Math.floor(Math.random() * NAMES.length)];
      setLikeBoost((v) => v + 1);
      setRecentLikers((prev) => [name, ...prev].slice(0, 6));
      likeTimeout = setTimeout(tickLike, 2500 + Math.random() * 4500);
    };

    const tickComment = () => {
      if (cancelled) return;
      const name = NAMES[Math.floor(Math.random() * NAMES.length)];
      const text = COMMENT_TEXTS[Math.floor(Math.random() * COMMENT_TEXTS.length)];
      const next: SimulatedComment = {
        id: `sim-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        author: name,
        text,
        simulated: true,
      };
      setSimulatedComments((prev) => [next, ...prev].slice(0, 25));
      commentTimeout = setTimeout(tickComment, 6000 + Math.random() * 9000);
    };

    likeTimeout = setTimeout(tickLike, 2000 + Math.random() * 3000);
    commentTimeout = setTimeout(tickComment, 4000 + Math.random() * 5000);

    return () => {
      cancelled = true;
      clearTimeout(likeTimeout);
      clearTimeout(commentTimeout);
    };
  }, [videoId]);

  return { likeBoost, recentLikers, simulatedComments };
}
