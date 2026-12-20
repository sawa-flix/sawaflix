'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, Check, Clock, ShieldCheck, User } from 'lucide-react';
import CreatorWizard from '@/components/creator-wizard/CreatorWizard';
import { OnboardingPage } from './ui';

const TRACKS = [
  {
    id: 'individual',
    icon: User,
    title: 'Individual creator',
    description: 'For solo artists, actors, comedians, storytellers and independent filmmakers sharing their own work.',
    needs: ['A government-issued ID', 'A clear selfie', 'At least one link to your work'],
    cta: 'Apply as an individual',
  },
  {
    id: 'organization',
    href: '/creator/organization/apply',
    icon: Building2,
    title: 'Organization',
    description: 'For registered studios, record labels, TV and radio networks, media houses and cultural collectives.',
    needs: ['Company registration details', 'Certificate of incorporation', 'An authorized representative'],
    cta: 'Apply as an organization',
  },
];

function TrackCard({ track, onSelect }) {
  const Icon = track.icon;
  const body = (
    <>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[color:var(--border)] bg-[color:var(--background-secondary)] text-[color:var(--foreground)]">
        <Icon size={20} />
      </span>
      <h2 className="mt-5 text-base font-bold text-[color:var(--foreground)]">{track.title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--muted-foreground)]">{track.description}</p>

      <div className="mt-5 border-t border-[color:var(--border)] pt-4">
        <p className="text-xs font-medium text-[color:var(--muted-foreground)]">You&apos;ll need</p>
        <ul className="mt-2.5 space-y-2">
          {track.needs.map((need) => (
            <li key={need} className="flex items-center gap-2 text-sm text-[color:var(--foreground-secondary)]">
              <Check size={14} className="shrink-0 text-[color:var(--muted-foreground)]" />
              {need}
            </li>
          ))}
        </ul>
      </div>

      <span className="mt-auto pt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[color:var(--foreground)]">
        {track.cta}
        <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </>
  );

  const className =
    'group flex h-full flex-col rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-elevated)] p-6 text-left shadow-[0_8px_20px_rgba(15,15,15,0.04)] transition-colors hover:border-[color:var(--input-border)] hover:bg-[color:var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--focus-ring)]';

  return track.href ? (
    <Link href={track.href} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onSelect} className={className}>
      {body}
    </button>
  );
}

export default function VerificationChoiceContainer() {
  const [selectedTrack, setSelectedTrack] = useState(null); // null | 'individual'

  if (selectedTrack === 'individual') {
    return <CreatorWizard onChangeTrack={() => setSelectedTrack(null)} />;
  }

  return (
    <OnboardingPage
      title="Become a SawaFlix creator"
      description="Verified creators get a badge on their profile, access to creator tools and better visibility for their work. Choose how you want to apply."
    >
      <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2">
        {TRACKS.map((track) => (
          <TrackCard key={track.id} track={track} onSelect={() => setSelectedTrack(track.id)} />
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 @2xl:grid-cols-2">
        <div className="flex items-start gap-3 text-sm text-[color:var(--muted-foreground)]">
          <Clock size={16} className="mt-0.5 shrink-0" />
          <p>Applications take about 10 minutes, and your progress is saved as you go.</p>
        </div>
        <div className="flex items-start gap-3 text-sm text-[color:var(--muted-foreground)]">
          <ShieldCheck size={16} className="mt-0.5 shrink-0" />
          <p>Documents are only seen by the SawaFlix review team. Reviews usually take up to 5 business days.</p>
        </div>
      </div>
    </OnboardingPage>
  );
}
