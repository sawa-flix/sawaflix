'use client';

export const CAMEROON_REGIONS = ['Adamawa', 'Centre', 'East', 'Far North', 'Littoral', 'North', 'North West', 'West', 'South', 'South West'] as const;

function normalizeRegion(value: string) {
  const normalized = value.toLowerCase().replace(/[\s-]/g, '');
  return CAMEROON_REGIONS.find((region) => region.toLowerCase().replace(/\s/g, '') === normalized) ?? '';
}

export function CameroonRegionSelect({ value, onChange, className }: { value: string; onChange: (value: string) => void; className?: string }) {
  return <select aria-label="Region in Cameroon" value={normalizeRegion(value)} onChange={(event) => onChange(event.target.value)} className={className}>
    <option value="">Select a region</option>
    {CAMEROON_REGIONS.map((region) => <option key={region} value={region}>{region}</option>)}
  </select>;
}
