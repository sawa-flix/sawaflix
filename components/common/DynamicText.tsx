'use client';

import type { ElementType } from 'react';
import { useDynamicTranslation } from '@/hooks/useDynamicTranslation';

interface DynamicTextProps {
  text: string;
  as?: ElementType;
  className?: string;
}

/** Renders backend-sourced text (video titles, descriptions, etc.) translated
 * into the current locale. Each instance is its own component so the
 * translation hook can be called safely inside list items (.map callbacks
 * aren't components and can't call hooks directly). */
export function DynamicText({ text, as: Tag = 'span', className }: DynamicTextProps) {
  const [translated] = useDynamicTranslation([text]);
  return <Tag className={className}>{translated}</Tag>;
}
