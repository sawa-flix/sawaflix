import React, { useState } from 'react';
import { Link2 } from 'lucide-react';
import { uploadFile } from '../../lib/verification';
import { Divider, FieldError, FileField, StepHeader, controlClass } from './ui';

// Brand glyphs (monochrome, inherit text colour).
const glyph = (d) => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={d} /></svg>
);

// Order matters: links are stored by index.
const PLATFORMS = [
    {
        id: 'youtube',
        name: 'YouTube',
        placeholder: 'youtube.com/@yourchannel',
        icon: glyph('M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.5 12 3.5 12 3.5s-7.505 0-9.377.55a3.016 3.016 0 0 0-2.122 2.136C0 8.07 0 12 0 12s0 3.93.501 5.814a3.016 3.016 0 0 0 2.122 2.136c1.872.55 9.377.55 9.377.55s7.505 0 9.377-.55a3.016 3.016 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'),
    },
    {
        id: 'spotify',
        name: 'Spotify',
        placeholder: 'open.spotify.com/artist/…',
        icon: glyph('M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z'),
    },
    {
        id: 'instagram',
        name: 'Instagram',
        placeholder: 'instagram.com/yourname',
        icon: glyph('M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z'),
    },
    {
        id: 'tiktok',
        name: 'TikTok',
        placeholder: 'tiktok.com/@yourname',
        icon: glyph('M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 2.23-1.11 4.46-2.9 5.81-1.66 1.25-3.8 1.63-5.83 1.2-2.03-.43-3.8-1.65-4.83-3.41-1.1-1.85-1.24-4.2-.33-6.14 1.02-2.2 3.12-3.72 5.49-4.05v4.11c-1.07.15-2.09.7-2.67 1.59-.57.88-.71 2.05-.31 3.04.4.98 1.34 1.68 2.37 1.83 1.05.15 2.16-.14 2.88-.88.75-.77 1.08-1.89 1.06-2.98.02-3.95.01-7.9 0-11.85h-2.98V.02z'),
    },
    {
        id: 'other',
        name: 'Other',
        placeholder: 'Website or any other link',
        icon: <Link2 size={16} aria-hidden />,
    },
];

const DOCUMENTS = [
    { type: 'selfie', title: 'Selfie', required: true, accept: 'image/*', hint: 'A clear, well-lit photo of your face. JPG or PNG.' },
    { type: 'national_id', title: 'Government ID', required: true, accept: 'image/*,.pdf', hint: 'Passport, national ID card or driver’s licence. Image or PDF.' },
    { type: 'endorsement_letter', title: 'Endorsement letter', required: false, accept: 'image/*,.pdf', hint: 'From an agency, label or verified creator. Image or PDF.' },
];

const Step4Portfolio = ({ data, documents, updatePortfolio, updateDocuments, errors = {}, showModal }) => {
    const [uploading, setUploading] = useState({});

    const handleFileUpload = async (type, file) => {
        setUploading(prev => ({ ...prev, [type]: true }));
        try {
            const { url } = await uploadFile(file, type);
            updateDocuments({ [`${type}_url`]: url, [`${type}_name`]: file.name });
        } catch (error) {
            console.error("Upload failed", error);
            showModal('error', 'Upload failed', error.message || 'We could not upload your file. Please try again.');
        } finally {
            setUploading(prev => ({ ...prev, [type]: false }));
        }
    };

    const setLink = (index, value) => {
        const newLinks = [...(data.links || ['', '', '', '', ''])];
        newLinks[index] = value;
        updatePortfolio({ links: newLinks });
    };

    return (
        <div>
            <StepHeader
                title="Documents & links"
                description="Upload your verification documents and share where people can find your work."
            />

            <div className="space-y-3">
                {DOCUMENTS.map((doc) => (
                    <FileField
                        key={doc.type}
                        label={doc.title}
                        required={doc.required}
                        optional={!doc.required}
                        hint={doc.hint}
                        accept={doc.accept}
                        uploading={!!uploading[doc.type]}
                        file={documents[`${doc.type}_url`] ? { name: documents[`${doc.type}_name`] || 'File uploaded' } : null}
                        onSelect={(file) => handleFileUpload(doc.type, file)}
                        onRemove={() => updateDocuments({ [`${doc.type}_url`]: null, [`${doc.type}_name`]: null })}
                        error={errors[doc.type]}
                    />
                ))}
            </div>

            <Divider />

            <div>
                <h3 className="text-sm font-semibold">Links to your work</h3>
                <p className="mt-1 mb-4 text-sm text-[color:var(--muted-foreground)]">Add at least one profile where reviewers can see what you create.</p>

                <div className="space-y-2.5">
                    {PLATFORMS.map((platform, index) => (
                        <div key={platform.id} className="relative">
                            <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-[color:var(--muted-foreground)]">
                                {platform.icon}
                            </span>
                            <input
                                type="url"
                                inputMode="url"
                                aria-label={`${platform.name} link`}
                                value={(data.links && data.links[index]) || ''}
                                onChange={(e) => setLink(index, e.target.value)}
                                placeholder={platform.placeholder}
                                className={`${controlClass(!!errors.links)} h-11 pl-11`}
                            />
                        </div>
                    ))}
                </div>
                <FieldError message={errors.links} />
            </div>
        </div>
    );
};

export default Step4Portfolio;
