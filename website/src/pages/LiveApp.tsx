import { useRef, useState } from 'react';
import { Button } from '../components/ui/button';
import { Card, CardTitle, Badge } from '../components/ui/card';
import { markVisited } from '../lib/tracker';
import { Maximize2, RotateCcw, Code2, ExternalLink } from 'lucide-react';

// Embedded live application: the compiled DevFlow Events sandbox bundle served
// from /app (public/app), inside a sandboxed iframe. The bundle runs 100%
// client-side (localStorage adapter) so it is fully interactive on GitHub Pages.
export default function LiveApp() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState<string | null>(null);

  function resetSandbox() {
    // The sandbox listens for this message (same-origin frame), clears its
    // localStorage and reloads itself — the parent must NOT remount the frame
    // in the same tick, or the sandbox's React teardown races the reload.
    frameRef.current?.contentWindow?.postMessage({ type: 'dfx-sandbox-reset' }, '*');
    setHint('Sandbox state cleared — the seeded DevFlow Singapore catalog is back.');
    markVisited('lab:sandbox-reset');
    setTimeout(() => setHint(null), 4000);
  }

  function toggleFullscreen() {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen();
  }

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-extrabold">DevFlow Events — live sandbox</h1>
          <Badge>client-side sandbox mode</Badge>
        </div>
        <p className="max-w-3xl text-slate-300">
          This is the <strong>reference application's client-side adapter</strong>: the same Zod schemas, the same
          repository contract and the same mutation rules as <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs">app/</code>,
          backed by this browser's localStorage instead of a Next.js server. Registration capacity, duplicates and
          idempotency behave exactly as in the book — reset any time.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2 no-print">
        <Button variant="outline" onClick={resetSandbox}>
          <RotateCcw size={16} aria-hidden="true" /> Reset / sandbox state
        </Button>
        <Button variant="outline" onClick={toggleFullscreen}>
          <Maximize2 size={16} aria-hidden="true" /> Full screen
        </Button>
        <Button variant="ghost" onClick={() => window.open('/app/index.html', '_blank')}>
          <ExternalLink size={16} aria-hidden="true" /> Open standalone
        </Button>
        <a
          href="https://github.com/"
          onClick={(e) => e.preventDefault()}
          className="text-sm text-slate-400 underline decoration-dotted"
          title="View-source path documented in tutorials/part-07"
        >
          <Code2 size={14} className="mr-1 inline" aria-hidden="true" /> View source → app/sandbox/ (see tutorial part-07)
        </a>
        {hint && <p role="status" className="text-sm text-emerald-400">{hint}</p>}
      </div>

      <div ref={wrapRef} className="overflow-hidden rounded-2xl border border-slate-700 bg-black/40">
        <iframe
          ref={frameRef}
          src="app/sandbox.htm"
          title="DevFlow Events client sandbox — interactive embedded application"
          className="h-[720px] w-full bg-white"
          sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
          loading="lazy"
        />
      </div>

      <Card>
        <CardTitle>Running the full-stack version locally</CardTitle>
        <p className="mt-2 text-sm text-slate-300">
          The sandbox replaces the backend with a browser adapter (localStorage). For the real thing — Server
          Actions, Cache Components, Postgres, <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs">proxy.ts</code> — run the reference application:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-700 bg-slate-900 p-3 text-xs text-slate-200">
          <code>{`cd app
npm ci
cp .env.example .env.local   # empty DATABASE_URL → in-memory repo
npm run dev                  # ▲ Next.js 16 (Turbopack) → http://localhost:3000`}</code>
        </pre>
        <p className="mt-2 text-xs text-slate-400">
          Static hosting (this page) cannot execute Next.js server code — that is precisely the "backend-dependent
          app needs a client-side adapter" case from the ecosystem guide, Chapter 10.
        </p>
      </Card>
    </div>
  );
}
