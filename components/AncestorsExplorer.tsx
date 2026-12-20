'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Landmark, Mic, MicOff, PhoneOff, Search, Volume2, X } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { createClient } from '@/utils/supabase/client';

type Ancestor = {
  name: string;
  kingdom: string;
  region: 'North West' | 'West' | 'South West' | 'Centre' | 'Littoral';
  era: string;
  summary: string;
};

const ANCESTORS: Ancestor[] = [
  { name: 'Ngonnso', kingdom: 'Nso Kingdom', region: 'North West', era: '14th century', summary: 'A Tikar princess who led her followers from Kimi toward the Bamenda Grassfields and established the Nso dynasty at Kovifem and Kumbo.' },
  { name: 'Nchare Yen', kingdom: 'Bamum Kingdom', region: 'West', era: '14th century', summary: 'Ngonnso’s sibling who migrated southwest from the Tikar lands and founded the Bamum dynasty at Foumban.' },
  { name: 'Mble / Mbombam', kingdom: 'Nditam Chiefdom', region: 'Centre', era: '14th century', summary: 'The third member of the Tikar royal trio who remained near the upper Mbam area to establish the Nditam chiefdom.' },
  { name: 'Nangang', kingdom: 'Kom Kingdom', region: 'North West', era: 'Traditional era', summary: 'A founding leader who guided the Kom people from Bamessi, following the mythical trail of a python to settle at Laikom.' },
  { name: 'Gawolbe', kingdom: 'Bali Chiefdoms', region: 'North West', era: '19th century', summary: 'A Chamba warlord whose followers migrated southward and formed Bali-Nyonga, Bali-Kumbat, and neighboring chiefdoms.' },
  { name: 'Sufu', kingdom: 'Bafut Fondom', region: 'North West', era: 'Traditional era', summary: 'A Tikar migrant leader who settled in the Bafut area and established the royal lineage of the Bafut Fondom.' },
  { name: 'Nafu', kingdom: 'Nkwen Fondom', region: 'North West', era: 'Traditional era', summary: 'Sufu’s brother, who separated after a succession dispute to found neighboring Nkwen village and fondom.' },
  { name: 'Notchwegom', kingdom: 'Bandjoun Kingdom', region: 'West', era: 'Traditional era', summary: 'A Baleng prince who migrated to establish the powerful Bandjoun chiefdom in Cameroon’s West Region.' },
  { name: 'Ewale a Mbedi', kingdom: 'Duala Clans', region: 'Littoral', era: 'Legendary era', summary: 'The legendary patriarch along the Wouri estuary from whom major Duala lineages such as Bell, Akwa, and Deido trace their descent.' },
  { name: 'Ngoe & Sumediang', kingdom: 'Bakossi & Mbo', region: 'South West', era: 'Primordial era', summary: 'The primordial couple of Mount Manengouba revered as founding ancestors of the Bakossi, Mbo, and related clans.' },
];

export default function AncestorsExplorer() {
  const pathname = usePathname();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [signedIn, setSignedIn] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('All');
  const [calling, setCalling] = useState<Ancestor | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.user));
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedIn(Boolean(session?.user));
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const openAncestors = () => setOpen(true);
    window.addEventListener('sawaflix:open-ancestors', openAncestors);
    return () => window.removeEventListener('sawaflix:open-ancestors', openAncestors);
  }, []);

  const regions = ['All', ...Array.from(new Set(ANCESTORS.map((item) => item.region)))];
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ANCESTORS.filter((item) => {
      const matchesRegion = region === 'All' || item.region === region;
      const matchesSearch = !needle || [item.name, item.kingdom, item.summary].some((value) => value.toLowerCase().includes(needle));
      return matchesRegion && matchesSearch;
    });
  }, [query, region]);

  if (!signedIn) return null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Talk with your ancestors"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className={`fixed ${pathname === '/dashboard/sawai' ? 'bottom-40' : 'bottom-24'} right-3 z-[9800] flex h-[min(620px,calc(100dvh-8rem))] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]/95 text-[color:var(--foreground)] shadow-[0_24px_80px_rgba(0,0,0,0.3)] backdrop-blur-2xl sm:right-6 sm:w-[430px]`}
          >
            <header className="flex items-start justify-between gap-4 border-b border-[color:var(--border)] px-5 py-4">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Voices of origin</p>
                <h2 className="mt-1 text-xl font-black text-[color:var(--foreground)]">Talk with your ancestors</h2>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[color:var(--muted-foreground)] transition hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--foreground)]" aria-label="Close ancestor stories"><X className="h-4 w-4" /></button>
            </header>

            <div className="border-b border-[color:var(--border)] p-4">
              <label className="flex h-11 items-center gap-2 rounded-xl border border-[color:var(--input-border)] bg-[color:var(--input-bg)] px-3 focus-within:border-[color:var(--foreground)]/40">
                <Search className="h-4 w-4 text-[color:var(--muted-foreground)]" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search ancestor or kingdom" className="min-w-0 flex-1 bg-transparent text-sm text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--muted-foreground)]" />
              </label>
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                {regions.map((item) => (
                  <button key={item} type="button" onClick={() => setRegion(item)} aria-pressed={region === item} className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${region === item ? 'border-[color:var(--foreground)] bg-[color:var(--foreground)] text-[color:var(--background)]' : 'border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]'}`}>{item}</button>
                ))}
              </div>
            </div>

            <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
              {filtered.map((item) => (
                <article key={item.name} className="rounded-xl border border-[color:var(--border)] bg-[color:var(--background)]/45 p-4 transition hover:bg-[color:var(--surface-hover)]">
                  <div className="flex items-start justify-between gap-3">
                    <div><h3 className="font-black text-[color:var(--foreground)]">{item.name}</h3><p className="mt-0.5 text-xs font-semibold text-[color:var(--muted-foreground)]">{item.kingdom}</p></div>
                    <span className="shrink-0 rounded-full border border-[color:var(--border)] px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-[color:var(--muted-foreground)]">{item.region}</span>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-[color:var(--muted-foreground)]">{item.summary}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">{item.era}</p>
                    <button type="button" onClick={() => { setMuted(false); setCalling(item); }} className="inline-flex h-9 items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--foreground)] px-3 text-[11px] font-black text-[color:var(--background)] transition hover:opacity-85"><Volume2 className="h-3.5 w-3.5" /> Call</button>
                  </div>
                </article>
              ))}
              {filtered.length === 0 && (
                <div className="grid h-48 place-items-center text-center"><div><Landmark className="mx-auto h-7 w-7 text-[color:var(--muted-foreground)]" /><p className="mt-3 text-sm font-bold text-[color:var(--foreground)]">No ancestor found</p><p className="mt-1 text-xs text-[color:var(--muted-foreground)]">Try another name or region.</p></div></div>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {calling && (
          <motion.div role="dialog" aria-modal="true" aria-label={`Calling ${calling.name}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[9900] flex items-end justify-center bg-black/55 backdrop-blur-xl sm:items-center">
            <motion.section initial={{ y: 30, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, scale: 0.98 }} className="relative h-[92dvh] w-full overflow-hidden rounded-t-[28px] border-t border-[color:var(--border)] bg-[color:var(--background)] text-[color:var(--foreground)] sm:h-[680px] sm:max-w-[430px] sm:rounded-3xl sm:border">
              <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 32%, color-mix(in srgb, var(--foreground) 12%, transparent), transparent 38%), linear-gradient(180deg, var(--background), var(--background-secondary), var(--background))' }} />
              <header className="relative z-10 flex items-center justify-between p-5">
                <div><p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[color:var(--muted-foreground)]">Ancestor call</p><p className="mt-1 text-xs text-[color:var(--muted-foreground)]">Connected to {calling.kingdom}</p></div>
                <button type="button" onClick={() => setCalling(null)} className="grid h-9 w-9 place-items-center rounded-full border border-[color:var(--border)] text-[color:var(--muted-foreground)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--foreground)]" aria-label="Close call"><X className="h-4 w-4" /></button>
              </header>

              <div className="relative z-10 flex h-[calc(100%-10rem)] flex-col items-center justify-center px-6">
                <div className="relative h-[310px] w-[260px] sm:h-[360px] sm:w-[300px]">
                  <motion.div animate={{ scale: [1, 1.018, 1] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }} className="absolute inset-0">
                    <Image src="/ngonso_transparent.svg" alt={calling.name} fill priority sizes="300px" className="object-contain object-bottom drop-shadow-[0_28px_38px_rgba(0,0,0,0.45)]" />
                  </motion.div>
                  <motion.span
                    aria-hidden="true"
                    animate={{ scaleY: [0.45, 1, 0.35, 0.8, 0.45], scaleX: [0.8, 1.15, 0.75, 1.1, 0.8] }}
                    transition={{ duration: 0.72, repeat: Infinity, ease: 'easeInOut' }}
                    className={`absolute left-1/2 top-[30%] h-2 w-3 -translate-x-1/2 rounded-[50%] border shadow-[0_0_8px_rgba(0,0,0,0.28)] ${isDark ? 'border-neutral-950 bg-neutral-950' : 'border-neutral-700 bg-neutral-700'}`}
                  />
                  <div className="absolute bottom-3 left-1/2 h-10 w-40 -translate-x-1/2 rounded-[50%] bg-black/35 blur-xl" />
                </div>
                <h3 className="mt-2 text-2xl font-black text-[color:var(--foreground)]">{calling.name}</h3>
                <p className="mt-1 text-xs font-semibold text-[color:var(--muted-foreground)]">{calling.kingdom}</p>
                <div className="mt-5 flex h-7 items-end gap-1" aria-label="Speaking">
                  {[10,18,24,14,20,12].map((height, index) => <motion.span key={index} animate={{ height: [4, height, 7] }} transition={{ duration: 0.8, delay: index * 0.08, repeat: Infinity }} className="w-1 rounded-full bg-[color:var(--foreground)]/70" />)}
                </div>
              </div>

              <div className="absolute inset-x-0 bottom-7 z-10 flex items-center justify-center gap-5">
                <button type="button" onClick={() => setMuted((value) => !value)} aria-label={muted ? 'Unmute microphone' : 'Mute microphone'} className="grid h-14 w-14 place-items-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--foreground)] backdrop-blur-md">{muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}</button>
                <button type="button" onClick={() => setCalling(null)} aria-label="End call" className="grid h-16 w-16 place-items-center rounded-full bg-[color:var(--foreground)] text-[color:var(--background)] shadow-[0_12px_35px_rgba(0,0,0,0.25)]"><PhoneOff className="h-6 w-6" /></button>
                <button type="button" aria-label="Speaker" className="grid h-14 w-14 place-items-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--foreground)] backdrop-blur-md"><Volume2 className="h-5 w-5" /></button>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button type="button" onClick={() => setOpen((current) => !current)} whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} aria-label={open ? 'Close ancestor stories' : 'Talk with your ancestors'} aria-expanded={open} className={`fixed ${pathname === '/dashboard/sawai' ? 'bottom-24' : 'bottom-5'} right-4 z-[9810] flex h-12 items-center gap-2.5 rounded-full border border-[color:var(--border)] bg-[color:var(--surface)]/95 px-4 text-xs font-extrabold text-[color:var(--foreground)] shadow-[0_12px_35px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:right-6`}>
        <span className="grid h-7 w-7 place-items-center rounded-full border border-[color:var(--border)] bg-[color:var(--background)]"><Landmark className="h-3.5 w-3.5" /></span>
        <span className="hidden min-[430px]:inline">Talk with your ancestors</span><span className="min-[430px]:hidden">Ancestors</span>
      </motion.button>
    </>
  );
}
