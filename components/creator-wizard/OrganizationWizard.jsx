'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Info } from 'lucide-react';
import {
  ORGANIZATION_TYPES,
  INITIAL_SECTOR_LIST,
  DOCUMENT_TYPES,
} from '@/constants/organizationVerification';
import {
  getOrganizationApplication,
  saveOrganizationDraft,
  uploadEvidenceDocument,
  submitOrganizationApplication,
  toBackendOrganizationType,
} from '@/lib/organizationVerification';
import {
  Button,
  Checkbox,
  Chip,
  Field,
  FieldError,
  FileField,
  LoadingState,
  Notice,
  OnboardingPage,
  SelectInput,
  StepHeader,
  SummaryCard,
  SummaryRow,
  TextArea,
  TextInput,
  WizardShell,
} from './ui';

const STEPS = [
  { id: 1, title: 'Organization' },
  { id: 2, title: 'Registration' },
  { id: 3, title: 'Representative' },
  { id: 4, title: 'Public presence' },
  { id: 5, title: 'Content' },
  { id: 6, title: 'Documents' },
  { id: 7, title: 'Review & submit' },
];

const DOCUMENT_HINTS = {
  certificate_of_incorporation: 'Issued by your national business registry.',
  tax_certificate: 'Shows your tax identification number.',
  letter_of_authority: 'Confirms the representative may act for the organization.',
  rep_id: 'Passport or national ID of the representative.',
};

const typeLabel = (value) => ORGANIZATION_TYPES.find((t) => t.value === value)?.label || value;

export default function OrganizationWizard() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [formData, setFormData] = useState({
    organization: {
      legalName: '',
      brandName: '',
      organizationType: '',
      sectors: [],
      otherSector: '',
    },
    registration: {
      country: '',
      registrationNumber: '',
      taxId: '',
    },
    representative: {
      fullName: '',
      email: '',
      phone: '',
      title: '',
      preferredContact: 'email',
    },
    presence: {
      summary: '',
      website: '',
      socials: {
        instagram: '',
        youtube: '',
        linkedin: '',
        x: '',
      },
    },
    content: {
      intendedTypes: [],
      portfolioUrl: '',
      samplesSummary: '',
    },
    evidence: {},
    declaration: {
      authorized: false,
      acceptTerms: false,
      accuracyConfirmation: false,
    },
  });

  // Load existing draft or check status
  useEffect(() => {
    const checkDraft = async () => {
      try {
        const app = await getOrganizationApplication();
        if (app && app.data) {
          const { status, currentStep: savedStep, ...data } = app.data;
          if (status === 'pending' || status === 'info_requested' || status === 'rejected' || status === 'approved') {
            router.push('/creator/organization/status');
            return;
          }
          if (data.organization?.organizationType) {
            data.organization = {
              ...data.organization,
              organizationType: toBackendOrganizationType(data.organization.organizationType),
            };
          }
          setFormData((prev) => ({ ...prev, ...data }));
          if (savedStep) setCurrentStep(savedStep);
        }
      } catch (err) {
        console.error('Failed to load draft:', err);
      } finally {
        setIsLoaded(true);
      }
    };
    checkDraft();
  }, [router]);

  const clearError = (key) => {
    if (errors[key]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[key];
        return updated;
      });
    }
  };

  const updateSection = (section, key, value) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
    clearError(`${section}.${key}`);
  };

  const updateSocial = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      presence: {
        ...prev.presence,
        socials: { ...prev.presence.socials, [key]: value },
      },
    }));
  };

  const toggleSector = (sectorLabel) => {
    const current = formData.organization.sectors || [];
    const exists = current.includes(sectorLabel);
    const updated = exists ? current.filter((s) => s !== sectorLabel) : [...current, sectorLabel];
    updateSection('organization', 'sectors', updated);
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    try {
      await saveOrganizationDraft(formData, currentStep);
      setSaveSuccessNotice(true);
      setTimeout(() => setSaveSuccessNotice(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  // Step-by-step validations
  const validateCurrentStep = () => {
    const errs = {};
    if (currentStep === 1) {
      if (!formData.organization.legalName.trim()) errs['organization.legalName'] = 'Enter the registered legal name.';
      if (!formData.organization.organizationType) errs['organization.organizationType'] = 'Choose an organization type.';
      if (!formData.organization.sectors || formData.organization.sectors.length === 0) {
        errs['organization.sectors'] = 'Select at least one sector.';
      }
    } else if (currentStep === 2) {
      if (!formData.registration.country.trim()) errs['registration.country'] = 'Enter the country of registration.';
      if (!formData.registration.registrationNumber.trim()) errs['registration.registrationNumber'] = 'Enter the registration number.';
    } else if (currentStep === 3) {
      if (!formData.representative.fullName.trim()) errs['representative.fullName'] = 'Enter the representative’s full name.';
      if (!formData.representative.email.trim() || !/\S+@\S+\.\S+/.test(formData.representative.email)) {
        errs['representative.email'] = 'Enter a valid work email address.';
      }
      if (!formData.representative.title.trim()) errs['representative.title'] = 'Enter the representative’s job title.';
    } else if (currentStep === 4) {
      if (!formData.presence.summary.trim() || formData.presence.summary.trim().length < 30) {
        errs['presence.summary'] = 'Write at least 30 characters.';
      }
    } else if (currentStep === 6) {
      const docs = formData.evidence || {};
      if (!docs.certificate_of_incorporation) {
        errs['evidence.certificate_of_incorporation'] = 'The certificate of incorporation is required.';
      }
    } else if (currentStep === 7) {
      if (!formData.declaration.authorized) errs['declaration.authorized'] = 'Please confirm you are authorized.';
      if (!formData.declaration.acceptTerms) errs['declaration.acceptTerms'] = 'Please accept the terms.';
      if (!formData.declaration.accuracyConfirmation) errs['declaration.accuracyConfirmation'] = 'Please confirm the information is accurate.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const scrollToTop = () => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) return;
    await saveOrganizationDraft(formData, currentStep + 1);
    setCurrentStep((prev) => Math.min(prev + 1, STEPS.length));
    scrollToTop();
  };

  const handlePrev = () => {
    setErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    scrollToTop();
  };

  const goToStep = (step) => {
    setErrors({});
    setCurrentStep(step);
    scrollToTop();
  };

  const handleFileUpload = async (file, docId) => {
    setUploadingDoc(docId);
    try {
      const uploaded = await uploadEvidenceDocument(file, docId);
      setFormData((prev) => ({
        ...prev,
        evidence: {
          ...prev.evidence,
          [docId]: uploaded,
        },
      }));
      clearError(`evidence.${docId}`);
    } catch (err) {
      setErrors((prev) => ({ ...prev, [`evidence.${docId}`]: err.message }));
    } finally {
      setUploadingDoc(null);
    }
  };

  const removeDoc = (docId) => {
    setFormData((prev) => {
      const updated = { ...prev.evidence };
      delete updated[docId];
      return { ...prev, evidence: updated };
    });
  };

  const handleSubmit = async () => {
    if (!validateCurrentStep()) return;
    setSubmitError('');
    setIsSubmitting(true);
    try {
      await submitOrganizationApplication(formData);
      // Publishing tools unlock only after an admin approves the application.
      router.push('/creator/organization/status');
    } catch (err) {
      setSubmitError(err.message || 'Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const org = formData.organization;
  const reg = formData.registration;
  const rep = formData.representative;
  const presence = formData.presence;
  const content = formData.content;
  const isLastStep = currentStep === STEPS.length;

  return (
    <OnboardingPage
      title="Organization application"
      description="Register your studio, label, network or media house to publish on SawaFlix. Your progress is saved on this device."
      aside={
        isLoaded && (
          <Button variant="secondary" onClick={handleSaveDraft} loading={isSaving} className="h-9 px-4 text-xs">
            {saveSuccessNotice ? (<><Check size={14} /> Saved</>) : 'Save draft'}
          </Button>
        )
      }
    >
      {!isLoaded ? (
        <LoadingState label="Loading your application…" />
      ) : (
        <WizardShell
          steps={STEPS}
          currentStep={currentStep}
          footer={
            <>
              {currentStep > 1 ? (
                <Button variant="ghost" onClick={handlePrev} disabled={isSubmitting}>
                  <ArrowLeft size={16} /> Back
                </Button>
              ) : <span />}
              {isLastStep ? (
                <Button variant="accent" onClick={handleSubmit} loading={isSubmitting}>
                  {isSubmitting ? 'Submitting…' : 'Submit application'}
                </Button>
              ) : (
                <Button onClick={handleNext}>
                  Continue <ArrowRight size={16} />
                </Button>
              )}
            </>
          }
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentStep}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {/* STEP 1: ORGANIZATION */}
              {currentStep === 1 && (
                <div>
                  <StepHeader
                    title="About your organization"
                    description="Use the name exactly as it appears on your registration documents."
                  />
                  <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2">
                    <Field label="Legal name" htmlFor="legalName" required error={errors['organization.legalName']}>
                      <TextInput
                        id="legalName"
                        value={org.legalName}
                        onChange={(e) => updateSection('organization', 'legalName', e.target.value)}
                        placeholder="e.g. Sahel Media Productions Ltd."
                        error={errors['organization.legalName']}
                      />
                    </Field>
                    <Field label="Brand or public name" htmlFor="brandName" optional hint="If different from the legal name.">
                      <TextInput
                        id="brandName"
                        value={org.brandName}
                        onChange={(e) => updateSection('organization', 'brandName', e.target.value)}
                        placeholder="e.g. Sahel Studios"
                      />
                    </Field>
                    <Field label="Organization type" htmlFor="organizationType" required error={errors['organization.organizationType']} className="@2xl:col-span-2">
                      <SelectInput
                        id="organizationType"
                        value={org.organizationType}
                        onChange={(e) => updateSection('organization', 'organizationType', e.target.value)}
                        error={errors['organization.organizationType']}
                      >
                        <option value="" disabled>Select a type</option>
                        {ORGANIZATION_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </SelectInput>
                    </Field>
                  </div>

                  <div className="mt-7">
                    <p className="mb-1 text-sm font-medium text-[color:var(--foreground-secondary)]">
                      Content sectors <span className="text-[color:var(--primary)]" aria-hidden>*</span>
                    </p>
                    <p className="mb-3 text-xs text-[color:var(--muted-foreground)]">Select all that apply.</p>
                    <div className="flex flex-wrap gap-2">
                      {INITIAL_SECTOR_LIST.map((sector) => (
                        <Chip
                          key={sector.id}
                          selected={(org.sectors || []).includes(sector.label)}
                          onClick={() => toggleSector(sector.label)}
                        >
                          {sector.label}
                        </Chip>
                      ))}
                    </div>
                    <FieldError message={errors['organization.sectors']} />
                  </div>
                </div>
              )}

              {/* STEP 2: REGISTRATION */}
              {currentStep === 2 && (
                <div>
                  <StepHeader
                    title="Official registration"
                    description="We check these details against your registration documents."
                  />
                  <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2">
                    <Field label="Country of registration" htmlFor="country" required error={errors['registration.country']}>
                      <TextInput
                        id="country"
                        value={reg.country}
                        onChange={(e) => updateSection('registration', 'country', e.target.value)}
                        placeholder="e.g. Cameroon"
                        autoComplete="country-name"
                        error={errors['registration.country']}
                      />
                    </Field>
                    <Field label="Registration number" htmlFor="registrationNumber" required error={errors['registration.registrationNumber']}>
                      <TextInput
                        id="registrationNumber"
                        value={reg.registrationNumber}
                        onChange={(e) => updateSection('registration', 'registrationNumber', e.target.value)}
                        placeholder="e.g. RC/DLA/2021/B/1234"
                        error={errors['registration.registrationNumber']}
                      />
                    </Field>
                    <Field label="Tax identification number" htmlFor="taxId" optional className="@2xl:col-span-2">
                      <TextInput
                        id="taxId"
                        value={reg.taxId}
                        onChange={(e) => updateSection('registration', 'taxId', e.target.value)}
                        placeholder="e.g. M012345678901A"
                      />
                    </Field>
                  </div>
                </div>
              )}

              {/* STEP 3: REPRESENTATIVE */}
              {currentStep === 3 && (
                <div>
                  <StepHeader
                    title="Authorized representative"
                    description="This person manages the organization’s account and receives the invitation once you’re approved."
                  />
                  <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2">
                    <Field label="Full name" htmlFor="repName" required error={errors['representative.fullName']}>
                      <TextInput
                        id="repName"
                        value={rep.fullName}
                        onChange={(e) => updateSection('representative', 'fullName', e.target.value)}
                        placeholder="e.g. Amara Diallo"
                        autoComplete="name"
                        error={errors['representative.fullName']}
                      />
                    </Field>
                    <Field label="Job title" htmlFor="repTitle" required error={errors['representative.title']}>
                      <TextInput
                        id="repTitle"
                        value={rep.title}
                        onChange={(e) => updateSection('representative', 'title', e.target.value)}
                        placeholder="e.g. Managing Director"
                        autoComplete="organization-title"
                        error={errors['representative.title']}
                      />
                    </Field>
                    <Field label="Work email" htmlFor="repEmail" required hint="Use an address on your organization’s domain if you have one." error={errors['representative.email']}>
                      <TextInput
                        id="repEmail"
                        type="email"
                        value={rep.email}
                        onChange={(e) => updateSection('representative', 'email', e.target.value)}
                        placeholder="name@yourorganization.com"
                        autoComplete="email"
                        error={errors['representative.email']}
                      />
                    </Field>
                    <Field label="Phone or WhatsApp" htmlFor="repPhone" optional>
                      <TextInput
                        id="repPhone"
                        type="tel"
                        value={rep.phone}
                        onChange={(e) => updateSection('representative', 'phone', e.target.value)}
                        placeholder="+237 6 00 00 00 00"
                        autoComplete="tel"
                      />
                    </Field>
                  </div>
                </div>
              )}

              {/* STEP 4: PRESENCE */}
              {currentStep === 4 && (
                <div>
                  <StepHeader
                    title="Public presence"
                    description="Tell viewers who you are. This helps reviewers confirm your organization is active."
                  />
                  <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2">
                    <Field
                      label="About the organization"
                      htmlFor="summary"
                      required
                      hint={`${presence.summary.trim().length}/30 characters minimum`}
                      error={errors['presence.summary']}
                      className="@2xl:col-span-2"
                    >
                      <TextArea
                        id="summary"
                        rows={5}
                        value={presence.summary}
                        onChange={(e) => updateSection('presence', 'summary', e.target.value)}
                        placeholder="Your mission, your audience and the stories you tell."
                        error={errors['presence.summary']}
                      />
                    </Field>
                    <Field label="Website" htmlFor="website" optional>
                      <TextInput
                        id="website"
                        type="url"
                        value={presence.website}
                        onChange={(e) => updateSection('presence', 'website', e.target.value)}
                        placeholder="https://yourorganization.com"
                      />
                    </Field>
                    <Field label="YouTube channel" htmlFor="youtube" optional>
                      <TextInput
                        id="youtube"
                        type="url"
                        value={presence.socials.youtube}
                        onChange={(e) => updateSocial('youtube', e.target.value)}
                        placeholder="https://youtube.com/@yourchannel"
                      />
                    </Field>
                  </div>
                </div>
              )}

              {/* STEP 5: CONTENT */}
              {currentStep === 5 && (
                <div>
                  <StepHeader
                    title="Your content"
                    description="Give us an idea of what you plan to publish on SawaFlix."
                  />
                  <div className="space-y-5">
                    <Field label="Portfolio or catalog link" htmlFor="portfolioUrl" optional hint="A showreel, media kit, Vimeo or Google Drive folder.">
                      <TextInput
                        id="portfolioUrl"
                        type="url"
                        value={content.portfolioUrl}
                        onChange={(e) => updateSection('content', 'portfolioUrl', e.target.value)}
                        placeholder="https://"
                      />
                    </Field>
                    <Field label="Planned content" htmlFor="samplesSummary" optional>
                      <TextArea
                        id="samplesSummary"
                        value={content.samplesSummary}
                        onChange={(e) => updateSection('content', 'samplesSummary', e.target.value)}
                        placeholder="e.g. 2 feature films a year and a weekly comedy series."
                      />
                    </Field>
                  </div>
                </div>
              )}

              {/* STEP 6: DOCUMENTS */}
              {currentStep === 6 && (
                <div>
                  <StepHeader
                    title="Verification documents"
                    description="PDF, PNG, JPG or WEBP, up to 10 MB each. Only the SawaFlix review team can see them."
                  />
                  <div className="space-y-3">
                    {DOCUMENT_TYPES.map((doc) => {
                      const uploaded = formData.evidence?.[doc.id];
                      const required = doc.id === 'certificate_of_incorporation';
                      return (
                        <FileField
                          key={doc.id}
                          label={doc.label}
                          required={required}
                          optional={!required}
                          hint={DOCUMENT_HINTS[doc.id]}
                          accept=".pdf,image/png,image/jpeg,image/webp"
                          uploading={uploadingDoc === doc.id}
                          file={uploaded ? { name: uploaded.fileName || 'Document attached' } : null}
                          onSelect={(file) => handleFileUpload(file, doc.id)}
                          onRemove={() => removeDoc(doc.id)}
                          error={errors[`evidence.${doc.id}`]}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 7: REVIEW & DECLARATION */}
              {currentStep === 7 && (
                <div>
                  <StepHeader
                    title="Review and submit"
                    description="Check your details, then confirm the declarations below."
                  />

                  <div className="space-y-4">
                    <SummaryCard title="Organization" onEdit={() => goToStep(1)}>
                      <SummaryRow label="Legal name">{org.legalName}</SummaryRow>
                      <SummaryRow label="Brand name">{org.brandName}</SummaryRow>
                      <SummaryRow label="Type">{typeLabel(org.organizationType)}</SummaryRow>
                      <SummaryRow label="Sectors">{(org.sectors || []).join(', ')}</SummaryRow>
                    </SummaryCard>
                    <SummaryCard title="Registration" onEdit={() => goToStep(2)}>
                      <SummaryRow label="Country">{reg.country}</SummaryRow>
                      <SummaryRow label="Registration number">{reg.registrationNumber}</SummaryRow>
                      <SummaryRow label="Tax ID">{reg.taxId}</SummaryRow>
                    </SummaryCard>
                    <SummaryCard title="Representative" onEdit={() => goToStep(3)}>
                      <SummaryRow label="Name">{rep.fullName}</SummaryRow>
                      <SummaryRow label="Job title">{rep.title}</SummaryRow>
                      <SummaryRow label="Email">{rep.email}</SummaryRow>
                      <SummaryRow label="Phone">{rep.phone}</SummaryRow>
                    </SummaryCard>
                    <SummaryCard title="Documents" onEdit={() => goToStep(6)}>
                      {DOCUMENT_TYPES.map((doc) => (
                        <SummaryRow key={doc.id} label={doc.label}>
                          {formData.evidence?.[doc.id]?.fileName}
                        </SummaryRow>
                      ))}
                    </SummaryCard>
                  </div>

                  <div className="mt-6 space-y-3">
                    <Checkbox
                      checked={formData.declaration.authorized}
                      onChange={(v) => updateSection('declaration', 'authorized', v)}
                      error={errors['declaration.authorized']}
                    >
                      I am authorized to represent this organization and apply on its behalf.
                    </Checkbox>
                    <Checkbox
                      checked={formData.declaration.accuracyConfirmation}
                      onChange={(v) => updateSection('declaration', 'accuracyConfirmation', v)}
                      error={errors['declaration.accuracyConfirmation']}
                    >
                      The information and documents I’ve provided are authentic, accurate and current.
                    </Checkbox>
                    <Checkbox
                      checked={formData.declaration.acceptTerms}
                      onChange={(v) => updateSection('declaration', 'acceptTerms', v)}
                      error={errors['declaration.acceptTerms']}
                    >
                      I agree to the SawaFlix Creator Terms, Content Guidelines and Privacy Policy.
                    </Checkbox>
                  </div>

                  <Notice icon={Info} className="mt-6">
                    Publishing tools unlock once an administrator approves your application. We’ll let your representative know by email.
                  </Notice>

                  {submitError && (
                    <Notice tone="danger" title="We couldn’t submit your application" className="mt-4">
                      {submitError}
                    </Notice>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </WizardShell>
      )}
    </OnboardingPage>
  );
}
