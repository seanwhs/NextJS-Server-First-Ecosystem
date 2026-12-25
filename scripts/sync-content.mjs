#!/usr/bin/env node
// Sync script — the single-source content pipeline:
// 1. copies tutorials/*.md into website/public/content/tutorials/
// 2. builds website/public/content/manifest.json from the content tree
// 3. copies books/ + training/ artifacts into website/public/downloads/
// Run from the repository root:  node scripts/sync-content.mjs
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'website', 'public', 'content');
const DOWNLOADS = path.join(ROOT, 'website', 'public', 'downloads');
fs.mkdirSync(DOWNLOADS, { recursive: true });

// 1. tutorials
const tutorialsDir = path.join(ROOT, 'tutorials');
const tutorialsTarget = path.join(CONTENT, 'tutorials');
fs.mkdirSync(tutorialsTarget, { recursive: true });
for (const f of fs.readdirSync(tutorialsDir).filter((f) => f.endsWith('.md'))) {
  fs.copyFileSync(path.join(tutorialsDir, f), path.join(tutorialsTarget, f));
}

const TUTORIAL_TITLES = {
  'part-00-introduction.md': 'Part 0 — Introduction, Architecture, Roadmap, and Workspace Setup',
  'part-01-scaffold.md': 'Part 1 — Scaffold: Create the Project and Read the Build',
  'part-02-routing.md': 'Part 2 — Routing, Layouts, and Structural Resilience',
  'part-03-data-layer.md': 'Part 3 — The Data Layer: Schemas, Repository, and Direct Reads',
  'part-04-streaming.md': 'Part 4 — Streaming, Suspense, and Honest Skeletons',
  'part-05-actions.md': 'Part 5 — Mutations: Server Actions, Forms, and Validation',
  'part-06-caching.md': 'Part 6 — Caching: Cache Components and the Three Surgeries',
  'part-07-client-discipline.md': 'Part 7 — Client Discipline: Islands, URL State, and the Budget',
  'part-08-boundary.md': 'Part 8 — The Boundary: proxy.ts, Sessions, Authorization, and Secrets',
  'part-09-tests-deploy.md': 'Part 9 — Tests, Client Budget, and Deployment',
};

function collect(dir, collection, section, baseDir = dir) {
  const items = [];
  if (!fs.existsSync(dir)) return items;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const h1 = raw.match(/^#\s+(.+)$/m)?.[1] ?? f;
    const firstPara = raw.split('\n\n').find((p) => p.trim() && !p.startsWith('#') && !p.startsWith('>')) ?? '';
    const prereqMatch = raw.match(/\*\*Prerequisites:\*\*\s*(.+?)\s*(?:·|$|\n)/);
    items.push({
      slug: f.replace(/\.md$/, ''),
      title: collection === 'tutorials' ? (TUTORIAL_TITLES[f] ?? h1) : h1.replace(/^(Chapter \d+ — |# )/, ''),
      file: path.relative(CONTENT, path.join(dir, f)),
      collection,
      section,
      description: firstPara.replace(/[*`]/g, '').slice(0, 180).trim(),
      prereqs: prereqMatch ? [prereqMatch[1].trim()] : undefined,
    });
  }
  return items;
}

const manifest = {
  generatedAt: new Date().toISOString(),
  title: 'Next.js 16 Server-First Architecture — Learning Portal',
  collections: [
    ...collect(path.join(CONTENT, 'workbook'), 'workbook', 'Companion workbook'),
    ...collect(path.join(CONTENT, 'guides'), 'guides', 'Cohort guides'),
    ...collect(path.join(CONTENT, 'book'), 'book', 'Main book'),
    ...collect(tutorialsTarget, 'tutorials', 'Tutorial series'),
  ],
  downloads: [
    { label: 'Main book (PDF)', file: 'main-book.pdf', kind: 'main-book-pdf' },
    { label: 'Main book (DOCX)', file: 'main-book.docx', kind: 'main-book-docx' },
    { label: 'Companion workbook (PDF)', file: 'companion-workbook.pdf', kind: 'workbook-pdf' },
    { label: 'Companion workbook (DOCX)', file: 'companion-workbook.docx', kind: 'workbook-docx' },
    { label: 'Cohort slide deck (PPTX)', file: 'slide-deck.pptx', kind: 'deck-pptx' },
    { label: 'Cohort slide deck (PDF)', file: 'slide-deck.pdf', kind: 'deck-pdf' },
    { label: 'Trainer guide (PDF)', file: 'trainer-guide.pdf', kind: 'trainer-pdf' },
    { label: 'Trainer guide (DOCX)', file: 'trainer-guide.docx', kind: 'trainer-docx' },
    { label: 'Student guide (PDF)', file: 'student-guide.pdf', kind: 'student-pdf' },
    { label: 'Student guide (DOCX)', file: 'student-guide.docx', kind: 'student-docx' },
  ],
};

fs.writeFileSync(path.join(CONTENT, 'manifest.json'), JSON.stringify(manifest, null, 2));

// 3. downloads
const copies = [
  ['books', DOWNLOADS],
  ['training', DOWNLOADS],
];
for (const [from, to] of copies) {
  const dir = path.join(ROOT, from);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    if (/\.(pdf|docx|pptx)$/.test(f)) fs.copyFileSync(path.join(dir, f), path.join(to, f));
  }
}

console.log(`synced: ${manifest.collections.length} documents, ${fs.readdirSync(DOWNLOADS).length} download artifacts`);
