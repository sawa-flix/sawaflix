/** Existing users often have social_links = [] rather than an object. */
export function normalizeSocialLinks(value: unknown): Record<string, string> {
  if (!value || Array.isArray(value) || typeof value !== 'object') return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] =>
      typeof entry[1] === 'string'
    )
  );
}
