'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Step1Category from './Step1Category';
import Step2Identity from './Step2Identity';
import Step3Professional from './Step3Professional';
import Step4Portfolio from './Step4Portfolio';
import Step5Summary from './Step5Summary';
import { getDraft, saveDraft, submitVerification } from '../../lib/verification';
import StatusModal from '../Dashboard/StatusModal';
import { Button, LoadingState, OnboardingPage, WizardShell } from './ui';

const steps = [
    { id: 1, title: 'Category' },
    { id: 2, title: 'Identity' },
    { id: 3, title: 'Experience' },
    { id: 4, title: 'Documents & links' },
    { id: 5, title: 'Review' },
];

const CreatorWizard = ({ onChangeTrack }) => {
    const router = useRouter();
    const [currentStep, setCurrentStep] = useState(1);
    const [formData, setFormData] = useState({
        category: '',
        identity: {},
        professional: {},
        portfolio: { recordings: [], links: [] },
        documents: { selfie_url: null, selfie_name: null, national_id_url: null, national_id_name: null, endorsement_letter_url: null, endorsement_letter_name: null }
    });
    const [isLoaded, setIsLoaded] = useState(false);
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const [modal, setModal] = useState({ isOpen: false, type: 'success', title: '', message: '' });

    useEffect(() => {
        const loadDraft = async () => {
            try {
                const draft = await getDraft();
                if (draft && draft.data) {
                    const { category, status, formData: savedData } = draft.data;

                    // Redirect if already submitted or processed
                    if (status === 'pending') {
                        router.push('/creator/pending');
                        return;
                    } else if (status === 'approved' || status === 'rejected') {
                        router.push('/creator-dashboard');
                        return;
                    }

                    if (savedData) {
                        setFormData(prev => ({ ...prev, ...savedData }));
                        setCurrentStep(savedData.step || 1);
                    } else if (category) {
                        setFormData(prev => ({ ...prev, category }));
                    }
                }
            } catch (e) {
                console.error("Failed to load draft", e);
            } finally {
                setIsLoaded(true);
            }
        };
        loadDraft();
    }, [router]);

    const persistDraft = async (step, data) => {
        try {
            await saveDraft({
                category: data.category || 'unspecified',
                form_data: { ...data, step }
            });
        } catch (e) {
            console.error("Failed to save draft", e);
        }
    };

    const updateFormData = (key, data) => {
        setFormData(prev => ({
            ...prev,
            [key]: { ...prev[key], ...data }
        }));
        // Clear errors for changed fields
        const changedFields = Object.keys(data);
        setErrors(prev => {
            const next = { ...prev };
            changedFields.forEach(f => delete next[f]);
            return next;
        });
    };

    const handleStep1Update = (data) => {
        setFormData(prev => ({ ...prev, ...data }));
        if (data.category) setErrors(prev => { const n = { ...prev }; delete n.category; return n; });
    };

    const validateStep = (step) => {
        const newErrors = {};

        if (step === 1) {
            if (!formData.category) newErrors.category = "Choose the category that best describes your work.";
        } else if (step === 2) {
            const id = formData.identity || {};
            if (!id.legalName) newErrors.legalName = "Enter your legal name.";
            if (!id.creatorName) newErrors.creatorName = "Enter your creator name.";
            if (!id.ethnicGroup) newErrors.ethnicGroup = "Choose your community.";
            if (!id.dateOfBirth) newErrors.dateOfBirth = "Enter your date of birth.";
            if (!id.stage_name) newErrors.stage_name = "Enter your stage name.";
            if (!id.bio) newErrors.bio = "Write a short personal bio.";
        } else if (step === 3) {
            const pro = formData.professional || {};
            if (!pro.experienceTime) newErrors.experienceTime = "Tell us how long you have been creating.";
            if (!pro.bio || pro.bio.length < 10) newErrors.bio = "Your professional bio needs at least 10 characters.";
        } else if (step === 4) {
            if (!formData.documents?.national_id_url) newErrors.national_id = "Upload a government ID to continue.";
            if (!formData.documents?.selfie_url) newErrors.selfie = "Upload a selfie to continue.";

            const validLinks = formData.portfolio?.links?.filter(l => l && l.trim() !== '') || [];
            if (validLinks.length === 0) {
                newErrors.links = "Add at least one link to your work.";
            }
        } else if (step === 5) {
            if (!confirmed) newErrors.confirmed = "Please confirm your details before submitting.";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const scrollToTop = () => {
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleNext = async () => {
        if (validateStep(currentStep)) {
            const nextStep = Math.min(currentStep + 1, steps.length);
            setCurrentStep(nextStep);
            scrollToTop();
            await persistDraft(nextStep, formData);
        }
    };

    const handleBack = async () => {
        const prevStep = Math.max(currentStep - 1, 1);
        setCurrentStep(prevStep);
        setErrors({});
        scrollToTop();
        await persistDraft(prevStep, formData);
    };

    const goToStep = (step) => {
        setCurrentStep(step);
        setErrors({});
        scrollToTop();
    };

    const handleSubmit = async () => {
        if (!validateStep(5)) return;
        setIsSubmitting(true);
        try {
            await submitVerification({
                category: formData.category,
                form_data: {
                    identity: formData.identity,
                    professional: formData.professional,
                    documents: {
                        selfie_url: formData.documents.selfie_url,
                        national_id_url: formData.documents.national_id_url,
                        endorsement_letter_url: formData.documents.endorsement_letter_url
                    },
                    links: formData.portfolio?.links?.filter(l => l && l.trim() !== '') || []
                }
            });

            setModal({
                isOpen: true,
                type: 'success',
                title: 'Application received',
                message: 'Thanks for applying to become a SawaFlix creator. Our team will review your application within 5 business days.'
            });
        } catch (error) {
            console.error("Submission failed:", error);
            setIsSubmitting(false);
            setModal({
                isOpen: true,
                type: 'error',
                title: 'Submission failed',
                message: 'We could not submit your application. Check your connection and try again.'
            });
        }
    };

    const handleModalClose = () => {
        if (modal.type === 'success') {
            window.location.href = '/dashboard';
        } else {
            setModal(prev => ({ ...prev, isOpen: false }));
        }
    };

    const showModal = (type, title, message) => {
        setModal({ isOpen: true, type, title, message });
    };

    const isLastStep = currentStep === steps.length;

    return (
        <OnboardingPage
            title="Creator application"
            description="Tell us about yourself and your work. We use this to verify your identity and set up your creator profile."
            aside={onChangeTrack && (
                <Button variant="ghost" onClick={onChangeTrack} className="h-9 px-3 text-xs">
                    <ArrowLeft size={14} /> Change application type
                </Button>
            )}
        >
            {!isLoaded ? (
                <LoadingState label="Loading your application…" />
            ) : (
                <WizardShell
                    steps={steps}
                    currentStep={currentStep}
                    footer={
                        <>
                            {currentStep > 1 ? (
                                <Button variant="ghost" onClick={handleBack} disabled={isSubmitting}>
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
                            {currentStep === 1 && (
                                <Step1Category data={formData} updateData={handleStep1Update} errors={errors} />
                            )}
                            {currentStep === 2 && (
                                <Step2Identity data={formData.identity} updateData={(d) => updateFormData('identity', d)} errors={errors} />
                            )}
                            {currentStep === 3 && (
                                <Step3Professional data={formData.professional} updateData={(d) => updateFormData('professional', d)} errors={errors} />
                            )}
                            {currentStep === 4 && (
                                <Step4Portfolio data={formData.portfolio} documents={formData.documents} updatePortfolio={(d) => updateFormData('portfolio', d)} updateDocuments={(d) => updateFormData('documents', d)} errors={errors} showModal={showModal} />
                            )}
                            {currentStep === 5 && (
                                <Step5Summary
                                    formData={formData}
                                    onEdit={goToStep}
                                    confirmed={confirmed}
                                    onConfirmChange={(value) => {
                                        setConfirmed(value);
                                        if (value) setErrors(prev => { const n = { ...prev }; delete n.confirmed; return n; });
                                    }}
                                    errors={errors}
                                />
                            )}
                        </motion.div>
                    </AnimatePresence>
                </WizardShell>
            )}

            <StatusModal
                isOpen={modal.isOpen}
                onClose={handleModalClose}
                type={modal.type}
                title={modal.title}
                message={modal.message}
                actionText={modal.type === 'success' ? 'Go to dashboard' : 'Try again'}
            />
        </OnboardingPage>
    );
};

export default CreatorWizard;
