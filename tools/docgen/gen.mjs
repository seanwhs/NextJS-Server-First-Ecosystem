// Generates the four Word documents of the ecosystem from the single-source markdown.
// Run: node gen.mjs
import fs from 'node:fs';
import path from 'node:path';
import { parseMd } from './mdparse.mjs';
import { buildDocument, PALETTES } from './docxbuild.mjs';

const CONTENT = '/home/z/my-project/repo/website/public/content';
const OUT = '/home/z/my-project/repo/books';
fs.mkdirSync(OUT, { recursive: true });

const read = (dir, file) => ({ blocks: parseMd(fs.readFileSync(path.join(CONTENT, dir, file), 'utf8')), dir: path.join(CONTENT, dir) });
const readAll = (dir, files) => files.map(f => read(dir, f));

const AUTHOR_META = ['Author: Sean Wong — Enterprise Architect & ACTA-certified Technical Trainer', 'License: MIT (code) · CC BY-SA 4.0 (docs & media)', 'Ecosystem: github.com/<your-org>/nextjs16-server-first-ecosystem'];

const DOCS = [
  {
    name: 'main-book',
    palette: PALETTES['DM-1'],
    cover: {
      title: 'Next.js 16 Server-First Architecture',
      subtitle: 'From First Principles to Production — with the DevFlow Events reference application',
      englishLabel: 'DRAFT EDITION',
      metaLines: ['Series: The Server-First Builder\u2019s Ecosystem', 'Toolchain: Next.js 16 · React 19.2 · TypeScript 5 · Node.js 22 LTS', 'Case study: DevFlow Events — a Singapore developer-events platform', ...AUTHOR_META],
      footerLeft: 'The Server-First Builder\u2019s Ecosystem',
      footerRight: 'Draft Edition',
    },
    headerText: 'Next.js 16 Server-First Architecture',
    frontMatter: [['book', 'preface.md'], ['book', 'about-author.md']],
    body: [['book', 'ch01.md'], ['book', 'ch02.md'], ['book', 'ch03.md'], ['book', 'ch04.md'], ['book', 'ch05.md'], ['book', 'ch06.md'], ['book', 'ch07.md'], ['book', 'ch08.md'], ['book', 'ch09.md'], ['book', 'ch10.md']],
  },
  {
    name: 'companion-workbook',
    palette: PALETTES['WM-1'],
    cover: {
      title: 'The Server-First Workbook',
      subtitle: 'Guided labs, pitfall traps, architecture worksheets, and complete answer keys for the DevFlow Events build',
      englishLabel: 'DRAFT EDITION',
      metaLines: ['Companion to: Next.js 16 Server-First Architecture', 'Format: 10 graded labs · capstone debugging set · answer key', 'Case study: DevFlow Events (app/ in this repository)', ...AUTHOR_META],
      footerLeft: 'The Server-First Builder\u2019s Ecosystem',
      footerRight: 'Draft Edition',
    },
    headerText: 'The Server-First Workbook',
    frontMatter: [],
    body: [['workbook', 'wb-part1.md'], ['workbook', 'wb-part2.md'], ['workbook', 'wb-part3.md']],
  },
  {
    name: 'trainer-guide',
    palette: PALETTES['WM-1'],
    cover: {
      title: 'Trainer Guide',
      subtitle: 'Running the 6-week Next.js 16 Server-First Architecture cohort — run-of-show, demos, misconceptions, and rubrics',
      englishLabel: 'DRAFT EDITION',
      metaLines: ['Audience: Technical trainers & facilitators', 'Format: 6 weeks × 3-hour live labs + self-paced track', 'Materials: slide deck · portal · workbook · tutorial series', ...AUTHOR_META],
      footerLeft: 'The Server-First Builder\u2019s Ecosystem',
      footerRight: 'Draft Edition',
    },
    headerText: 'Trainer Guide — Server-First Cohort',
    frontMatter: [],
    body: [['guides', 'trainer-guide.md']],
  },
  {
    name: 'student-guide',
    palette: PALETTES['MIN-1'],
    cover: {
      title: 'Student Guide',
      subtitle: 'Preparation, module summaries, note-taking prompts, self-assessment checkpoints, and your post-course plan',
      englishLabel: 'DRAFT EDITION',
      metaLines: ['Audience: Cohort learners — working developers & career-switchers', 'Bring: laptop with Node.js 22 LTS · cloned repository', 'Companion: The Server-First Workbook', ...AUTHOR_META],
      footerLeft: 'The Server-First Builder\u2019s Ecosystem',
      footerRight: 'Draft Edition',
    },
    headerText: 'Student Guide — Server-First Cohort',
    frontMatter: [],
    body: [['guides', 'student-guide.md']],
  },
];

for (const spec of DOCS) {
  const frontMatterBlocks = spec.frontMatter.map(([dir, f]) => read(dir, f));
  const body = spec.body.map(([dir, f]) => read(dir, f))
    .reduce((acc, src) => acc.concat(src.blocks.map(b => ({ ...b, _dir: src.dir }))), []);
  const out = path.join(OUT, `${spec.name}.docx`);
  await buildDocument({
    config: {
      cover: spec.cover,
      palette: spec.palette,
      headerText: spec.headerText,
      mdDir: CONTENT,
      frontMatterBlocks,
    },
    blocks: body,
    outputPath: out,
  });
  const kb = (fs.statSync(out).size / 1024).toFixed(0);
  console.log(`built ${out} (${kb} KB)`);
}
console.log('all documents generated');
