import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/utils/supabase/server';
export const dynamic = 'force-dynamic';
export async function GET() {
  const auth = await createClient();
  const { data: { user }, error: authError } = await auth.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const admin = await createAdminClient();
  const { data, error } = await admin.from('users').select('id, username, email, phone, profile_image_url, cover_image_url, bio, created_at, region, ethnic_group, village, language_preference, location_region, favored_genres, social_links, verification_status, role').eq('id', user.id).maybeSingle();
  if (error) return NextResponse.json({ error: 'Unable to load profile' }, { status: 500 });
  return NextResponse.json({ profile: data }, { headers: { 'Cache-Control': 'no-store' } });
}

const profileUpdateSchema = z.object({
  username: z.string().trim().min(1).max(120),
  bio: z.string().max(500),
  phone: z.string().max(40),
  region: z.string().max(120),
  village: z.string().max(120),
  languagePreference: z.string().max(80),
  favoredGenres: z.array(z.string().trim().min(1).max(80)).max(30),
  socialLinks: z.union([z.record(z.string(), z.string().max(500)), z.tuple([])]).transform((value) => Array.isArray(value) ? {} : value),
});

export async function PATCH(request: Request) {
  const auth = await createClient();
  const { data: { user }, error: authError } = await auth.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: `Invalid ${issue?.path.join('.') || 'profile details'}: ${issue?.message || 'Check the value'}` }, { status: 400 });
  }
  const fields = parsed.data;
  const admin = await createAdminClient();
  const { data, error } = await admin.from('users').update({
    username: fields.username,
    bio: fields.bio,
    phone: fields.phone,
    region: fields.region,
    village: fields.village,
    language_preference: fields.languagePreference,
    favored_genres: fields.favoredGenres,
    social_links: fields.socialLinks,
    updated_at: new Date().toISOString(),
  }).eq('id', user.id).select('id').maybeSingle();
  if (error) return NextResponse.json({ error: 'Unable to save profile details' }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Profile record not found' }, { status: 404 });
  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
}
