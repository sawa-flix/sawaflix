import { createClient } from '../utils/supabase/client';
import { ORG_API_URL } from './apiConfig';
import { LEGACY_ORGANIZATION_TYPE_MAP, ORGANIZATION_TYPES } from '../constants/organizationVerification';

// Organization applications live in public.creator_organizations and are created through the
// admin backend (POST /api/organizations/apply). That backend has no draft, upload or
// respond-info endpoints, so drafts stay in localStorage until the application is submitted.
const LOCAL_STORAGE_DRAFT_KEY = 'sawaflix_org_verification_draft';
const BACKEND_TYPES = new Set(ORGANIZATION_TYPES.map((t) => t.value));

function readLocalDraft() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalDraft(payload) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_DRAFT_KEY, JSON.stringify(payload));
  }
}

export function toBackendOrganizationType(value) {
  if (BACKEND_TYPES.has(value)) return value;
  return LEGACY_ORGANIZATION_TYPE_MAP[value] || 'Other';
}

async function getSession() {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  return { supabase, session };
}

// Maps a creator_organizations row onto the wizard's form shape used by the status page.
function mapApplicationRow(row, localDraft) {
  const local = localDraft || {};
  return {
    ...local,
    id: row.id,
    status: row.status,
    reviewNotes: row.review_notes || null,
    submittedAt: row.submitted_at,
    organization: {
      ...(local.organization || {}),
      legalName: row.legal_name,
      brandName: row.brand_name || '',
      organizationType: row.organization_type,
    },
    registration: {
      ...(local.registration || {}),
      country: row.primary_country || local.registration?.country || '',
    },
    representative: {
      ...(local.representative || {}),
      fullName: row.representative_full_name,
      title: row.representative_title,
      email: row.representative_email,
    },
  };
}

/**
 * Returns { data } with the user's submitted application (status pending / info_requested /
 * approved / rejected) or their local draft (no status), or null when there is neither.
 */
export async function getOrganizationApplication() {
  const localDraft = readLocalDraft();

  try {
    const { supabase, session } = await getSession();
    if (session?.user) {
      const { data: row, error } = await supabase
        .from('creator_organizations')
        .select('id, legal_name, brand_name, organization_type, primary_country, representative_full_name, representative_title, representative_email, status, review_notes, submitted_at')
        .eq('user_id', session.user.id)
        .order('submitted_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (row) return { data: mapApplicationRow(row, localDraft) };
    }
  } catch (err) {
    console.warn('Could not load organization application:', err);
  }

  if (!localDraft) return null;
  // Only a submission the backend accepted counts as pending; anything else is a draft.
  if (localDraft.status === 'submitted' && localDraft.id) {
    return { data: { ...localDraft, status: 'pending' } };
  }
  const { status, ...draft } = localDraft;
  return { data: draft };
}

/**
 * Save the in-progress application locally (no backend draft endpoint exists).
 */
export async function saveOrganizationDraft(formData, currentStep) {
  const payload = {
    ...formData,
    currentStep,
    updatedAt: new Date().toISOString(),
    status: 'draft',
  };
  writeLocalDraft(payload);
  return { success: true, data: payload };
}

/**
 * Validate an evidence document and keep a local reference to it.
 * The apply endpoint does not accept documents yet, so files are not uploaded.
 */
export async function uploadEvidenceDocument(file, docType) {
  const maxBytes = 10 * 1024 * 1024; // 10MB
  const allowedMime = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

  if (!allowedMime.includes(file.type)) {
    throw new Error('Invalid file type. Only PDF, PNG, JPEG, or WEBP documents are allowed.');
  }
  if (file.size > maxBytes) {
    throw new Error('File exceeds the 10MB maximum limit.');
  }

  return {
    docType,
    local: true,
    url: URL.createObjectURL(file),
    fileName: file.name,
    fileSize: file.size,
    fileType: file.type,
    uploadedAt: new Date().toISOString(),
  };
}

function describeApplyError(status, result) {
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 409) return 'You already have an organization application on file.';
  if (status === 400 && Array.isArray(result?.details) && result.details.length > 0) {
    const issue = result.details[0];
    const field = Array.isArray(issue.path) && issue.path.length ? `${issue.path.join('.')}: ` : '';
    return `Please check your application. ${field}${issue.message || 'Invalid value'}`;
  }
  return result?.error || result?.message || `Application failed (${status})`;
}

/**
 * Submit the application to the admin backend. The endpoint is strict: send only its fields.
 */
export async function submitOrganizationApplication(formData) {
  const { session } = await getSession();
  if (!session?.access_token) {
    throw new Error('Please sign in to submit your application.');
  }

  const legalName = (formData.organization?.legalName || '').trim();
  const brandName = (formData.organization?.brandName || '').trim();
  const body = {
    legal_name: legalName,
    ...(brandName ? { brand_name: brandName } : {}),
    organization_type: toBackendOrganizationType(formData.organization?.organizationType),
    primary_country: (formData.registration?.country || '').trim(),
    representative_full_name: (formData.representative?.fullName || '').trim(),
    representative_title: (formData.representative?.title || '').trim(),
    representative_email: (formData.representative?.email || '').trim(),
  };

  const res = await fetch(`${ORG_API_URL}/api/organizations/apply`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(describeApplyError(res.status, result));
  }

  // Keep the extra wizard details (sectors, registration number…) for the status page.
  writeLocalDraft({
    ...formData,
    id: result?.data?.id,
    status: 'submitted',
    submittedAt: result?.data?.submitted_at || new Date().toISOString(),
  });
  return result;
}

/**
 * Respond to an information request from reviewers.
 * There is no backend endpoint for this yet, so fail loudly instead of pretending it worked.
 */
export async function respondToInfoRequest() {
  throw new Error(
    'Replying to an information request is not available online yet. Please contact SawaFlix support with the requested documents.'
  );
}
