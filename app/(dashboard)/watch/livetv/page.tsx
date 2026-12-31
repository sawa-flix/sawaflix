'use client';

import React, { useState, useMemo } from 'react';
import { ArrowUpRight, Radio, Search, Tv } from 'lucide-react';
import Image from 'next/image';

interface TVStation {
  id: string;
  channelNumber: number;
  name: string;
  callSign: string;
  slogan: string;
  category: 'National & News' | 'Entertainment & Music' | 'Sports' | 'Regional & Culture' | 'Anglophone';
  city: string;
  language: string;
  frequency: string;
  viewers: number;
  logoUrl?: string;
  officialLiveUrl?: string;
  currentShow: {
    title: string;
    genre: string;
    startTime: string;
    endTime: string;
  };
  posterBg: string;
}

const LIVE_TV_BANNER = "https://i.ibb.co/cSb3xbY8/Chat-GPT-Image-Sep-4-2026-11-43-12-PM.png";

// Channel guide metadata; only verified official web players are linked below.
const CAMEROON_TV_STATIONS: TVStation[] = [
  {
    id: 'crtv-news',
    channelNumber: 1,
    name: 'CRTV News',
    callSign: 'CRTV Information 24/7',
    slogan: 'L information en continu',
    category: 'National & News',
    city: 'Yaounde (Mballa II)',
    language: 'Bilingual (Francais / English)',
    frequency: 'Canal+ 305 • TNT Ch 2',
    viewers: 34500,
    officialLiveUrl: 'https://crtv.cm/live/crtv-news',
    logoUrl: 'https://i.ibb.co/27tHg09j/images-7-removebg-preview.png',
    currentShow: {
      title: 'The Debate: Cameroon Geopolitics',
      genre: 'News Analysis',
      startTime: '11:00',
      endTime: '12:00',
    },
    posterBg: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'canal2-international',
    channelNumber: 2,
    name: 'Canal 2 International',
    callSign: 'Canal 2 International',
    slogan: 'Toujours plus pres de vous',
    category: 'Entertainment & Music',
    city: 'Douala (Akwa)',
    language: 'Francais & English',
    frequency: 'Canal+ 302 • Startimes Ch 105',
    viewers: 42800,
    logoUrl: 'https://i.ibb.co/Zz5rp35J/canal2-logo-removebg-preview.png',
    currentShow: {
      title: 'Jambo Television',
      genre: 'Entertainment & Variety',
      startTime: '10:30',
      endTime: '12:30',
    },
    posterBg: 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'equinoxe-tv',
    channelNumber: 3,
    name: 'Equinoxe TV',
    callSign: 'Equinoxe Television',
    slogan: 'Au-dela de l image, nous rendons compte',
    category: 'National & News',
    city: 'Douala (Carrefour de l Air)',
    language: 'Francais & English',
    frequency: 'Canal+ 303 • SES 4',
    viewers: 39600,
    logoUrl: 'https://i.ibb.co/fY4JqbfB/images-9-removebg-preview.png',
    currentShow: {
      title: 'Droit de Reponse',
      genre: 'Political Debate',
      startTime: '10:00',
      endTime: '12:00',
    },
    posterBg: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'my-media-prime',
    channelNumber: 4,
    name: 'My Media Prime',
    callSign: 'My Media Prime (MMP TV)',
    slogan: 'L information au premier plan',
    category: 'National & News',
    city: 'Douala / Yaounde',
    language: 'Francais & English',
    frequency: 'Canal+ 316 • TNT Ch 8',
    viewers: 24200,
    logoUrl: 'https://i.ibb.co/q3H7zTLq/mymdiaprime-removebg-preview.png',
    currentShow: {
      title: 'MMP Matin - Le Grand Debat',
      genre: 'Morning News & Analysis',
      startTime: '09:30',
      endTime: '11:45',
    },
    posterBg: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'crtv',
    channelNumber: 5,
    name: 'CRTV',
    callSign: 'Cameroon Radio Television',
    slogan: 'Au coeur de la nation',
    category: 'National & News',
    city: 'Yaounde (Mballa II)',
    language: 'Bilingual (Francais / English)',
    frequency: 'Canal+ 301 • TNT Ch 1',
    viewers: 36100,
    officialLiveUrl: 'https://crtv.cm/live/crtv',
    logoUrl: 'https://i.ibb.co/27tHg09j/images-7-removebg-preview.png',
    currentShow: {
      title: 'Cameroon Feeling',
      genre: 'Culture & Talk Show',
      startTime: '10:00',
      endTime: '11:45',
    },
    posterBg: 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'crtv-sports',
    channelNumber: 6,
    name: 'CRTV Sports',
    callSign: 'CRTV Sports & Entertainment',
    slogan: 'La passion du sport camerounais',
    category: 'Sports',
    city: 'Yaounde',
    language: 'Bilingual',
    frequency: 'Canal+ 306 • TNT Ch 3',
    viewers: 28400,
    officialLiveUrl: 'https://crtv.cm/live/crtv-sport',
    logoUrl: 'https://i.ibb.co/27tHg09j/images-7-removebg-preview.png',
    currentShow: {
      title: 'Elite One Live Match',
      genre: 'Live Sports',
      startTime: '10:30',
      endTime: '12:30',
    },
    posterBg: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'balafon-tv',
    channelNumber: 7,
    name: 'Balafon TV',
    callSign: 'Groupe Balafon Television',
    slogan: 'La tele qui vous ressemble',
    category: 'Entertainment & Music',
    city: 'Douala',
    language: 'Francais',
    frequency: 'Canal+ 309 • TNT Ch 12',
    viewers: 23800,
    currentShow: {
      title: 'Sacre Matin TV',
      genre: 'Entertainment Talk',
      startTime: '09:00',
      endTime: '11:30',
    },
    posterBg: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'stv',
    channelNumber: 8,
    name: 'STV',
    callSign: 'Spectrum Television',
    slogan: 'Your window to the world',
    category: 'Entertainment & Music',
    city: 'Douala (Bali)',
    language: 'Bilingual (Francais / English)',
    frequency: 'Canal+ 304 • Eutelsat',
    viewers: 22600,
    currentShow: {
      title: 'Cartes sur Table',
      genre: 'Political Talk',
      startTime: '10:00',
      endTime: '12:00',
    },
    posterBg: 'https://images.unsplash.com/photo-1518173946687-a4c8a383392e?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'vision4',
    channelNumber: 9,
    name: 'Vision 4',
    callSign: 'Vision 4 Television',
    slogan: 'La television africaine par excellence',
    category: 'National & News',
    city: 'Yaounde (Nsam)',
    language: 'Francais',
    frequency: 'Canal+ 307 • SES 4',
    viewers: 31200,
    currentShow: {
      title: 'Tour d Horizon',
      genre: 'Debate & News',
      startTime: '10:30',
      endTime: '12:00',
    },
    posterBg: 'https://images.unsplash.com/photo-1526470608268-f674ce90ebd4?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'canal2-english',
    channelNumber: 10,
    name: 'Canal 2 English',
    callSign: 'Canal 2 International English',
    slogan: 'Giving voice to our community',
    category: 'Anglophone',
    city: 'Douala / Bamenda / Buea',
    language: 'English',
    frequency: 'Canal+ 311 • TNT Ch 7',
    viewers: 17800,
    logoUrl: 'https://i.ibb.co/Zz5rp35J/canal2-logo-removebg-preview.png',
    currentShow: {
      title: 'The Breakfast Show',
      genre: 'Morning English Magazine',
      startTime: '09:30',
      endTime: '11:30',
    },
    posterBg: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'canal2-movies',
    channelNumber: 11,
    name: 'Canal 2 Movies',
    callSign: 'Canal 2 Cinema & Fictions',
    slogan: 'Le meilleur du 7eme art africain',
    category: 'Entertainment & Music',
    city: 'Douala',
    language: 'Francais',
    frequency: 'Canal+ 312',
    viewers: 28900,
    logoUrl: 'https://i.ibb.co/Zz5rp35J/canal2-logo-removebg-preview.png',
    currentShow: {
      title: 'Serie Culte: Madame... Monsieur',
      genre: 'Drama Series',
      startTime: '10:00',
      endTime: '11:45',
    },
    posterBg: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'dash-tv',
    channelNumber: 12,
    name: 'Dash TV',
    callSign: 'Dash Media Television',
    slogan: 'Live the Dream, Experience Dash',
    category: 'Entertainment & Music',
    city: 'Douala (Bonanjo)',
    language: 'Bilingual',
    frequency: 'Canal+ 310 • Web Live',
    viewers: 16400,
    currentShow: {
      title: 'Dash Urban Spotlight',
      genre: 'Youth & Tech',
      startTime: '10:15',
      endTime: '12:00',
    },
    posterBg: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'dbs-tv',
    channelNumber: 13,
    name: 'DBS TV',
    callSign: 'Douala Broadcasting System',
    slogan: 'La voix des berges du Wouri',
    category: 'Regional & Culture',
    city: 'Douala (Deido)',
    language: 'Francais & Duala',
    frequency: 'TNT Ch 9 • Canal+ 315',
    viewers: 14800,
    currentShow: {
      title: 'Culture & Rythmes du Littoral',
      genre: 'Coastal Traditions',
      startTime: '10:00',
      endTime: '11:30',
    },
    posterBg: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'ltm-tv',
    channelNumber: 14,
    name: 'LTM TV',
    callSign: 'Love Television & Media',
    slogan: 'La television au coeur de l humain',
    category: 'Regional & Culture',
    city: 'Douala',
    language: 'Francais',
    frequency: 'Canal+ 314 • TNT Ch 11',
    viewers: 14200,
    currentShow: {
      title: 'Matin Bonheur',
      genre: 'Lifestyle & Community',
      startTime: '09:30',
      endTime: '11:30',
    },
    posterBg: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'afrique-media',
    channelNumber: 15,
    name: 'Afrique Media',
    callSign: 'Afrique Media Television',
    slogan: 'Le premier media panafricain d information',
    category: 'National & News',
    city: 'Douala & Yaounde',
    language: 'Francais',
    frequency: 'Canal+ 308 • Eutelsat',
    viewers: 34800,
    currentShow: {
      title: 'Le Debat Panafricain',
      genre: 'Geopolitics',
      startTime: '10:30',
      endTime: '12:30',
    },
    posterBg: 'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?q=80&w=1200&auto=format&fit=crop'
  }
];

const CATEGORIES = [
  'All',
  'National & News',
  'Entertainment & Music',
  'Sports',
  'Regional & Culture',
  'Anglophone'
] as const;

const CAMEROON_RADIO_STATIONS = [
  {
    id: 'poste-nationale',
    name: 'Poste National',
    callSign: 'CRTV Radio',
    description: 'CRTV national radio service',
    officialUrl: 'https://crtv.cm/radio/poste-nationale',
  },
  {
    id: 'suellaba-fm',
    name: 'Suellaba FM',
    callSign: 'CRTV Radio',
    description: 'CRTV FM station',
    officialUrl: 'https://crtv.cm/radio/suellaba-fm',
  },
  {
    id: 'crtv237webradio',
    name: 'CRTV237 Webradio',
    callSign: 'CRTV Radio',
    description: 'CRTV online radio service',
    officialUrl: 'https://crtv.cm/radio/crtv237webradio',
  },
  {
    id: 'mount-cameroon-fm',
    name: 'Mount Cameroon FM',
    callSign: 'CRTV Radio',
    description: 'CRTV FM station',
    officialUrl: 'https://crtv.cm/radio/mont-cameroon-fm',
  },
];

export default function LiveTVPage() {
  const [activeMode, setActiveMode] = useState<'tv' | 'radio'>('tv');
  const [activeTab, setActiveTab] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filter stations based on selected tab and search query
  const filteredStations = useMemo(() => {
    return CAMEROON_TV_STATIONS.filter((station) => {
      const matchesTab =
        activeTab === 'All' || station.category === activeTab;
      const matchesSearch =
        searchQuery.trim() === '' ||
        station.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        station.callSign.toLowerCase().includes(searchQuery.toLowerCase()) ||
        station.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        station.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [activeTab, searchQuery]);

  const filteredRadioStations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return CAMEROON_RADIO_STATIONS;
    return CAMEROON_RADIO_STATIONS.filter((station) =>
      `${station.name} ${station.callSign} ${station.description}`.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  return (
    <div className="min-h-screen text-[color:var(--foreground)] pb-32 bg-[color:var(--background)]">
      {/* Broadcaster directory header */}
      <div className="relative mb-7 w-full overflow-hidden rounded-lg border border-[color:var(--border)] bg-[color:var(--background-secondary)] shadow-sm">
        <div className="relative aspect-[21/9] sm:aspect-[24/8] md:aspect-[24/7] min-h-[200px] sm:min-h-[250px] w-full">
          <Image
            src={LIVE_TV_BANNER}
            alt="SawaFlix Live TV"
            fill
            className="object-cover object-center opacity-35 brightness-110 saturate-75 dark:opacity-60 dark:brightness-75 dark:saturate-100"
            priority
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[color:var(--background)]/95 via-[color:var(--background)]/75 to-[color:var(--background)]/25 dark:from-[#0B0E14]/95 dark:via-[#0B0E14]/70 dark:to-[#0B0E14]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[color:var(--background)]/70 via-transparent to-[color:var(--background)]/10 dark:from-[#0B0E14]/70 dark:via-transparent dark:to-black/20" />

          {/* Banner Content */}
          <div className="absolute inset-0 z-10 flex flex-col justify-between p-5 sm:p-8 md:p-10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--surface)]/90 px-3 py-1.5 text-[10px] font-bold uppercase text-[color:var(--foreground)] shadow-sm sm:text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                Broadcaster directory
              </span>
              <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--surface)]/80 px-3 py-1.5 text-[10px] font-medium text-[color:var(--muted-foreground)] backdrop-blur sm:text-xs">
                {CAMEROON_TV_STATIONS.length} TV listings <span aria-hidden="true">·</span> {CAMEROON_RADIO_STATIONS.length} radio stations
              </span>
            </div>

            <div className="max-w-2xl">
              <h1 className="text-2xl font-extrabold leading-tight text-[color:var(--foreground)] sm:text-4xl">
                Cameroon TV & Radio
              </h1>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-[color:var(--foreground-secondary)] sm:text-sm">
                Explore broadcasters across Cameroon. Verified links open on each station’s official player.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6 flex w-fit items-center gap-1 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-1">
        <button
          type="button"
          onClick={() => setActiveMode('tv')}
          aria-pressed={activeMode === 'tv'}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${activeMode === 'tv' ? 'bg-[color:var(--foreground)] text-[color:var(--background)]' : 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]'}`}
        >
          <Tv className="h-4 w-4" />
          Live TV
        </button>
        <button
          type="button"
          onClick={() => setActiveMode('radio')}
          aria-pressed={activeMode === 'radio'}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${activeMode === 'radio' ? 'bg-[color:var(--foreground)] text-[color:var(--background)]' : 'text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]'}`}
        >
          <Radio className="h-4 w-4" />
          Live Radio
        </button>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] px-4 py-3 text-sm text-[color:var(--muted-foreground)]">
        <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--primary)]" />
        <p>
          {activeMode === 'tv'
            ? 'This is a channel guide, not an in-app TV player. Open a verified broadcaster stream on its official website; other listings do not have a verified public web stream yet.'
            : 'Listen on the broadcaster’s official player. Stream formats vary by browser, so playback opens on CRTV’s site.'}
        </p>
      </div>

      {/* ====== 3. STICKY CATEGORY TABS & SEARCH (Direct Inspiration from Music Page tabs-row) ====== */}
      <div className="sticky top-0 z-40 bg-[color:var(--background)]/95 backdrop-blur-md py-3.5 mb-6 border-b border-[color:var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 -mx-4 px-4 sm:mx-0 sm:px-0">
        {/* Horizontal Category Pills */}
        {activeMode === 'tv' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveTab(cat)}
                className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === cat
                    ? 'bg-[color:var(--foreground)] text-[color:var(--background)] shadow-md'
                    : 'bg-[color:var(--surface)] hover:bg-[color:var(--surface-hover)] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] border border-[color:var(--border)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Quick Station Search */}
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={activeMode === 'tv' ? 'Search TV stations...' : 'Search radio stations...'}
            aria-label={activeMode === 'tv' ? 'Search TV stations' : 'Search radio stations'}
            className="w-full bg-[color:var(--input-bg)] border border-[color:var(--border)] focus:border-[color:var(--primary)] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[color:var(--foreground)] placeholder:text-[color:var(--muted-foreground)] focus:outline-none transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {activeMode === 'tv' ? (
        <section aria-labelledby="tv-directory-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="tv-directory-heading" className="text-lg font-extrabold text-[color:var(--foreground)] sm:text-xl">
              TV directory <span className="font-mono text-sm text-[color:var(--muted-foreground)]">{filteredStations.length}</span>
            </h2>
            <span className="hidden text-xs text-[color:var(--muted-foreground)] sm:inline">Verified links are marked</span>
          </div>

          {filteredStations.length === 0 ? (
            <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] py-16 text-center">
              <Tv className="mx-auto mb-3 h-9 w-9 text-[color:var(--muted-foreground)]" />
              <p className="text-sm font-semibold text-[color:var(--foreground)]">No TV stations found</p>
              <p className="mt-1 text-xs text-[color:var(--muted-foreground)]">Try another search or category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filteredStations.map((station) => (
                <article key={station.id} className="group flex min-w-0 flex-col rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] p-3 transition-colors hover:border-[color:var(--muted-foreground)]/40">
                  <div className="flex aspect-[16/10] items-center justify-center rounded-md bg-[color:var(--background-secondary)] p-4">
                    {station.logoUrl ? (
                      <Image src={station.logoUrl} alt={station.name} width={140} height={88} unoptimized className="h-auto w-auto max-h-full max-w-full object-contain" />
                    ) : (
                      <Tv className="h-8 w-8 text-[color:var(--muted-foreground)]" />
                    )}
                  </div>
                  <div className="mt-3 min-h-11">
                    <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[color:var(--foreground)]">{station.name}</h3>
                    <p className="mt-1 line-clamp-1 text-[11px] text-[color:var(--muted-foreground)]">{station.category} <span aria-hidden="true">·</span> {station.city.split(' ')[0]}</p>
                  </div>
                  <div className="mt-auto pt-3">
                    {station.officialLiveUrl ? (
                      <a
                        href={station.officialLiveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[color:var(--border)] bg-[color:var(--surface-hover)] px-2 py-2 text-[11px] font-semibold text-[color:var(--foreground)] transition-colors hover:border-emerald-600/40 hover:bg-emerald-50 hover:text-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200"
                      >
                        Verified stream <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="inline-flex min-h-9 w-full items-center rounded-md bg-[color:var(--background-secondary)] px-2 text-[10px] leading-snug text-[color:var(--muted-foreground)]">No verified web stream</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section aria-labelledby="radio-directory-heading">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="radio-directory-heading" className="text-lg font-extrabold text-[color:var(--foreground)] sm:text-xl">
              Cameroon radio <span className="font-mono text-sm text-[color:var(--muted-foreground)]">{filteredRadioStations.length}</span>
            </h2>
            <span className="hidden text-xs text-[color:var(--muted-foreground)] sm:inline">Official CRTV listening pages</span>
          </div>

          {filteredRadioStations.length === 0 ? (
            <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] py-16 text-center">
              <Radio className="mx-auto mb-3 h-9 w-9 text-[color:var(--muted-foreground)]" />
              <p className="text-sm font-semibold text-[color:var(--foreground)]">No radio stations found</p>
              <p className="mt-1 text-xs text-[color:var(--muted-foreground)]">Try another search.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRadioStations.map((station) => (
                <article key={station.id} className="flex min-w-0 items-center gap-3 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] p-4 transition-colors hover:border-[color:var(--muted-foreground)]/40">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <Radio className="h-[18px] w-[18px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-[color:var(--foreground)]">{station.name}</h3>
                    <p className="mt-1 text-xs text-[color:var(--muted-foreground)]">{station.description}</p>
                    <a
                      href={station.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[color:var(--border)] bg-[color:var(--surface-hover)] px-3 text-xs font-semibold text-[color:var(--foreground)] transition-colors hover:border-emerald-600/40 hover:text-emerald-800 dark:hover:text-emerald-200"
                    >
                      Listen on CRTV <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
