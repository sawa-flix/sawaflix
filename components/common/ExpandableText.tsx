'use client';

import { useState } from 'react';
import { useDynamicTranslation } from '@/hooks/useDynamicTranslation';

interface ExpandableTextProps {
  text: string;
  className?: string;
  /** Roughly how many characters fit on two lines before truncating —
   * heuristic, not a layout measurement, but avoids showing a pointless
   * "Read more" on text that already fits. */
  collapseThreshold?: number;
}

/** A DynamicText-equivalent that clamps to 2 lines with a "Read more" /
 * "Show less" toggle — for backend-sourced descriptions that can run long. */
export function ExpandableText({ text, className = '', collapseThreshold = 140 }: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);
  const [translated] = useDynamicTranslation([text]);
  const canCollapse = translated.length > collapseThreshold;

  return (
    <div>
      <p className={`${className} ${!expanded && canCollapse ? 'line-clamp-2' : ''}`}>{translated}</p>
      {canCollapse && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 text-xs font-bold text-[color:var(--foreground)] hover:opacity-70"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
