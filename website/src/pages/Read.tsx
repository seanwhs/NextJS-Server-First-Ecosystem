import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchDoc, fetchManifest, type ContentItem } from '../lib/content';
import { markVisited } from '../lib/tracker';
import { parseMd, renderBlocks, type RigorMode } from '../lib/md';
import { useRigor } from '../components/RigorToggle';
import { Button } from '../components/ui/button';

function resolveImageFactory(collection: string) {
  return (src: string) => {
    // md image refs like ../assets/d1.png resolve relative to the collection dir
    const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
    const joined = `${base}content/${collection}/${src}`.replace(/(?<=.+)\/\.\.\//, '/');
    return joined.replace('content/book/../assets/', 'content/assets/')
      .replace('content/workbook/../assets/', 'content/assets/')
      .replace('content/guides/../assets/', 'content/assets/')
      .replace('content/tutorials/../assets/', 'content/assets/');
  };
}

export default function Read() {
  const { collection, slug } = useParams<{ collection: string; slug: string }>();
  const { mode } = useRigor();
  const [item, setItem] = useState<ContentItem | null>(null);
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openToc, setOpenToc] = useState(false);

  useEffect(() => {
    let alive = true;
    setError(null);
    setContent(null);
    fetchManifest()
      .then((manifest) => {
        const found = manifest.collections.find((c) => c.collection === collection && c.slug === slug);
        if (!found) throw new Error('Document not found in the manifest.');
        if (alive) setItem(found);
        return fetchDoc(found.file);
      })
      .then((text) => { if (alive) setContent(text); })
      .catch((e) => { if (alive) setError(String(e.message ?? e)); });
    return () => { alive = false; };
  }, [collection, slug]);

  useEffect(() => {
    if (item) markVisited(`doc:${item.collection}/${item.slug}`);
  }, [item]);

  const blocks = useMemo(() => (content ? parseMd(content) : []), [content]);
  const headings = useMemo(() => blocks.filter((b) => b.kind === 'heading' && b.level <= 2), [blocks]);

  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4">
        <p className="font-semibold">Could not open this document.</p>
        <p className="mt-1 text-sm text-slate-300">{error}</p>
        <Link to="/library" className="mt-3 inline-block text-accent underline">Back to the library</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:block no-print" aria-label="Document outline">
        <div className="sticky top-20 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-700 bg-surface/60 p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">On this page</p>
          <nav className="space-y-1 text-sm">
            {headings.map((h) => (
              'text' in h ? (
                <a key={h.id} href={`#${h.id}`} className="block truncate rounded px-2 py-1 text-slate-300 hover:bg-slate-800 hover:text-white">
                  {h.text}
                </a>
              ) : null
            ))}
          </nav>
        </div>
      </aside>

      <article className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-2 no-print">
          <Button variant="ghost" size="sm" onClick={() => setOpenToc((v) => !v)} className="lg:hidden">Outline</Button>
          {item && <p className="text-sm text-slate-400">{item.section} · reading depth: <strong className="text-accent">{mode}</strong></p>}
          {item?.prereqs && item.prereqs.length > 0 && (
            <p className="text-xs text-amber-300">Prereq chips: {item.prereqs.join(' · ')} (non-blocking)</p>
          )}
        </div>
        {openToc && (
          <nav aria-label="Document outline (mobile)" className="mb-4 rounded-xl border border-slate-700 bg-surface/60 p-3 text-sm lg:hidden">
            {headings.map((h) => ('text' in h ? <a key={h.id} href={`#${h.id}`} className="block rounded px-2 py-1 text-slate-300 hover:bg-slate-800">{h.text}</a> : null))}
          </nav>
        )}
        {content ? (
          <div className="prose-portal max-w-none">
            {renderBlocks(blocks, mode as RigorMode, resolveImageFactory(collection ?? ''))}
          </div>
        ) : (
          <div className="animate-pulse space-y-3" aria-busy="true">
            <div className="h-10 w-2/3 rounded bg-slate-800" />
            <div className="h-4 w-full rounded bg-slate-800" />
            <div className="h-4 w-5/6 rounded bg-slate-800" />
            <div className="h-4 w-4/6 rounded bg-slate-800" />
          </div>
        )}
        <nav className="mt-10 flex justify-between border-t border-slate-800 pt-4 text-sm no-print" aria-label="Document navigation">
          <Link to="/library" className="text-accent hover:underline">← Library</Link>
          <Link to="/progress" className="text-accent hover:underline">Mark progress →</Link>
        </nav>
      </article>
    </div>
  );
}
