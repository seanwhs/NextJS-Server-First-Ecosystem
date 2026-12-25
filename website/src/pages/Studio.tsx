import { useEffect, useRef, useState } from 'react';
import { addItem, clearItems, deleteItem, exportManifest, importManifest, listItems, type StudioItem } from '../lib/db';
import { fetchManifest, type ContentItem } from '../lib/content';
import { Button } from '../components/ui/button';
import { Card, CardTitle, Badge } from '../components/ui/card';
import { Download, FileUp, Trash2, Upload } from 'lucide-react';
import { markVisited } from '../lib/tracker';

const TYPES: StudioItem['type'][] = ['book', 'doc', 'comic', 'video', 'slide', 'guide', 'story'];

// Dynamic Content Uploader & Library — items persist in IndexedDB; the manifest
// export/import (JSON with base64 payloads) moves a library between machines.
export default function Studio() {
  const [items, setItems] = useState<StudioItem[]>([]);
  const [builtin, setBuiltin] = useState<ContentItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    title: '', description: '', type: 'doc' as StudioItem['type'],
    source: 'text' as StudioItem['source'], url: '', text: '',
  });

  async function refresh() {
    setItems(await listItems());
  }
  useEffect(() => {
    void refresh();
    fetchManifest().then((m) => setBuiltin(m.collections)).catch(() => setBuiltin([]));
    markVisited('route:studio');
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      let payload: Omit<StudioItem, 'id' | 'createdAt'> = {
        type: form.type, title: form.title, description: form.description, source: form.source,
      };
      if (form.source === 'blob') {
        const file = fileInput.current?.files?.[0];
        if (!file) { setError('Choose a file to upload (stored locally in IndexedDB).'); return; }
        payload = { ...payload, blob: file, blobMime: file.type || 'application/octet-stream' };
      } else if (form.source === 'url') {
        if (!form.url.trim()) { setError('Provide the item URL.'); return; }
        payload = { ...payload, url: form.url.trim() };
      } else {
        if (!form.text.trim()) { setError('Paste the item content (markdown or text).'); return; }
        payload = { ...payload, text: form.text };
      }
      await addItem(payload);
      setNotice(`Added “${form.title}” to your local library.`);
      setForm({ ...form, title: '', description: '', url: '', text: '' });
      if (fileInput.current) fileInput.current.value = '';
      await refresh();
    } catch (err) {
      setError(String((err as Error).message ?? err));
    }
  }

  async function doExport() {
    const json = await exportManifest();
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dfx-studio-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function doImport(file: File) {
    try {
      const count = await importManifest(await file.text());
      setNotice(`Imported ${count} item(s) from the manifest.`);
      await refresh();
    } catch (err) {
      setError(String((err as Error).message ?? err));
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-extrabold">Content studio</h1>
          <Badge>IndexedDB · JSON manifest export/import</Badge>
        </div>
        <p className="max-w-3xl text-slate-300">
          Add books, docs, comics, videos, slides, guides or stories to your local library. Everything stays on
          this device (Chapter 8's “persistent client state”); export the manifest to move it, import to restore.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle>Add an item</CardTitle>
          <form onSubmit={submit} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">Title
                <input className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-sm" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </label>
              <label className="block text-sm font-medium">Type
                <select className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-sm" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as StudioItem['type'] })}>
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
            </div>
            <label className="block text-sm font-medium">Description
              <input className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-sm" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <div role="radiogroup" aria-label="Item source" className="flex flex-wrap gap-2">
              {(['blob', 'url', 'text'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={form.source === s}
                  onClick={() => setForm({ ...form, source: s })}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${form.source === s ? 'border-accent bg-accent-deep text-white' : 'border-slate-600 text-slate-300'}`}
                >
                  {s === 'blob' ? 'upload file' : s}
                </button>
              ))}
            </div>
            {form.source === 'blob' && (
              <label className="block text-sm font-medium">File (kept in this browser)
                <input ref={fileInput} type="file" className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-sm" />
              </label>
            )}
            {form.source === 'url' && (
              <label className="block text-sm font-medium">URL
                <input className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-sm" placeholder="https://…" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
              </label>
            )}
            {form.source === 'text' && (
              <label className="block text-sm font-medium">Content (markdown or plain text)
                <textarea className="mt-1 min-h-32 w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-sm" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
              </label>
            )}
            <Button type="submit" variant="accent"><FileUp size={16} aria-hidden="true" /> Add to library</Button>
          </form>
          {notice && <p role="status" className="mt-3 text-sm text-emerald-400">{notice}</p>}
          {error && <p role="alert" className="mt-3 text-sm text-rose-400">{error}</p>}
        </Card>

        <Card>
          <CardTitle>Your library ({items.length})</CardTitle>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={doExport}><Download size={14} aria-hidden="true" /> Export manifest</Button>
            <Button variant="outline" size="sm" onClick={() => importInput.current?.click()}><Upload size={14} aria-hidden="true" /> Import manifest</Button>
            <input ref={importInput} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void doImport(f); }} />
            <Button variant="danger" size="sm" onClick={async () => { await clearItems(); await refresh(); setNotice('Library cleared.'); }}>
              <Trash2 size={14} aria-hidden="true" /> Clear all
            </Button>
          </div>
          <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
            {items.length === 0 && <li className="text-sm text-slate-400">Empty — add your first item on the left.</li>}
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-900/60 p-2.5">
                <Badge>{item.type}</Badge>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.title}</p>
                  <p className="truncate text-xs text-slate-400">{item.source === 'blob' ? `file · ${item.blob?.size ?? 0} bytes` : item.source === 'url' ? item.url : `${item.text?.length ?? 0} chars`}</p>
                </div>
                <Button variant="ghost" size="sm" aria-label={`Delete ${item.title}`} onClick={async () => { await deleteItem(item.id); await refresh(); }}>
                  <Trash2 size={14} aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardTitle>Built-in ecosystem content ({builtin.length})</CardTitle>
        <p className="mt-1 text-sm text-slate-400">
          Shipped with the repository — always available offline from <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs">website/public/content/</code>.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {builtin.map((item) => <Badge key={item.slug}>{item.title}</Badge>)}
        </div>
      </Card>
    </div>
  );
}
