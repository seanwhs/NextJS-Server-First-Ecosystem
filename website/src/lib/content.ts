// Content manifest access + full-text search over the single-source markdown.
export type ContentItem = {
  slug: string;
  title: string;
  file: string;
  collection: 'book' | 'tutorials' | 'workbook' | 'guides';
  section: string;
  description?: string;
  prereqs?: string[];
};

export type Manifest = {
  generatedAt: string;
  title: string;
  collections: ContentItem[];
  downloads: { label: string; file: string; kind: string }[];
};

const cache = new Map<string, string>();

export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return `${base}${path.replace(/^\//, '')}`;
}

export async function fetchManifest(): Promise<Manifest> {
  const res = await fetch(assetUrl('content/manifest.json'));
  if (!res.ok) throw new Error(`manifest missing (${res.status})`);
  return res.json();
}

export async function fetchDoc(file: string): Promise<string> {
  const cached = cache.get(file);
  if (cached) return cached;
  const res = await fetch(assetUrl(`content/${file}`));
  if (!res.ok) throw new Error(`doc missing: ${file}`);
  const text = await res.text();
  cache.set(file, text);
  return text;
}

export type SearchHit = { item: ContentItem; snippet: string; score: number };

export async function searchContent(manifest: Manifest, query: string): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const item of manifest.collections) {
    const text = (await fetchDoc(item.file)).toLowerCase();
    const titleHit = item.title.toLowerCase().includes(q) ? 3 : 0;
    const firstIdx = text.indexOf(q);
    if (titleHit === 0 && firstIdx === -1) continue;
    const occurrences = firstIdx === -1 ? 0 : text.split(q).length - 1;
    const snippet = firstIdx === -1
      ? item.description ?? ''
      : text.slice(Math.max(0, firstIdx - 60), firstIdx + 90).replace(/\s+/g, ' ');
    hits.push({ item, snippet: `…${snippet}…`, score: titleHit + occurrences });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 12);
}
