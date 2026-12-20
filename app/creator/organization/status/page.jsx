'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Clock, LifeBuoy, Lock, XCircle } from 'lucide-react';
import { getOrganizationApplication } from '@/lib/organizationVerification';
import DashboardWrapper from '@/components/Dashboard/DashboardWrapper';
import { LoadingState, Notice, OnboardingPage, SummaryCard, SummaryRow } from '@/components/creator-wizard/ui';
import { ORGANIZATION_TYPES } from '@/constants/organizationVerification';

const STATUS = {
  pending: {
    icon: Clock,
    tone: 'warning',
    label: 'In review',
    title: 'Your application is being reviewed',
    body: 'We’re checking your registration details and documents. This usually takes up to 5 business days, and we’ll email your representative when there’s an update.',
  },
  info_requested: {
    icon: AlertTriangle,
    tone: 'warning',
    label: 'Action needed',
    title: 'We need a bit more information',
    body: 'A reviewer has asked for more details before they can approve your application.',
  },
  approved: {
    icon: CheckCircle2,
    tone: 'success',
    label: 'Approved',
    title: 'Your organization is verified',
    body: 'Your representative has been emailed an invitation to set up the organization workspace.',
  },
  rejected: {
    icon: XCircle,
    tone: 'danger',
    label: 'Not approved',
    title: 'Your application wasn’t approved',
    body: 'You can address the feedback below and submit a new application.',
  },
};

const BADGE_TONES = {
  warning: 'bg-[color:var(--warning-bg)] text-[color:var(--warning-fg)] border-[color:var(--warning-fg)]/25',
  success: 'bg-[color:var(--success-bg)] text-[color:var(--success-fg)] border-[color:var(--success-fg)]/25',
  danger: 'bg-[color:var(--danger-bg)] text-[color:var(--danger-fg)] border-[color:var(--danger-fg)]/25',
};

const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
};

export default function OrganizationStatusPage() {
  const router = useRouter();
  const [appData, setAppData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await getOrganizationApplication();
        if (res?.data?.status) {
          setAppData(res.data);
        } else {
          // Nothing submitted yet (no application or only a local draft): continue the wizard.
          router.replace('/creator/organization/apply');
          return;
        }
      } catch (err) {
        console.error('Error fetching application status:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, [router]);

  if (loading || !appData) {
    return (
      <DashboardWrapper>
        <LoadingState label="Loading your application…" />
      </DashboardWrapper>
    );
  }

  const status = STATUS[appData.status] ? appData.status : 'pending';
  const config = STATUS[status];
  const Icon = config.icon;
  const org = appData.organization || {};
  const reg = appData.registration || {};
  const rep = appData.representative || {};
  const typeLabel = ORGANIZATION_TYPES.find((t) => t.value === org.organizationType)?.label || org.organizationType;

  return (
    <DashboardWrapper>
      <OnboardingPage
        title={org.legalName || 'Your organization'}
        description={`Organization application${formatDate(appData.submittedAt) ? ` · submitted ${formatDate(appData.submittedAt)}` : ''}`}
        aside={
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${BADGE_TONES[config.tone]}`}>
            <Icon size={13} /> {config.label}
          </span>
        }
      >
        <div className="max-w-3xl space-y-6">
          <section className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-elevated)] p-6 shadow-[0_8px_20px_rgba(15,15,15,0.04)]">
            <div className="flex items-start gap-4">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${BADGE_TONES[config.tone]}`}>
                <Icon size={20} />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold">{config.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-[color:var(--muted-foreground)]">{config.body}</p>
              </div>
            </div>

            {appData.reviewNotes && (status === 'info_requested' || status === 'rejected') && (
              <div className="mt-5 rounded-xl border border-[color:var(--border)] bg-[color:var(--background-secondary)] p-4">
                <p className="text-xs font-medium text-[color:var(--muted-foreground)]">Reviewer’s note</p>
                <p className="mt-1 whitespace-pre-line text-sm text-[color:var(--foreground)]">{appData.reviewNotes}</p>
              </div>
            )}

            {status === 'pending' && (
              <Notice icon={Lock} className="mt-5">
                Publishing tools and team access unlock once your application is approved.
              </Notice>
            )}

            {status === 'info_requested' && (
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[color:var(--border)] p-4">
                <p className="text-sm text-[color:var(--muted-foreground)]">Send the requested details or documents to our team through support.</p>
                <Link
                  href="/dashboard/support"
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[color:var(--foreground)] px-4 text-xs font-semibold text-[color:var(--background)] hover:opacity-90"
                >
                  <LifeBuoy size={14} /> Contact support
                </Link>
              </div>
            )}

            {status === 'rejected' && (
              <div className="mt-5">
                <Link
                  href="/creator/organization/apply"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[color:var(--foreground)] px-5 text-sm font-semibold text-[color:var(--background)] hover:opacity-90"
                >
                  Start a new application
                </Link>
              </div>
            )}

            {status === 'approved' && rep.email && (
              <p className="mt-5 text-sm text-[color:var(--muted-foreground)]">
                Invitation sent to <span className="font-medium text-[color:var(--foreground)]">{rep.email}</span>.
              </p>
            )}
          </section>

          <SummaryCard title="Submitted details">
            <SummaryRow label="Legal name">{org.legalName}</SummaryRow>
            <SummaryRow label="Type">{typeLabel}</SummaryRow>
            <SummaryRow label="Sectors">{Array.isArray(org.sectors) ? org.sectors.join(', ') : null}</SummaryRow>
            <SummaryRow label="Country">{reg.country}</SummaryRow>
            <SummaryRow label="Registration number">{reg.registrationNumber}</SummaryRow>
            <SummaryRow label="Representative">
              {rep.fullName ? `${rep.fullName}${rep.title ? `, ${rep.title}` : ''}` : null}
            </SummaryRow>
            <SummaryRow label="Representative email">{rep.email}</SummaryRow>
          </SummaryCard>
        </div>
      </OnboardingPage>
    </DashboardWrapper>
  );
}
