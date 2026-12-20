import React, { useState } from 'react';
import { Field, SelectInput, StepHeader, TextArea, TextInput } from './ui';

// Original list plus common Cameroonian languages.
const standardLanguages = ['English', 'French', 'Pidgin', 'Duala', 'Ewondo', 'Fulfulde', 'Bassa', 'Swahili', 'Yoruba', 'Igbo', 'Hausa', 'Zulu', 'Amharic', 'Arabic'];

const Step3Professional = ({ data, updateData, errors = {} }) => {
    const [isCustomLanguage, setIsCustomLanguage] = useState(
        Boolean(data.languages) && !standardLanguages.includes(data.languages)
    );

    const handleChange = (e) => {
        const { name, value } = e.target;
        updateData({ [name]: value });
    };

    const handleSelectChange = (e) => {
        const value = e.target.value;
        if (value === '__other') {
            setIsCustomLanguage(true);
            updateData({ languages: '' });
        } else {
            setIsCustomLanguage(false);
            updateData({ languages: value });
        }
    };

    return (
        <div>
            <StepHeader
                title="Your experience"
                description="Help reviewers understand your background and the kind of work you create."
            />

            <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2">
                <Field label="Main language" htmlFor="languages" error={errors.languages}>
                    <SelectInput
                        id="languages"
                        value={isCustomLanguage ? '__other' : (data.languages || '')}
                        onChange={handleSelectChange}
                        error={!isCustomLanguage && errors.languages}
                    >
                        <option value="" disabled>Select a language</option>
                        {standardLanguages.map((l) => <option key={l} value={l}>{l}</option>)}
                        <option value="__other">Other</option>
                    </SelectInput>
                    {isCustomLanguage && (
                        <TextInput
                            name="languages"
                            value={data.languages || ''}
                            onChange={handleChange}
                            placeholder="Enter the language"
                            className="mt-2"
                            error={errors.languages}
                            autoFocus
                        />
                    )}
                </Field>

                <Field label="Years of experience" htmlFor="experienceTime" required error={errors.experienceTime}>
                    <TextInput id="experienceTime" name="experienceTime" value={data.experienceTime || ''} onChange={handleChange} placeholder="e.g. 5 years" error={errors.experienceTime} />
                </Field>

                <Field
                    label="Professional bio"
                    htmlFor="professionalBio"
                    required
                    hint="Your inspirations, notable work, and what you want to share on SawaFlix."
                    error={errors.bio}
                    className="@2xl:col-span-2"
                >
                    <TextArea id="professionalBio" name="bio" rows={5} value={data.bio || ''} onChange={handleChange} placeholder="Tell us about your creative journey…" error={errors.bio} />
                </Field>
            </div>
        </div>
    );
};

export default Step3Professional;
