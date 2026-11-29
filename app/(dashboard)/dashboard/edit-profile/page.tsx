'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { ProfileEditForm, type ProfileEditableFields } from '@/components/profile/ProfileEditForm';
import type { ProfileData } from '@/types/profile';
import { normalizeSocialLinks } from '@/utils/profile/socialLinks';

export default function EditProfilePage() {
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data: { user: authUser } } = await supabase.auth.getUser();
        if (!authUser) {
          router.push('/login');
          return;
        }

        const response = await fetch('/api/profile/me', { cache: 'no-store' });
        if (!response.ok) throw new Error('Unable to load saved profile');
        const { profile: row } = await response.json();

        const socialLinks = normalizeSocialLinks(row?.social_links);
        const verificationStatus = (row?.verification_status ?? 'none').toLowerCase();
        const role = (row?.role ?? 'viewer').toLowerCase();

        setProfile({
          id: authUser.id,
          username: row?.username ?? authUser.user_metadata?.full_name ?? 'User',
          email: row?.email ?? authUser.email ?? null,
          bio: row?.bio ?? null,
          profileImageUrl: row?.profile_image_url ?? authUser.user_metadata?.avatar_url ?? authUser.user_metadata?.picture ?? null,
          coverImageUrl: row?.cover_image_url ?? null,
          createdAt: row?.created_at ?? authUser.created_at ?? new Date().toISOString(),
          verified: verificationStatus === 'approved',
          region: row?.region || row?.location_region || null,
          village: row?.village ?? null,
          ethnicGroup: row?.ethnic_group ?? null,
          languagePreference: row?.language_preference ?? null,
          favoredGenres: row?.favored_genres ?? [],
          socialLinks,
          website: socialLinks?.website ?? null,
          phone: row?.phone ?? null,
          role: row?.role ?? null,
          isApprovedCreator: role === 'admin' || verificationStatus === 'approved',
          isPendingCreator: role === 'creator' && verificationStatus === 'pending',
        });
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
    // supabase client instance is stable across renders; router is provided by Next.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (fields: ProfileEditableFields) => {
    setSuccessMessage('');

    const response = await fetch('/api/profile/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || 'Failed to save profile');
    }

    window.dispatchEvent(new Event('user-profile-updated'));
    router.refresh();
    setSuccessMessage('Profile updated successfully!');
    setTimeout(() => {
      router.refresh();
      router.push('/dashboard/profile');
    }, 1200);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[color:var(--background)]">
        <div className="text-center">
          <Loader2 size={40} className="mx-auto mb-4 animate-spin text-[#CE1126]" />
          <p className="text-[color:var(--muted-foreground)]">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[color:var(--background)]">
        <p className="text-[color:var(--muted-foreground)]">Unable to load profile. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[color:var(--background)] pb-24 font-sans text-[color:var(--foreground)]">
      <div className="mx-auto max-w-3xl px-3.5 py-6 sm:px-6 sm:py-10 md:px-8">
        <div className="mb-6 sm:mb-8">
          <Link
            href="/dashboard/profile"
            className="group mb-4 inline-flex items-center gap-1.5 text-xs text-[color:var(--muted-foreground)] transition hover:text-[color:var(--foreground)]"
          >
            <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" />
            Back to Profile
          </Link>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
              Edit <span className="text-[#CE1126]">Profile</span>
            </h1>
            <p className="text-xs sm:text-sm text-[color:var(--muted-foreground)]">Update your personal information and cultural preferences</p>
          </div>
        </div>

        {successMessage && (
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-[color:var(--success-fg)]/30 bg-[color:var(--success-bg)] p-4 text-[color:var(--success-fg)]">
            <div className="h-2 w-2 rounded-full bg-[color:var(--success-fg)]" />
            {successMessage}
          </div>
        )}

        <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6 md:p-8">
          <ProfileEditForm profile={profile} onSave={handleSave} onCancel={() => router.push('/dashboard/profile')} />
        </div>
      </div>
    </div>
  );
}
