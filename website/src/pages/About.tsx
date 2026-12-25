import { Card, CardTitle, Badge } from '../components/ui/card';
import { assetUrl } from '../lib/content';
import { markVisited } from '../lib/tracker';
import { useEffect } from 'react';

export default function About() {
  useEffect(() => { markVisited('route:about'); }, []);
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-extrabold">About this ecosystem</h1>
        <p className="max-w-3xl text-slate-300">
          The Next.js 16 Server-First Architecture ecosystem is a complete, FOSS learning environment: one case
          study (DevFlow Events), one source of truth (the markdown in <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs">website/public/content/</code>),
          and every artifact — books, workbook, deck, guides, portal, reference app — generated from it by
          committed build scripts.
        </p>
        <Badge>MIT (code) · CC BY-SA 4.0 (docs &amp; media)</Badge>
      </header>

      <Card>
        <CardTitle>About the author</CardTitle>
        <p className="mt-3 text-slate-300">
          <strong>Sean Wong</strong> is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified
          Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and
          cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through
          training in Singapore and regulated industries, he helps engineers and technical leaders move from
          experimental AI pilots to resilient production systems.
        </p>
        <p className="mt-3 text-slate-300">
          This portal, both books, the workbook, the cohort deck and the trainer/student guides are the complete
          materials for his 6-week server-first cohort — published openly so other trainers can run, adapt and
          improve it.
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardTitle>FOSS & attribution</CardTitle>
          <p className="mt-2 text-sm text-slate-300">
            Every dependency is Free and Open-Source Software: React, Next.js, Vite, TypeScript, Tailwind CSS,
            three.js / React Three Fiber, Zod, Vitest, docx-js, LibreOffice (PDF conversion) and Poppler.
            Full inventory in <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs">THIRD_PARTY_NOTICES.md</code> at the repository root.
          </p>
          <p className="mt-2 text-sm text-slate-300">
            Diagrams are rendered by a committed Playwright+CSS pipeline; cartoons are drawn with matplotlib;
            all figures live in <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs">website/public/content/assets/</code>.
          </p>
        </Card>
        <Card>
          <CardTitle>Draft Edition</CardTitle>
          <p className="mt-2 text-sm text-slate-300">
            Both books and all guides are labeled <strong>Draft Edition</strong> on their covers, headers and
            footers while keeping every chapter complete. Sample data (events, venues, registration counts) is
            synthetic and illustrative — no real agency or vendor data is used or implied.
          </p>
        </Card>
      </div>

      <Card>
        <CardTitle>Repository map</CardTitle>
        <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-700 bg-slate-900 p-3 text-xs leading-6 text-slate-200"><code>{`repo/
├── app/            DevFlow Events — Next.js 16 reference application (+ sandbox/ client adapter)
├── books/          main-book, companion-workbook (docx + pdf)
├── training/       slide-deck, trainer-guide, student-guide (pptx/pdf/docx/pdf)
├── tutorials/      part-00 … part-09 build series
├── website/        this portal (React 19 + Vite + TS + Tailwind + shadcn-style UI + R3F)
├── tools/          FOSS doc/diagram generation pipeline
└── scripts/        verify.mjs — the runnable check suite (CI runs it too)`}</code></pre>
        <p className="mt-3 text-sm text-slate-300">
          Deployment: the portal publishes to GitHub Pages via <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs">.github/workflows/deploy-pages.yml</code>;
          the reference application deploys to any Node host. See the README for push-and-publish steps and
          <a className="ml-1 text-accent underline" href={assetUrl('downloads/main-book.pdf')}>the main book (PDF)</a>.
        </p>
      </Card>
    </div>
  );
}
