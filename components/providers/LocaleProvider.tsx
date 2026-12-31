'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import type { Locale } from '@/i18n';

type LocaleContextType = {
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

// Keyed dynamic imports (not a template string) so webpack can statically
// analyze and code-split each locale's messages separately.
const messageLoaders: Record<Locale, () => Promise<any>> = {
  en: () => import('@/messages/en.json').then((m) => m.default),
  fr: () => import('@/messages/fr.json').then((m) => m.default),
};

export function LocaleProvider({
  initialLocale,
  initialMessages,
  children,
}: {
  initialLocale: Locale;
  initialMessages: any;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [messages, setMessages] = useState<any>(initialMessages);

  // Swaps messages in client state immediately — no server round-trip, so
  // the UI updates on the same tick instead of waiting on a full RSC
  // refetch (which felt like a page reload to the user).
  const setLocale = useCallback((next: Locale) => {
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000`;
    messageLoaders[next]().then((msgs) => {
      setMessages(msgs);
      setLocaleState(next);
    });
  }, []);

  return (
    <LocaleContext.Provider value={{ setLocale }}>
      <NextIntlClientProvider locale={locale} messages={messages} timeZone="Africa/Douala">
        {children}
      </NextIntlClientProvider>
    </LocaleContext.Provider>
  );
}

export function useLocaleSwitch() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocaleSwitch must be used within LocaleProvider');
  return ctx;
}
