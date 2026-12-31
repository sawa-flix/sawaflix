'use client';

import { useEffect, useState } from 'react';
import { fetchCollections } from '@/services/collectionsService';
import { countUnwatched } from '@/lib/collections/watchedCollections';

/** Number of published SawaFlix Collections this browser hasn't opened yet
 * — drives the red notification badge on the Series nav item. */
export function useUnwatchedCollectionsCount(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchCollections(50).then((collections) => {
      if (cancelled) return;
      setCount(countUnwatched(collections.map((c) => c.id)));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return count;
}
