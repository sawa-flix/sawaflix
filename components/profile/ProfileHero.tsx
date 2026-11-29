'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, X, MapPin, Pencil, LayoutDashboard, UploadCloud } from 'lucide-react';
import type { ProfileData } from '@/types/profile';
import { formatJoinDate } from '@/utils/profile/profileHelpers';
import { ProfileAvatar } from './ProfileAvatar';
import { ProfileShare } from './ProfileShare';

interface ProfileHeroProps {
  profile: ProfileData;
  isOwner: boolean;
  /** Whether to show creator-only action slots */
  isCreator: boolean;
  isFollowing?: boolean;
  onToggleFollow?: () => void;
  onEditClick?: () => void;
}

export function ProfileHero({
  profile,
  isOwner,
  isCreator,
  isFollowing,
  onToggleFollow,
  onEditClick,
}: ProfileHeroProps) {
  const [viewing, setViewing] = useState<'profile' | 'cover' | null>(null);
  useEffect(() => {
    if (!viewing) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setViewing(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewing]);
  const location = [profile.village, profile.region].filter(Boolean).join(', ') || 'Location not added';
  const bioText = profile.bio;

  return (
    <>
    <section className="relative overflow-hidden rounded-xl sm:rounded-2xl md:rounded-3xl border border-[color:var(--border)] bg-[color:var(--surface)] shadow-2xl">
      {/* Cover Background Banner */}
      <div className="relative h-32 sm:h-48 md:h-56 w-full overflow-hidden bg-gradient-to-r from-[#1A1F2C] via-[#0E121A] to-[#0A0D14]">
        {profile.coverImageUrl ? (
          <Image
            src={profile.coverImageUrl}
            alt=""
            fill
            unoptimized
            className="object-cover object-center brightness-90"
            priority
          />
        ) : (
          <div className="relative h-full w-full">
            <Image
              src="/hero-bg.png"
              alt="SawaFlix Background"
              fill
              unoptimized
              className="object-cover object-center opacity-40 brightness-75"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/40" />
          </div>
        )}
        {profile.coverImageUrl && <button type="button" onClick={() => setViewing('cover')} aria-label="View cover photo" className="absolute inset-0 z-10 cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" />}
        {/* Dark Vignette Overlays for contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E121A]/75 via-black/20 to-transparent" />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-black/50 via-black/20 to-transparent sm:block" />
      </div>

      {/* Profile Details Bar */}
      <div className="relative px-3.5 pb-4 sm:px-6 sm:pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-5 -mt-10 sm:-mt-14 md:-mt-18">
          
          {/* Avatar & User Details */}
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-3 sm:gap-4 text-center sm:text-left">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="shrink-0"
            >
              <div className="relative">
              <ProfileAvatar
                src={profile.profileImageUrl}
                name={profile.username}
                size="lg"
                showCamera={isOwner}
              />
              {profile.profileImageUrl && <button type="button" onClick={() => setViewing('profile')} aria-label="View profile photo" className="absolute inset-0 z-[1] rounded-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" />}
              </div>
            </motion.div>

            <div className="space-y-0.5 pt-0.5 sm:pt-1">
              <h1 className="text-lg sm:text-2xl font-black tracking-tight text-[color:var(--foreground)]">
                {profile.username}
              </h1>

              <p className="text-[11px] sm:text-xs text-[color:var(--muted-foreground)] font-medium">
                Member since {formatJoinDate(profile.createdAt)}
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs text-[color:var(--muted-foreground)] pt-0.5">
                <span className="flex items-center gap-1 text-[color:var(--foreground-secondary)] font-medium">
                  <MapPin size={11} className="text-[color:var(--primary)]" />
                  {location}
                </span>
                <span className="text-[color:var(--border)] hidden sm:inline">•</span>
                {bioText && <span className="italic text-[color:var(--muted-foreground)]">
                  &ldquo;{bioText}&rdquo;
                </span>}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex shrink-0 flex-wrap items-center justify-center sm:justify-end gap-2 pt-1 sm:pt-0">
            {isOwner ? (
              <>
                {onEditClick ? (
                  <button
                    type="button"
                    onClick={onEditClick}
                    className="flex items-center gap-1.5 rounded-lg sm:rounded-xl bg-white hover:bg-zinc-100 px-4 py-2 text-xs font-bold text-[#0E121A] transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    <Pencil size={13} />
                    <span>Edit Profile</span>
                  </button>
                ) : (
                  <Link
                    href="/dashboard/edit-profile"
                    className="flex items-center gap-1.5 rounded-lg sm:rounded-xl bg-white hover:bg-zinc-100 px-4 py-2 text-xs font-bold text-[#0E121A] transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    <Pencil size={13} />
                    <span>Edit Profile</span>
                  </Link>
                )}

                {isCreator && (
                  <>
                    <Link
                      href="/creator-dashboard"
                      className="flex items-center gap-1.5 rounded-lg sm:rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] hover:bg-[color:var(--surface-hover)] px-3.5 py-2 text-xs font-bold text-[color:var(--foreground)] transition-colors"
                    >
                      <LayoutDashboard size={13} />
                      <span>Studio</span>
                    </Link>
                    <Link
                      href="/creator-dashboard/post/upload"
                      className="flex items-center gap-1.5 rounded-lg sm:rounded-xl bg-[#CE1126] hover:bg-red-700 px-3.5 py-2 text-xs font-bold text-white transition-colors shadow-lg shadow-red-600/20"
                    >
                      <UploadCloud size={13} />
                      <span>Upload</span>
                    </Link>
                  </>
                )}
                <ProfileShare title={profile.username} />
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onToggleFollow}
                  aria-pressed={isFollowing}
                  className={`rounded-lg sm:rounded-xl px-5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                    isFollowing
                      ? 'bg-white/10 text-white hover:bg-white/15 border border-white/10'
                      : 'bg-[#CE1126] text-white hover:bg-red-700 shadow-lg shadow-red-600/20'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
                <ProfileShare title={profile.username} />
              </>
            )}
          </div>

        </div>
      </div>
    </section>
    {viewing && typeof document !== 'undefined' && (viewing === 'cover' ? profile.coverImageUrl : profile.profileImageUrl) && createPortal(
      <div role="dialog" aria-modal="true" aria-label={viewing === 'cover' ? 'Cover photo' : 'Profile photo'} className="fixed inset-0 z-[2147483647] bg-black/95">
        <div className="relative h-full w-full p-3 sm:p-6">
          <div className="relative h-full w-full">
            <Image src={(viewing === 'cover' ? profile.coverImageUrl : profile.profileImageUrl)!} alt={viewing === 'cover' ? 'Cover photo' : `${profile.username} profile photo`} fill unoptimized sizes="100vw" className="object-contain" />
            <button type="button" onClick={() => setViewing(null)} aria-label="Close image" className="absolute right-2 top-2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/80 text-white shadow-lg hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:right-4 sm:top-4"><X size={22} /></button>
            <button type="button" onClick={() => setViewing(null)} className="absolute left-2 top-2 z-20 inline-flex min-h-11 items-center gap-2 rounded-lg bg-black/80 px-4 text-sm font-semibold text-white shadow-lg hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:left-4 sm:top-4"><ArrowLeft size={18} /> Back to profile</button>
          </div>
        </div>
      </div>, document.body
    )}
    </>
  );
}
