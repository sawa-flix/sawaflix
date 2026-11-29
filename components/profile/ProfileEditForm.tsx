'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import PhoneInput, { parsePhoneNumber } from 'react-phone-number-input';
import flags from 'react-phone-number-input/flags';
import 'react-phone-number-input/style.css';
import { CameroonRegionSelect } from './CameroonRegionSelect';
import { Camera, Loader2, Save } from 'lucide-react';
import type { ProfileData } from '@/types/profile';
import { normalizeSocialLinks } from '@/utils/profile/socialLinks';

export interface ProfileEditableFields {
  username: string;
  bio: string;
  phone: string;
  region: string;
  village: string;
  languagePreference: string;
  favoredGenres: string[];
  socialLinks: Record<string, string>;
  profileImageUrl?: string | null;
  coverImageUrl?: string | null;
}

interface ProfileEditFormProps {
  profile: ProfileData;
  onSave: (updates: ProfileEditableFields) => Promise<void>;
  onCancel: () => void;
}

const SOCIAL_FIELDS: Array<{ key: string; label: string; placeholder: string }> = [
  { key: 'website', label: 'Website', placeholder: 'https://yoursite.com' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/you' },
  { key: 'twitter', label: 'Twitter / X', placeholder: 'https://x.com/you' },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@you' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@you' },
];

export function ProfileEditForm({ profile, onSave, onCancel }: ProfileEditFormProps) {
  const [fields, setFields] = useState<ProfileEditableFields>({
    username: profile.username || '',
    bio: profile.bio ?? '',
    phone: profile.phone ? (parsePhoneNumber(profile.phone, 'CM')?.number ?? '') : '',
    region: profile.region ?? '',
    village: profile.village ?? '',
    languagePreference: profile.languagePreference ?? 'English',
    favoredGenres: profile.favoredGenres || [],
    socialLinks: profile.socialLinks ?? {},
  });
  const [genresInput, setGenresInput] = useState((profile.favoredGenres || []).join(', '));
  const [avatarUrl, setAvatarUrl] = useState(profile.profileImageUrl);
  const [coverUrl, setCoverUrl] = useState(profile.coverImageUrl);
  const [uploading, setUploading] = useState<'profile_image' | 'cover_image' | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (file: File, category: 'profile_image' | 'cover_image') => {
    setUploading(category);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', category);
      const res = await fetch('/api/creator/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      if (category === 'profile_image') {
        setAvatarUrl(data.url);
        window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: { profileImageUrl: data.url } }));
      } else {
        setCoverUrl(data.url);
        window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: { coverImageUrl: data.url } }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      await onSave({
        ...fields,
        socialLinks: normalizeSocialLinks(fields.socialLinks),
        profileImageUrl: avatarUrl,
        coverImageUrl: coverUrl,
        favoredGenres: genresInput
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-7">
      {error && (
        <div className="rounded-xl border border-red-600/30 bg-red-600/10 p-3.5 text-xs text-red-400 font-medium">
          {error}
        </div>
      )}

      {/* Cover Photo */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[color:var(--muted-foreground)]">Cover Photo</p>
        <button
          type="button"
          onClick={() => coverInputRef.current?.click()}
          className="relative h-36 sm:h-48 w-full overflow-hidden rounded-xl sm:rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] group cursor-pointer shadow-lg"
        >
          {coverUrl ? (
            <Image src={coverUrl} alt="Cover" fill unoptimized className="object-cover" />
          ) : (
            <div className="relative h-full w-full">
              <Image src="/hero-bg.png" alt="Default Cover" fill unoptimized className="object-cover opacity-50 brightness-75" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
            {uploading === 'cover_image' ? (
              <Loader2 className="animate-spin text-[color:var(--foreground)]" size={22} />
            ) : (
              <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-black/70 border border-white/20 text-white text-xs font-bold">
                <Camera size={14} />
                <span>Change Cover Photo</span>
              </div>
            )}
          </div>
        </button>
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'cover_image')}
        />
      </div>

      {/* Profile Avatar with fallback from logos_and_pwas */}
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={() => avatarInputRef.current?.click()}
          className="relative h-20 w-20 sm:h-22 sm:w-22 shrink-0 overflow-hidden rounded-full border-[3px] border-[color:var(--border)] ring-2 ring-[color:var(--border)] bg-[color:var(--surface)] group cursor-pointer shadow-xl flex items-center justify-center"
        >
          {avatarUrl ? (
            <Image src={avatarUrl} alt="Avatar" fill unoptimized className="object-cover" />
          ) : (
            <div className="relative h-full w-full flex items-center justify-center p-2.5">
              <Image
                src="/logos_and_pwas/android-chrome-192x192.png"
                alt="SawaFlix Avatar"
                fill
                unoptimized
                className="object-contain p-2 drop-shadow-md"
              />
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
            {uploading === 'profile_image' ? (
              <Loader2 size={18} className="animate-spin text-white" />
            ) : (
              <Camera size={18} className="text-white" />
            )}
          </div>
        </button>
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'profile_image')}
        />
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-[color:var(--foreground)]">Profile Photo</h4>
          <p className="text-[11px] text-[color:var(--muted-foreground)] mt-0.5">Tap photo to upload a new avatar. JPG, PNG or WebP.</p>
        </div>
      </div>

      {/* Fields Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full Name">
          <input
            type="text"
            value={fields.username}
            onChange={(e) => setFields((f) => ({ ...f, username: e.target.value }))}
            className={inputClass}
            placeholder="e.g. Fonyuy Gita"
            required
          />
        </Field>
        <Field label="Phone Number (Optional)">
          <PhoneInput
            defaultCountry="CM"
            international
            countryCallingCodeEditable={false}
            flags={flags}
            value={fields.phone}
            onChange={(phone) => setFields((current) => ({ ...current, phone: phone ?? '' }))}
            autoComplete="tel"
            numberInputProps={{ 'aria-label': 'Phone number' }}
            className={`${inputClass} min-w-0 [&_.PhoneInputInput]:min-w-0 [&_.PhoneInputInput]:bg-transparent [&_.PhoneInputInput]:outline-none [&_.PhoneInputCountrySelect]:bg-[color:var(--surface)] [&_.PhoneInputCountrySelect]:text-[color:var(--foreground)]`}
          />
        </Field>
        <Field label="Region in Cameroon">
          <CameroonRegionSelect value={fields.region} onChange={(region) => setFields((current) => ({ ...current, region }))} className={inputClass} />
        </Field>
        <Field label="Village / Origin">
          <input
            type="text"
            value={fields.village}
            onChange={(e) => setFields((f) => ({ ...f, village: e.target.value }))}
            className={inputClass}
            placeholder="e.g. Bamenda, Douala"
          />
        </Field>
        <Field label="Language Preference">
          <input
            type="text"
            value={fields.languagePreference}
            onChange={(e) => setFields((f) => ({ ...f, languagePreference: e.target.value }))}
            className={inputClass}
            placeholder="e.g. English, French, Pidgin"
          />
        </Field>
        <Field label="Favorite Genres (comma separated)">
          <input
            type="text"
            value={genresInput}
            onChange={(e) => setGenresInput(e.target.value)}
            placeholder="Drama, Comedy, Action, Music"
            className={inputClass}
          />
        </Field>
      </div>

      {/* Bio */}
      <Field label="Bio & Tagline">
        <textarea
          value={fields.bio}
          onChange={(e) => setFields((f) => ({ ...f, bio: e.target.value }))}
          rows={3}
          className={inputClass}
          placeholder="Tell the community about yourself or your favorite cultural stories..."
          maxLength={500}
        />
      </Field>

      {/* Social Links */}
      <div>
        <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[color:var(--muted-foreground)]">Social Links (Optional)</p>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {SOCIAL_FIELDS.map(({ key, label, placeholder }) => (
            <Field key={key} label={label}>
              <input
                type="url"
                value={fields.socialLinks[key] ?? ''}
                onChange={(e) =>
                  setFields((f) => ({ ...f, socialLinks: { ...f.socialLinks, [key]: e.target.value } }))
                }
                placeholder={placeholder}
                className={inputClass}
              />
            </Field>
          ))}
        </div>
      </div>

      {/* Form Action Buttons — Light / White Save Changes button */}
      <div className="flex items-center justify-end gap-2.5 pt-5 border-t border-[color:var(--border)]">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2 rounded-lg sm:rounded-xl border border-[color:var(--border)] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] hover:bg-[color:var(--surface-hover)] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="flex items-center gap-1.5 rounded-lg sm:rounded-xl bg-[color:var(--foreground)] hover:bg-[color:var(--background-secondary)] text-[color:var(--background)] px-6 py-2 sm:px-7 sm:py-2.5 text-xs sm:text-sm font-bold transition-all shadow-md active:scale-95 disabled:opacity-60 cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 size={15} className="animate-spin text-zinc-700" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <Save size={15} />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

const inputClass =
  'w-full rounded-lg sm:rounded-xl border border-[color:var(--border)] bg-[color:var(--input-bg)] px-3.5 py-2.5 text-xs sm:text-sm text-[color:var(--foreground)] placeholder-[color:var(--muted-foreground)] outline-none focus:border-[color:var(--border)] transition-colors';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[color:var(--muted-foreground)]">{label}</span>
      {children}
    </label>
  );
}
