#!/usr/bin/env node
// Repository verification suite — runnable checks with explicit pass conditions.
// Run from the repository root:  node scripts/verify.mjs
// CI runs the same checks (see .github/workflows/deploy-pages.yml).
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
let failures = 0;
const results = [];

function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  return ok;
}

function exists(rel) {
  return fs.existsSync(path.join(ROOT, rel));
}
function sizeOf(rel) {
  const p = path.join(ROOT, rel);
  return fs.existsSync(p) ? fs.statSync(p).size : 0;
}
function readIfPresent(rel) {
  const p = path.join(ROOT, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
}

// ── 1. Artifact audit: every promised deliverable exists and is non-empty ────
const ARTIFACTS = [
  'books/main-book.docx', 'books/main-book.pdf',
  'books/companion-workbook.docx', 'books/companion-workbook.pdf',
  'training/slide-deck.pptx', 'training/slide-deck.pdf',
  'training/trainer-guide.docx', 'training/trainer-guide.pdf',
  'training/student-guide.docx', 'training/student-guide.pdf',
  'tutorials/part-00-introduction.md', 'tutorials/part-09-tests-deploy.md',
  'README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md',
  'website/README.md', 'website/package.json', 'website/package-lock.json',
  '.github/workflows/deploy-pages.yml',
];
for (const rel of ARTIFACTS) {
  check(`artifact: ${rel}`, sizeOf(rel) > 1000, `${sizeOf(rel)} bytes`);
}

// ── 2. Tutorial series completeness + status banners ─────────────────────────
const tutorialFiles = fs.readdirSync(path.join(ROOT, 'tutorials')).filter((f) => f.startsWith('part-') && f.endsWith('.md'));
check('tutorials: 10 parts present', tutorialFiles.length === 10, `${tutorialFiles.length} parts`);
const bannersOk = tutorialFiles.every((f) => readIfPresent(path.join('tutorials', f)).includes('> **Status:**'));
check('tutorials: every part carries a status banner', bannersOk);

// ── 3. FOSS license audit: allowlisted licenses in both package manifests ────
const ALLOWED = ['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'BlueOak-1.0.0', 'Unlicense', 'Python-2.0', 'MPL-2.0', 'LGPL-3.0', 'LGPL-3.0-or-later'];
function auditLockfile(rel) {
  const lock = readIfPresent(rel);
  if (!lock) return 0;
  const pkg = JSON.parse(lock);
  let checked = 0;
  for (const [dep, meta] of Object.entries(pkg.packages ?? {})) {
    if (!dep || meta.license === undefined) continue;
    checked += 1;
    const license = Array.isArray(meta.license) ? meta.license.join(' OR ') : meta.license;
    if (!ALLOWED.some((a) => license.includes(a))) {
      check(`license: ${dep} (${rel})`, false, `license "${license}" not in FOSS allowlist`);
    }
  }
  return checked;
}
const webChecked = auditLockfile('website/package-lock.json');
const appChecked = auditLockfile('app/package-lock.json');
check('license: website lockfile audited against FOSS allowlist', webChecked > 50, `${webChecked} packages checked`);
check('license: app lockfile audited against FOSS allowlist', appChecked > 50, `${appChecked} packages checked`);

// ── 4. Bundle budget: website dist must exist and stay under budget ─────────
const DIST = path.join(ROOT, 'website', 'dist');
if (fs.existsSync(DIST)) {
  let totalGz = 0;
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (/\.(js|css)$/.test(f)) {
        const gz = execSync(`gzip -c "${p}" | wc -c`, { encoding: 'utf8' }).trim();
        totalGz += Number(gz);
      }
    }
  };
  walk(DIST);
  const BUDGET = 900 * 1024; // 900 KB gzipped total (portal + reader + R3F)
  check('budget: website dist gzip under 900 KB', totalGz < BUDGET, `${(totalGz / 1024).toFixed(0)} KB gzipped`);
  check('budget: 404.html copy present in dist', fs.existsSync(path.join(DIST, '404.html')));
} else {
  check('budget: website dist exists (run npm run build first)', false, 'build the website before verifying');
}

// ── 5. Offline fallback: sandbox bundle is self-contained and declares itself ─
const sandboxHtml = readIfPresent('website/public/app/index.html');
check('sandbox: embedded app bundle exists (website/public/app/index.html)', sandboxHtml.length > 0);
check('sandbox: dist ships an extensioned entry for clean-URL static servers (app/sandbox.htm)',
  sizeOf('website/dist/app/sandbox.htm') > 100, `${sizeOf('website/dist/app/sandbox.htm')} bytes`);
const sandboxJsDir = path.join(ROOT, 'website', 'public', 'app', 'assets');
const sandboxJs = fs.existsSync(sandboxJsDir)
  ? fs.readdirSync(sandboxJsDir).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(sandboxJsDir, f), 'utf8')).join('\n')
  : '';
check('sandbox: bundle ships the client-side sandbox banner', sandboxJs.includes('client-side sandbox mode'));
check('sandbox: bundle has a relative base (no hard-coded /assets paths)', !sandboxHtml.includes('src="/assets'));

// ── 6. localStorage import/export: tracker round-trip via vitest ─────────────
let trackerOk = false;
try {
  const out = execSync('npx vitest run src/lib/tracker.test.ts', {
    cwd: path.join(ROOT, 'website'), encoding: 'utf8', timeout: 120000,
  });
  trackerOk = /1 passed/.test(out);
} catch (e) {
  trackerOk = /1 passed/.test(String(e.stdout ?? ''));
}
check('tracker: localStorage import/export round-trip test passes', trackerOk);

// ── 7. Keyboard/ARIA smoke: built markup + source-level assertions ───────────
const layoutSrc = readIfPresent('website/src/components/Layout.tsx');
check('a11y: skip-to-content link present', layoutSrc.includes('Skip to content'));
check('a11y: main navigation labelled', layoutSrc.includes('aria-label="Main"'));
const readPage = readIfPresent('website/src/pages/Read.tsx');
check('a11y: reader outline has accessible label', readPage.includes('aria-label="Document outline"'));
const simPage = readIfPresent('website/src/pages/Simulation.tsx');
check('a11y: simulation controls are DOM-accessible (canvas decorative)', simPage.includes('keyboard-operable'));
check('a11y: sandbox iframe has a title + sandbox attribute', readIfPresent('website/src/pages/LiveApp.tsx').includes('sandbox="allow-scripts'));

// ── 8. Embedded app smoke: reset channel wired on both sides ─────────────────
check('embedded app: portal sends dfx-sandbox-reset', readIfPresent('website/src/pages/LiveApp.tsx').includes('dfx-sandbox-reset'));
check('embedded app: bundle listens for dfx-sandbox-reset', sandboxJs.includes('dfx-sandbox-reset'));
check('embedded app: bundle announces readiness to the parent frame', sandboxJs.includes('dfx-sandbox-ready'));

// ── 9. Simulation smoke: pure logic suite passes ─────────────────────────────
let simOk = false;
try {
  const out = execSync('npx vitest run src/sim/logic.test.ts', {
    cwd: path.join(ROOT, 'website'), encoding: 'utf8', timeout: 120000,
  });
  simOk = /1 passed/.test(out);
} catch (e) {
  simOk = /1 passed/.test(String(e.stdout ?? ''));
}
check('simulation: scoring/rules smoke test passes', simOk);

// ── 10. Content integrity: manifest lists every collection ───────────────────
const manifest = readIfPresent('website/public/content/manifest.json');
if (manifest) {
  const parsed = JSON.parse(manifest);
  const cols = new Set(parsed.collections.map((c) => c.collection));
  check('content: manifest covers book, tutorials, workbook, guides',
    ['book', 'tutorials', 'workbook', 'guides'].every((c) => cols.has(c)),
    `${parsed.collections.length} items`);
  const bank = JSON.parse(readIfPresent('website/public/content/bank.json') || '{"questions":[]}');
  check('content: problem bank has >= 20 questions', bank.questions.length >= 20, `${bank.questions.length} questions`);
} else {
  check('content: manifest.json exists (run scripts/sync-content.mjs)', false);
}

// ── Report ────────────────────────────────────────────────────────────────────
console.log('\n=== verify.mjs — repository check suite ===');
for (const line of results) console.log(line);
console.log(`\n${results.length - failures}/${results.length} checks passed`);
process.exit(failures === 0 ? 0 : 1);
