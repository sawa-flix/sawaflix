'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { Building2, User, X, CheckCircle2, AlertCircle, Loader2, ArrowRight } from 'lucide-react';

const ORG_CATEGORIES = [
  'Film Studio',
  'Record Label',
  'TV/Radio Network',
  'Media House',
  'News/Media',
  'Podcast Network',
  'Cultural Collective',
  'Other',
] as const;

interface CreatorStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreatorStudioModal({ isOpen, onClose }: CreatorStudioModalProps) {
  const router = useRouter();
  const supabase = createClient();

  const [mode, setMode] = useState<'choose' | 'org_form'>('choose');
  const [loading, setLoading] = useState(false);
  const [checkingOrg, setCheckingOrg] = useState(false);
  const [existingOrg, setExistingOrg] = useState<{ id: string; legal_name: string; status: string } | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [legalName, setLegalName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [organizationType, setOrganizationType] = useState<string>('Film Studio');
  const [primaryCountry, setPrimaryCountry] = useState('Cameroon');
  const [repName, setRepName] = useState('');
  const [repTitle, setRepTitle] = useState('Director');
  const [repEmail, setRepEmail] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setMode('choose');
    setFeedback(null);
    const checkExisting = async () => {
      setCheckingOrg(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
          .from('creator_organizations')
          .select('id, legal_name, status')
          .eq('user_id', user.id)
          .order('submitted_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        setExistingOrg(data ?? null);
      } finally {
        setCheckingOrg(false);
      }
    };
    checkExisting();
  }, [isOpen, supabase]);

  if (!isOpen) return null;

  const adminStudioUrl = `${process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3000'}/studio`;

  const handleOrgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Please sign in first.');

      const adminBackendUrl = process.env.NEXT_PUBLIC_ADMIN_BACKEND_URL || 'http://localhost:3001';
      const res = await fetch(`${adminBackendUrl}/api/organizations/apply`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          legal_name: legalName.trim(),
          brand_name: brandName.trim() || legalName.trim(),
          organization_type: organizationType,
          primary_country: primaryCountry.trim(),
          representative_full_name: repName.trim(),
          representative_title: repTitle.trim(),
          representative_email: repEmail.trim(),
        }),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || result.message || `Request failed (${res.status})`);

      setExistingOrg(result.data);
      setFeedback({
        type: 'success',
        message: 'Organization application submitted! An admin can now approve it in the Verification Queue.',
      });
      setMode('choose');
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to submit organization application.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[color:var(--surface)] border border-[color:var(--border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[color:var(--border)]">
          <h2 className="text-base font-bold text-[color:var(--foreground)]">
            {mode === 'choose' ? 'Creator Studio' : 'Apply as Creator Organization'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)] hover:bg-white/5"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {feedback && (
            <div
              className={`flex items-start gap-2.5 p-3 rounded-xl text-xs border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
              }`}
            >
              {feedback.type === 'success' ? <CheckCircle2 size={16} className="shrink-0 mt-0.5" /> : <AlertCircle size={16} className="shrink-0 mt-0.5" />}
              <span>{feedback.message}</span>
            </div>
          )}

          {mode === 'choose' ? (
            <div className="space-y-3">
              {checkingOrg ? (
                <div className="flex items-center gap-2 text-xs text-[color:var(--muted-foreground)] py-2">
                  <Loader2 size={14} className="animate-spin" />
                  Checking organization status...
                </div>
              ) : existingOrg ? (
                <div className="p-3.5 rounded-xl border border-[color:var(--border)] bg-white/5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[color:var(--foreground)]">{existingOrg.legal_name}</p>
                    <p className="text-[11px] text-[color:var(--muted-foreground)]">
                      Status: <span className="uppercase font-semibold">{existingOrg.status}</span>
                    </p>
                  </div>
                  {existingOrg.status === 'approved' && (
                    <a
                      href={adminStudioUrl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      Open Org Studio
                      <ArrowRight size={14} />
                    </a>
                  )}
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  router.push('/creator/verify');
                }}
                className="w-full flex items-center justify-between p-4 rounded-xl border border-[color:var(--border)] hover:border-white/30 hover:bg-white/5 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-white/10 text-[color:var(--foreground)]">
                    <User size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[color:var(--foreground)]">Individual Creator</p>
                    <p className="text-xs text-[color:var(--muted-foreground)]">Continue to individual creator verification</p>
                  </div>
                </div>
                <ArrowRight size={16} className="text-[color:var(--muted-foreground)]" />
              </button>

              <button
                type="button"
                onClick={() => setMode('org_form')}
                className="w-full flex items-center justify-between p-4 rounded-xl border border-[color:var(--border)] hover:border-white/30 hover:bg-white/5 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400">
                    <Building2 size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[color:var(--foreground)]">Creator Organization / Company</p>
                    <p className="text-xs text-[color:var(--muted-foreground)]">Apply as a studio, label, network, or media house</p>
                  </div>
                </div>
                <ArrowRight size={16} className="text-[color:var(--muted-foreground)]" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleOrgSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[color:var(--muted-foreground)] mb-1">Legal Name</label>
                  <input
                    type="text"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    placeholder="Acme Studios Ltd"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-black/20 border border-[color:var(--border)] text-[color:var(--foreground)]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[color:var(--muted-foreground)] mb-1">Brand Name</label>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Acme Studios"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-black/20 border border-[color:var(--border)] text-[color:var(--foreground)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[color:var(--muted-foreground)] mb-1">Organization Type</label>
                  <select
                    value={organizationType}
                    onChange={(e) => setOrganizationType(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-black/20 border border-[color:var(--border)] text-[color:var(--foreground)]"
                  >
                    {ORG_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[color:var(--muted-foreground)] mb-1">Primary Country</label>
                  <input
                    type="text"
                    value={primaryCountry}
                    onChange={(e) => setPrimaryCountry(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-black/20 border border-[color:var(--border)] text-[color:var(--foreground)]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[color:var(--muted-foreground)] mb-1">Representative Name</label>
                  <input
                    type="text"
                    value={repName}
                    onChange={(e) => setRepName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-black/20 border border-[color:var(--border)] text-[color:var(--foreground)]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[color:var(--muted-foreground)] mb-1">Representative Title</label>
                  <input
                    type="text"
                    value={repTitle}
                    onChange={(e) => setRepTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-black/20 border border-[color:var(--border)] text-[color:var(--foreground)]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[color:var(--muted-foreground)] mb-1">Representative Email</label>
                <input
                  type="email"
                  value={repEmail}
                  onChange={(e) => setRepEmail(e.target.value)}
                  placeholder="jane@acmestudios.com"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-black/20 border border-[color:var(--border)] text-[color:var(--foreground)]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMode('choose')}
                  className="px-3 py-2 text-xs font-semibold rounded-lg text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  Submit Application
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
