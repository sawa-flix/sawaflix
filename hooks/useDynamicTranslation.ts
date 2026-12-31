'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';

// Client-side cache, keyed by `${targetLang}:${originalText}` — shared
// across every component instance for the lifetime of the page, so the
// same video title/description fetched on two cards only ever gets sent
// to the translate API once.
const cache = new Map<string, string>();

/**
 * Translates arbitrary backend-sourced strings (video titles, descriptions,
 * etc. — content next-intl's static dictionaries can't cover) into the
 * current locale via the server-side DeepL proxy at /api/translate.
 * Pass-through, no network call, when the locale is 'en' (the assumed
 * source language of most content). Safe no-op if DEEPL_API_KEY isn't
 * configured server-side — the API route just echoes the originals back.
 */
export function useDynamicTranslation(texts: string[]): string[] {
  const locale = useLocale();
  const [translated, setTranslated] = useState<string[]>(texts);
  const textsKey = texts.join('\u0001');

  useEffect(() => {
    if (locale === 'en' || texts.length === 0) {
      setTranslated(texts);
      return;
    }

    const targetLang = locale.toUpperCase();
    const uncached = texts.filter((text) => text && !cache.has(`${targetLang}:${text}`));

    if (uncached.length === 0) {
      setTranslated(texts.map((text) => cache.get(`${targetLang}:${text}`) ?? text));
      return;
    }

    let cancelled = false;
    fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: uncached, targetLang }),
    })
      .then((res) => res.json())
      .then((data: { translations?: string[] }) => {
        if (cancelled || !Array.isArray(data.translations)) return;
        uncached.forEach((text, i) => cache.set(`${targetLang}:${text}`, data.translations![i] ?? text));
        setTranslated(texts.map((text) => cache.get(`${targetLang}:${text}`) ?? text));
      })
      .catch(() => {
        if (!cancelled) setTranslated(texts);
      });

    return () => {
      cancelled = true;
    };
    // textsKey is the real dependency (texts is a new array identity every render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, textsKey]);

  return translated;
}
