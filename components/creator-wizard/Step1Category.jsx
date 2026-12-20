import React from 'react';
import { BookOpen, Clapperboard, Laugh, Music, UtensilsCrossed } from 'lucide-react';
import { ChoiceCard, FieldError, StepHeader } from './ui';

// Ids are stored with the application and mapped to admin categories by the backend.
const categories = [
    { id: 'music', label: 'Music', description: 'Artists, bands, producers and DJs', icon: Music },
    { id: 'film', label: 'Film', description: 'Actors, directors and filmmakers', icon: Clapperboard },
    { id: 'comedy', label: 'Comedy', description: 'Stand-up, sketches and skits', icon: Laugh },
    { id: 'storyteller', label: 'Traditional storyteller', description: 'Folklore, oral history and proverbs', icon: BookOpen },
    { id: 'lifestyle', label: 'Food & lifestyle', description: 'Cooking, fashion and everyday culture', icon: UtensilsCrossed },
];

const Step1Category = ({ data, updateData, errors = {} }) => {
    return (
        <div>
            <StepHeader
                title="What kind of creator are you?"
                description="Pick the category that best describes most of your work. You can publish other kinds of content later."
            />

            <div role="radiogroup" aria-label="Creator category" className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
                {categories.map((cat) => (
                    <ChoiceCard
                        key={cat.id}
                        selected={data.category === cat.id}
                        onClick={() => updateData({ category: cat.id })}
                        icon={cat.icon}
                        title={cat.label}
                        description={cat.description}
                        error={!!errors.category}
                    />
                ))}
            </div>
            <FieldError message={errors.category} />
        </div>
    );
};

export default Step1Category;
