import { createClient } from '../utils/supabase/client';
import { BACKEND_URL } from './apiConfig';

const BASE_URL = `${BACKEND_URL}/api`;
const LOCAL_STORAGE_DRAFT_KEY = 'sawaflix_org_verification_draft';

async function getAuthHeaders() {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return { headers, token };
}

/**
 * Get the current organization verification draft or status.
 * Gracefully falls back to local draft if backend endpoint is not yet live.
 */
export async function getOrganizationApplication() {
  try {
    const { headers, token } = await getAuthHeaders();
    if (token) {
      const statusRes = await fetch(`${BASE_URL}/creator/organization/status`, {
        method: 'GET',
        headers,
      });
      if (statusRes.ok) {
        const statusPayload = await statusRes.json();
        if (statusPayload?.data && statusPayload.data.status && statusPayload.data.status !== 'none') {
          return statusPayload;
        }
      }

      const draftRes = await fetch(`${BASE_URL}/creator/organization/draft`, {
        method: 'GET',
        headers,
      });
      if (draftRes.ok) {
        const draftPayload = await draftRes.json();
        if (draftPayload?.data) {
          return {
            ...draftPayload,
            data: {
              ...(draftPayload.data.form_data || {}),
              currentStep: draftPayload.data.current_step ?? 1,
              updatedAt: draftPayload.data.updated_at,
            },
          };
        }
      }
    }
  } catch (err) {
    console.warn('Backend unavailable, checking local draft store:', err);
  }

  // Fallback to local draft storage if offline / during development before backend arrives
  if (typeof window !== 'undefined') {
    const local = localStorage.getItem(LOCAL_STORAGE_DRAFT_KEY);
    if (local) {
      try {
        return { data: JSON.parse(local) };
      } catch (e) {
        // ignore parse error
      }
    }
  }
  return null;
}

/**
 * Save organization application draft.
 */
export async function saveOrganizationDraft(formData, currentStep) {
  const payload = {
    ...formData,
    currentStep,
    updatedAt: new Date().toISOString(),
    status: 'draft',
  };

  // Always mirror in localStorage for safe resume
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_DRAFT_KEY, JSON.stringify(payload));
  }

  try {
    const { headers, token } = await getAuthHeaders();
    if (token) {
      await fetch(`${BASE_URL}/creator/organization/draft`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          form_data: formData,
          current_step: currentStep,
        }),
      });
    }
  } catch (err) {
    console.warn('Backend draft save pending backend deployment:', err);
  }

  return { success: true, data: payload };
}

/**
 * Upload verification evidence document with client-side validation.
 */
export async function uploadEvidenceDocument(file, docType) {
  // 1. Client-side validation: file type & size
  const maxBytes = 10 * 1024 * 1024; // 10MB
  const allowedMime = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

  if (!allowedMime.includes(file.type)) {
    throw new Error('Invalid file type. Only PDF, PNG, JPEG, or WEBP documents are allowed.');
  }

  if (file.size > maxBytes) {
    throw new Error('File exceeds the 10MB maximum limit.');
  }

  // 2. Request presigned upload URL from backend and upload file
  try {
    const { headers, token } = await getAuthHeaders();
    if (token) {
      const urlRes = await fetch(`${BASE_URL}/creator/organization/upload-url`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          fileType: file.type,
          documentType: docType,
        }),
      });

      if (urlRes.ok) {
        const urlPayload = await urlRes.json();
        const uploadUrl = urlPayload?.data?.uploadUrl || urlPayload?.data?.signedUrl;
        const publicUrl = urlPayload?.data?.publicUrl || urlPayload?.data?.fileUrl || uploadUrl;

        if (uploadUrl) {
          const putRes = await fetch(uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': file.type },
            body: file,
          });
          if (putRes.ok) {
            return {
              url: publicUrl,
              fileName: file.name,
              fileSize: file.size,
              fileType: file.type,
              uploadedAt: new Date().toISOString(),
            };
          }
        }
      }
    }
  } catch (err) {
    console.warn('Backend file upload endpoint unavailable, creating secure local preview reference:', err);
  }

  // Local stub for seamless development
  return {
    url: URL.createObjectURL(file),
    fileName: file.name,
    fileSize: file.size,
    fileType: file.type,
    uploadedAt: new Date().toISOString(),
  };
}

/**
 * Submit final organization verification application.
 */
export async function submitOrganizationApplication(formData) {
  const payload = {
    ...formData,
    submittedAt: new Date().toISOString(),
    status: 'pending',
  };

  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_DRAFT_KEY, JSON.stringify(payload));
  }

  try {
    const { headers, token } = await getAuthHeaders();
    if (token) {
      const applyPayload = {
        ...payload,
        legal_name: formData.legal_name || formData.organization?.legalName || '',
        organization_type: formData.organization_type || formData.organization?.type || '',
        primary_country: formData.primary_country || formData.organization?.country || '',
        representative_full_name:
          formData.representative_full_name || formData.representative?.fullName || '',
        representative_title:
          formData.representative_title || formData.representative?.title || '',
        representative_email:
          formData.representative_email || formData.representative?.email || '',
        representative_id_url:
          formData.representative_id_url || formData.evidence?.representativeId?.url || '',
        certificate_of_incorporation_url:
          formData.certificate_of_incorporation_url ||
          formData.evidence?.certificateOfIncorporation?.url ||
          '',
      };

      const res = await fetch(`${BASE_URL}/creator/organization/apply`, {
        method: 'POST',
        headers,
        body: JSON.stringify(applyPayload),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.error || result.message || `Application failed (${res.status})`);
      }
      return result;
    }
  } catch (err) {
    console.warn('Backend submit error:', err);
    throw err;
  }

  return { success: true, status: 'pending', data: payload };
}

/**
 * Respond to an information request from reviewers.
 */
export async function respondToInfoRequest(applicationId, updatePayload) {
  const fullPayload = {
    ...updatePayload,
    status: 'pending',
    respondedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_DRAFT_KEY, JSON.stringify(fullPayload));
  }

  try {
    const { headers, token } = await getAuthHeaders();
    if (token) {
      const res = await fetch(`${BASE_URL}/organization/verification/respond-info`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ applicationId, ...fullPayload }),
      });
      if (res.ok) {
        return await res.json();
      }
    }
  } catch (err) {
    console.warn('Backend respond-info endpoint pending backend deployment:', err);
  }

  return { success: true, status: 'pending', data: fullPayload };
}
