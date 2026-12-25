import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchManifest, searchContent, type ContentItem, type Manifest, type SearchHit } from '../lib/content';
import { markVisited } from '../lib/tracker';
import { Badge } from '../components/ui/card';
import { Search } from 'lucide-react';

const COLLECTION_LABELS: Record<ContentItem['collection'], string> = {
  book: 'Main book',
  tutorials: 'Tutorial series',
  workbook: 'Companion workbook',
  guides: 'Trainer & student guides',
};

export default function Library() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [collection, setCollection] = useState<'all' | ContentItem['collection']>('all');
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[] | null>(null);

  useEffect(() => {
    fetchManifest().then(setManifest).catch((e) => setError(String(e)));
    markVisited('library');
  }, []);

  useEffect(() => {
    if (!manifest) return;
    if (query.trim().length < 2) { setHits(null); return; }
    let alive = true;
    searchContent(manifest, query).then((r) => { if (alive) setHits(r); });
    return () => { alive = false; };
  }, [manifest, query]);

  const grouped = useMemo(() => {
    if (!manifest) return [];
    const items = manifest.collections.filter((item) => collection === 'all' || item.collection === collection);
    const byCollection = new Map<ContentItem['collection'], ContentItem[]>();
    for (const item of items) {
      const list = byCollection.get(item.collection) ?? [];
      list.push(item);
      byCollection.set(item.collection, list);
    }
    return [...byCollection.entries()];
  }, [manifest, collection]);

  if (error) return <p role="alert">Failed to load the content manifest: {error}</p>;
  if (!manifest) return <p className="text-slate-400">Loading library…</p>;

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <h1 className="text-3xl font-extrabold">Library</h1>
        <p className="text-slate-300">
          {manifest.collections.length} documents from the single-source markdown — the same files that generate
          the books and PDFs. Toggle the reading depth in the header; the rigor filter applies at render.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search all content…"
              aria-label="Search all content"
              className="h-10 w-72 rounded-lg border border-slate-600 bg-slate-900 pl-9 pr-3 text-sm focus:border-accent"
            />
          </div>
          {(['all', 'book', 'tutorials', 'workbook', 'guides'] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={collection === c}
              onClick={() => setCollection(c)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${collection === c ? 'border-accent bg-accent-deep text-white' : 'border-slate-600 text-slate-300 hover:border-slate-400'}`}
            >
              {c === 'all' ? 'All' : COLLECTION_LABELS[c]}
            </button>
          ))}
        </div>
      </header>

      {hits && (
        <section aria-label="Search results" className="space-y-2">
          <h2 className="text-lg font-bold">Results for “{query}”</h2>
          {hits.length === 0 && <p className="text-slate-400">No matches. Try “cache”, “waterfall”, or “proxy”.</p>}
          {hits.map(({ item, snippet }) => (
            <Link key={item.slug} to={`/read/${item.collection}/${item.slug}`} className="block rounded-lg border border-slate-700 bg-surface/60 p-3 text-sm hover:border-accent">
              <span className="font-semibold text-accent">{item.title}</span>
              <span className="ml-2 text-xs text-slate-400">{COLLECTION_LABELS[item.collection]}</span>
              <p className="mt-1 text-slate-300">{snippet}</p>
            </Link>
          ))}
        </section>
      )}

      {!hits && grouped.map(([col, items]) => (
        <section key={col} aria-labelledby={`col-${col}`} className="space-y-3">
          <h2 id={`col-${col}`} className="text-xl font-bold">{COLLECTION_LABELS[col]}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <Link
                key={item.slug}
                to={`/read/${item.collection}/${item.slug}`}
                onClick={() => markVisited(`doc:${item.collection}/${item.slug}`)}
                className="group rounded-xl border border-slate-700 bg-surface/70 p-4 transition hover:border-accent-deep"
              >
                <Badge>{item.section}</Badge>
                <h3 className="mt-2 font-bold text-slate-100 group-hover:text-accent">{item.title}</h3>
                {item.description && <p className="mt-1 line-clamp-3 text-sm text-slate-400">{item.description}</p>}
                {item.prereqs && item.prereqs.length > 0 && (
                  <p className="mt-2 text-xs text-amber-300/90" title="Prerequisites — non-blocking warning chips">
                    Prereqs: {item.prereqs.join(', ')}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
