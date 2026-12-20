import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { Field, Notice, SelectInput, StepHeader, TextArea, TextInput } from './ui';

// Common Cameroonian communities; "Other" lets the applicant type their own.
const standardEthnicGroups = ['Bamiléké', 'Beti', 'Kirdi', 'Sawa', 'Fulani', 'Tikar', 'Bassa', 'Bakweri', 'Maka', 'Douala'];

const Step2Identity = ({ data, updateData, errors = {} }) => {
    const [isCustomEthnic, setIsCustomEthnic] = useState(
        Boolean(data.ethnicGroup) && !standardEthnicGroups.includes(data.ethnicGroup)
    );

    const handleChange = (e) => {
        const { name, value } = e.target;
        updateData({ [name]: value });
    };

    const handleSelectChange = (e) => {
        const value = e.target.value;
        if (value === '__other') {
            setIsCustomEthnic(true);
            updateData({ ethnicGroup: '' });
        } else {
            setIsCustomEthnic(false);
            updateData({ ethnicGroup: value });
        }
    };

    return (
        <div>
            <StepHeader
                title="About you"
                description="We use your legal details to verify your identity. Only your stage name and bio appear on your public profile."
            />

            <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2">
                <Field label="Legal name" htmlFor="legalName" required error={errors.legalName}>
                    <TextInput id="legalName" name="legalName" value={data.legalName || ''} onChange={handleChange} placeholder="As it appears on your ID" autoComplete="name" error={errors.legalName} />
                </Field>

                <Field label="Date of birth" htmlFor="dateOfBirth" required error={errors.dateOfBirth}>
                    <TextInput id="dateOfBirth" type="date" name="dateOfBirth" value={data.dateOfBirth || ''} onChange={handleChange} error={errors.dateOfBirth} />
                </Field>

                <Field label="Stage name" htmlFor="stage_name" required hint="Shown on your public profile." error={errors.stage_name}>
                    <TextInput id="stage_name" name="stage_name" value={data.stage_name || ''} onChange={handleChange} placeholder="e.g. Mama Sawa" error={errors.stage_name} />
                </Field>

                <Field label="Creator name" htmlFor="creatorName" required hint="Your main handle on other platforms." error={errors.creatorName}>
                    <TextInput id="creatorName" name="creatorName" value={data.creatorName || ''} onChange={handleChange} placeholder="e.g. @mamasawa" error={errors.creatorName} />
                </Field>

                <Field label="Community / ethnic group" htmlFor="ethnicGroup" required error={errors.ethnicGroup} className="@2xl:col-span-2">
                    <SelectInput
                        id="ethnicGroup"
                        value={isCustomEthnic ? '__other' : (data.ethnicGroup || '')}
                        onChange={handleSelectChange}
                        error={!isCustomEthnic && errors.ethnicGroup}
                    >
                        <option value="" disabled>Select your community</option>
                        {standardEthnicGroups.map((g) => <option key={g} value={g}>{g}</option>)}
                        <option value="__other">Other</option>
                    </SelectInput>
                    {isCustomEthnic && (
                        <TextInput
                            name="ethnicGroup"
                            value={data.ethnicGroup || ''}
                            onChange={handleChange}
                            placeholder="Enter your community"
                            className="mt-2"
                            error={errors.ethnicGroup}
                            autoFocus
                        />
                    )}
                </Field>

                <Field label="Personal bio" htmlFor="identityBio" required error={errors.bio} className="@2xl:col-span-2">
                    <TextArea id="identityBio" name="bio" value={data.bio || ''} onChange={handleChange} placeholder="A few sentences about who you are and where you come from." error={errors.bio} />
                </Field>
            </div>

            <Notice icon={Lock} className="mt-7">
                Your legal name and date of birth are stored securely and only used for verification.
            </Notice>
        </div>
    );
};

export default Step2Identity;
