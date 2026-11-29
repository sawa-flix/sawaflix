import { SiInstagram, SiTiktok, SiYoutube, SiX, SiFacebook } from 'react-icons/si';
import { Globe } from 'lucide-react';
import type { IconType } from 'react-icons';
import type { ProfileData } from '@/types/profile';

const SOCIAL_ICONS: Record<string, IconType> = { instagram: SiInstagram, tiktok: SiTiktok, youtube: SiYoutube, twitter: SiX, x: SiX, facebook: SiFacebook };

export function ProfileDetails({ profile }: { profile: ProfileData }) {
  const entries = [
    ['Phone', profile.phone],
    ['Region', profile.region],
    ['Village / Origin', profile.village],
    ['Language', profile.languagePreference],
    ['Favorite genres', profile.favoredGenres.join(', ')],
  ] as const;
  const links = Object.entries(profile.socialLinks ?? {}).filter(([, value]) => {
    try { return new URL(value).protocol === 'https:'; } catch { return false; }
  });
  return (
    <section className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-4 shadow-xl sm:rounded-2xl sm:p-6">
      <h2 className="mb-4 text-base font-bold text-[color:var(--foreground)]">Profile details</h2>
      <dl className="grid gap-4 sm:grid-cols-2">
        {entries.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs font-semibold uppercase text-[color:var(--muted-foreground)]">{label}</dt><dd className="mt-1 break-words text-sm text-[color:var(--foreground)]">{value || 'Not added yet'}</dd></div>)}
      </dl>
      <div className="mt-4"><p className="text-xs font-semibold uppercase text-[color:var(--muted-foreground)]">Bio</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-[color:var(--foreground)]">{profile.bio || 'Not added yet'}</p></div>
      {links.length > 0 && <div className="mt-4"><p className="mb-2 text-xs font-semibold uppercase text-[color:var(--muted-foreground)]">Social links</p><div className="flex flex-wrap gap-2">{links.map(([label, url]) => {
        const Icon = SOCIAL_ICONS[label.toLowerCase()] ?? Globe;
        const name = label === 'twitter' ? 'X / Twitter' : label.charAt(0).toUpperCase() + label.slice(1);
        return <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${name}`} title={name} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface-hover)] text-[color:var(--foreground)] shadow-sm transition hover:border-[color:var(--primary)] hover:text-[color:var(--primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--primary)]"><Icon size={21} aria-hidden="true" /></a>;
      })}</div></div>}
    </section>
  );
}
