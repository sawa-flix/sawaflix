import React from 'react';
import { Checkbox, StepHeader, SummaryCard, SummaryRow } from './ui';

const CATEGORY_LABELS = {
    music: 'Music',
    film: 'Film',
    comedy: 'Comedy',
    storyteller: 'Traditional storyteller',
    lifestyle: 'Food & lifestyle',
};

const Step5Summary = ({ formData, onEdit, confirmed, onConfirmChange, errors = {} }) => {
    const { category, identity = {}, professional = {}, portfolio = {}, documents = {} } = formData;
    const links = (portfolio.links || []).filter((l) => l && l.trim() !== '');

    return (
        <div>
            <StepHeader
                title="Review your application"
                description="Check that everything is correct. You won’t be able to edit your application while it’s being reviewed."
            />

            <div className="space-y-4">
                <SummaryCard title="Category" onEdit={() => onEdit(1)}>
                    <SummaryRow label="Creator type">{CATEGORY_LABELS[category] || category}</SummaryRow>
                </SummaryCard>

                <SummaryCard title="About you" onEdit={() => onEdit(2)}>
                    <SummaryRow label="Legal name">{identity.legalName}</SummaryRow>
                    <SummaryRow label="Stage name">{identity.stage_name}</SummaryRow>
                    <SummaryRow label="Creator name">{identity.creatorName}</SummaryRow>
                    <SummaryRow label="Date of birth">{identity.dateOfBirth}</SummaryRow>
                    <SummaryRow label="Community">{identity.ethnicGroup}</SummaryRow>
                    <SummaryRow label="Personal bio">{identity.bio}</SummaryRow>
                </SummaryCard>

                <SummaryCard title="Experience" onEdit={() => onEdit(3)}>
                    <SummaryRow label="Main language">{professional.languages}</SummaryRow>
                    <SummaryRow label="Experience">{professional.experienceTime}</SummaryRow>
                    <SummaryRow label="Professional bio">{professional.bio}</SummaryRow>
                </SummaryCard>

                <SummaryCard title="Documents & links" onEdit={() => onEdit(4)}>
                    <SummaryRow label="Selfie">{documents.selfie_url ? (documents.selfie_name || 'Uploaded') : null}</SummaryRow>
                    <SummaryRow label="Government ID">{documents.national_id_url ? (documents.national_id_name || 'Uploaded') : null}</SummaryRow>
                    <SummaryRow label="Endorsement letter">{documents.endorsement_letter_url ? (documents.endorsement_letter_name || 'Uploaded') : null}</SummaryRow>
                    <SummaryRow label="Links">
                        {links.length > 0 ? (
                            <ul className="space-y-1">
                                {links.map((link) => <li key={link} className="truncate">{link}</li>)}
                            </ul>
                        ) : null}
                    </SummaryRow>
                </SummaryCard>
            </div>

            <div className="mt-6">
                <Checkbox checked={confirmed} onChange={onConfirmChange} error={errors.confirmed}>
                    I confirm that the information I’ve provided is accurate and I agree to the SawaFlix Terms of Service.
                </Checkbox>
            </div>
        </div>
    );
};

export default Step5Summary;
