// Server-only. Never import this from a Client Component — it reads the
// DeepL secret key and must not be bundled into browser JS.

type TargetLang = 'EN' | 'FR';

const API_URL = (apiKey: string) =>
  apiKey.endsWith(':fx') ? 'https://api-free.deepl.com/v2/translate' : 'https://api.deepl.com/v2/translate';

// In-memory cache, scoped to this server process. Good enough to avoid
// re-translating the same video title/description on every request within
// a deploy's lifetime; doesn't survive restarts or span multiple instances.
// If traffic grows enough for that to matter, swap this Map for Redis.
const cache = new Map<string, string>();

const CHUNK_SIZE = 50; // DeepL free-tier batch ceiling, applied defensively.

export async function translateTexts(texts: string[], targetLang: TargetLang): Promise<string[]> {
  const apiKey = process.env.DEEPL_API_KEY;
  if (!apiKey || texts.length === 0) return texts;

  const results: string[] = new Array(texts.length);
  const toFetch: { index: number; text: string }[] = [];

  texts.forEach((text, index) => {
    if (!text || !text.trim()) {
      results[index] = text;
      return;
    }
    const cached = cache.get(`${targetLang}:${text}`);
    if (cached !== undefined) {
      results[index] = cached;
    } else {
      toFetch.push({ index, text });
    }
  });

  for (let i = 0; i < toFetch.length; i += CHUNK_SIZE) {
    const chunk = toFetch.slice(i, i + CHUNK_SIZE);
    try {
      const response = await fetch(API_URL(apiKey), {
        method: 'POST',
        headers: {
          Authorization: `DeepL-Auth-Key ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: chunk.map((c) => c.text),
          target_lang: targetLang,
        }),
      });

      if (!response.ok) {
        chunk.forEach((c) => { results[c.index] = c.text; });
        continue;
      }

      const data: { translations?: { text: string }[] } = await response.json();
      chunk.forEach((c, i2) => {
        const translated = data.translations?.[i2]?.text ?? c.text;
        results[c.index] = translated;
        cache.set(`${targetLang}:${c.text}`, translated);
      });
    } catch {
      // Never throw — a translation hiccup should fall back to the
      // original text, not break the page it's rendering on.
      chunk.forEach((c) => { results[c.index] = c.text; });
    }
  }

  return results;
}
