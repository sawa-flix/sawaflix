// Values must match the admin backend's POST /api/organizations/apply enum
// (and the admin verification queue's organization categories).
export const ORGANIZATION_TYPES = [
  { value: 'Film Studio', label: 'Film / Production Studio' },
  { value: 'Record Label', label: 'Record Label' },
  { value: 'TV/Radio Network', label: 'TV / Radio Network' },
  { value: 'Media House', label: 'Media House' },
  { value: 'News/Media', label: 'News / Media Publisher' },
  { value: 'Podcast Network', label: 'Podcast Network' },
  { value: 'Cultural Collective', label: 'Cultural Collective / Institution' },
  { value: 'Other', label: 'Other Organization' },
];

// Older drafts saved before the types were aligned with the backend.
export const LEGACY_ORGANIZATION_TYPE_MAP = {
  production_company: 'Film Studio',
  record_label: 'Record Label',
  media_house: 'Media House',
  collective: 'Cultural Collective',
  cultural_institution: 'Cultural Collective',
  corporation: 'Other',
  non_profit: 'Other',
  other: 'Other',
};

export const INITIAL_SECTOR_LIST = [
  { id: 'film', label: 'Film / movie production' },
  { id: 'music', label: 'Music / record label' },
  { id: 'collective', label: 'Individual artist or collective' },
  { id: 'news_media', label: 'News / media publisher' },
  { id: 'tv_radio', label: 'Television / radio' },
  { id: 'podcast', label: 'Podcast' },
  { id: 'storytelling', label: 'Storytelling / cultural organization' },
  { id: 'comedy', label: 'Comedy' },
  { id: 'food_lifestyle', label: 'Food / lifestyle' },
  { id: 'dance', label: 'Dance' },
  { id: 'poetry', label: 'Poetry' },
  { id: 'visual_arts', label: 'Visual arts' },
  { id: 'other', label: 'Other' },
];

export const DOCUMENT_TYPES = [
  { id: 'certificate_of_incorporation', label: 'Certificate of Incorporation / Registration' },
  { id: 'tax_certificate', label: 'Tax Identification Document' },
  { id: 'letter_of_authority', label: 'Letter of Representation / Authorization' },
  { id: 'rep_id', label: 'Authorized Representative National ID / Passport' },
];
