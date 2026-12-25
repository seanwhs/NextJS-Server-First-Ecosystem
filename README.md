# Next.js 16 Server-First Architecture — The Complete Builder's Ecosystem

A FOSS educational ecosystem teaching **server-first architecture with Next.js 16** through one
end-to-end case study: **DevFlow Events**, a developer-events platform for Singapore's tech
community. Every artifact — two books, a companion workbook, a 10-part tutorial series, a 34-slide
cohort deck, trainer and student guides, a Next.js 16 reference application, and an interactive
learning portal with a 3D cache simulation — is generated from a single source of truth by
committed, FOSS build scripts.

**Draft Edition** — all books and guides are complete but labeled Draft Edition on covers,
headers and footers. All sample data is synthetic and illustrative.

## What's inside

```
.
├── README.md                        ← you are here
├── LICENSE                          MIT (code) · CC BY-SA 4.0 (docs & media)
├── THIRD_PARTY_NOTICES.md           full FOSS inventory + compliance notes
├── app/                             DevFlow Events — Next.js 16 reference application
│   ├── proxy.ts                     network boundary (Node.js runtime; replaces middleware.ts)
│   ├── app/                         App Router tree (catalog, detail, organizer, sign-in, API)
│   ├── lib/events/                  Zod schemas · EventsRepo · MemoryRepo/PostgresRepo · cached queries
│   ├── lib/auth/                    signed-cookie sessions (server-only)
│   ├── fixtures/                    deliberately defective PT fixtures for the workbook capstone
│   ├── sandbox/                     client-side sandbox adapter → builds to website/public/app/
│   └── (tests)                      Vitest contract suite — same tests for both repo engines
├── books/
│   ├── main-book.docx / .pdf        10 chapters · figures · Key Concept boxes · 6 pitfall traps
│   └── companion-workbook.docx/.pdf 10 graded labs · worksheets · capstone set · rubric · answer key
├── training/
│   ├── slide-deck.pptx / .pdf       34 widescreen slides with speaker notes
│   ├── trainer-guide.docx / .pdf    run-of-show · demo scripts · misconception matrix · rubrics
│   └── student-guide.docx / .pdf    prep checklist · summaries · self-assessments · glossary
├── tutorials/
│   └── part-00 … part-09            build series: Target → Concept → Implementation → Verification
├── website/                         learning portal (React 19 + Vite + TS + Tailwind + R3F)
│   ├── public/content/              single-source markdown, problem bank, figures, manifest
│   ├── public/app/                  compiled client sandbox of DevFlow Events (embedded via /live-app)
│   ├── public/downloads/            synced PDF/DOCX/PPTX artifacts for direct download
│   └── src/                         reader · library · search · rigor toggles · 3D sim · studio · tracker
├── tools/                           document/diagram generation pipeline (docx-js, Playwright, matplotlib)
├── scripts/
│   ├── sync-content.mjs             syncs tutorials → portal content, builds manifest.json, copies downloads
│   └── verify.mjs                   runnable check suite (CI runs it on every push)
└── .github/workflows/deploy-pages.yml
```

## Quick start

### Read the portal locally

```bash
cd website
npm ci
npm run dev            # http://localhost:3000 (Vite default: 5173)
```

Portal features: the full book/workbook/tutorials/guides readable online with search and
rigor toggles (**Applied / Analytical / Deep-Dive** — persisted in `localStorage`), direct
downloads of every PDF/DOCX/PPTX, the **embedded live app** at `/live-app` (sandboxed iframe,
reset control, full-screen toggle), the **Cache Mission** 3D simulation at `/simulation`, the
**content studio** (IndexedDB library with JSON manifest export/import) at `/studio`, and the
**mastery tracker** at `/progress` (visited routes, labs, scored self-checks, JSON/CSV export,
print worksheets).

### Run the reference application (full-stack)

```bash
cd app
npm ci
cp .env.example .env.local   # empty DATABASE_URL → in-memory repo; set it for Postgres
npm run dev                  # ▲ Next.js 16 (Turbopack) → http://localhost:3000
npm test                     # repo contract suite (capacity, idempotency, schemas)
```

Demo sign-in for the organizer console: `organizer@devflow.sg` / `devflow-demo`
(attendee: `attendee@devflow.sg`).

## Publish to GitHub Pages (step by step)

The portal publishes as a **GitHub Pages project site** from `website/dist` via Actions.

1. **Create the repository** on GitHub (e.g. `your-name/nextjs16-server-first-ecosystem`).
2. **Push this repository**:

   ```bash
   git init
   git add -A
   git commit -m "Next.js 16 server-first ecosystem — initial import"
   git branch -M main
   git remote add origin https://github.com/<your-name>/nextjs16-server-first-ecosystem.git
   git push -u origin main
   ```

3. **Enable Pages**: repository → *Settings* → *Pages* → **Source: GitHub Actions**.
   (The included workflow sets everything else; no branch-based Pages config needed.)
4. Watch the **Actions** tab: `Deploy portal to GitHub Pages` runs the app checks, builds the
   portal with `VITE_BASE: /<repo-name>/`, copies `dist/index.html` → `dist/404.html`, runs
   `scripts/verify.mjs`, uploads the artifact and deploys.
5. Your portal is live at `https://<your-name>.github.io/nextjs16-server-first-ecosystem/` —
   deep links such as `/read/book/ch01` resolve through the 404 copy of the SPA entry.

**Subpath correctness (why Pages "just works")**:

- `website/vite.config.ts` — `const base = process.env.VITE_BASE ?? "/";`
- `website/src/main.tsx` — `<BrowserRouter basename={import.meta.env.BASE_URL}>`
- No hard-coded `/` asset paths anywhere (including inside the embedded app bundle: it builds
  with `base: "./"` via `app/sandbox/vite.config.ts` into `website/public/app/`).
- `website/scripts/postbuild.mjs` copies `dist/index.html` → `dist/404.html` after every build.

### Verify locally exactly as CI does

```bash
cd website
VITE_BASE=/nextjs16-server-first-ecosystem/ npm run build
npm run postbuild
npx serve dist -s          # browse http://localhost:3000 — deep links now behave like Pages
```

## Verification (runnable checks, CI-enforced)

`node scripts/verify.mjs` (repository root) — every check prints PASS/FAIL with its pass
condition; CI runs the identical suite in `deploy-pages.yml`:

| # | Check | Pass condition |
| --- | --- | --- |
| 1 | Artifact audit | all 10 book/guide/deck files + README + LICENSE + notices + workflow exist, non-empty |
| 2 | Tutorial completeness | 10 parts, each with a status banner |
| 3 | FOSS license audit | every locked dependency in both lockfiles has an allowlisted license |
| 4 | Bundle budget | `website/dist` gzipped JS+CSS < 900 KB, and `404.html` copy present |
| 5 | Offline fallback | sandbox bundle exists, ships the client-sandbox banner, uses relative asset base |
| 6 | localStorage import/export | tracker round-trip (export → reset → import) passes in vitest |
| 7 | Keyboard/ARIA smoke | skip link, labelled nav, titled sandboxed iframe, DOM-accessible simulation |
| 8 | Embedded app smoke | portal sends `dfx-sandbox-reset`; bundle listens and announces readiness |
| 9 | Simulation smoke | Cache Mission scoring/rules logic suite passes |
| 10 | Content integrity | manifest covers all 4 collections; problem bank ≥ 20 questions |

## Curriculum at a glance

Six weeks, one live 3-hour lab per week (~42 learning hours), designed for working adults and
career-switchers with React fundamentals. **Prerequisite badges** are machine-readable
(non-blocking chips) in the manifest and rendered in the portal library. **Rigor toggles**
filter the same source text at render (author once, filter once). **Six Pitfall Trap Labs**
(PT-1 Data Waterfall · PT-2 Eager `'use client'` · PT-3 Invisible Mutation · PT-4 Skeleton Swap ·
PT-5 Hidden ≠ Authorized · PT-6 Unvalidated Action) each have a named trap, a reproducible
fixture in `app/fixtures/`, a corrective derivation, and scored self-checks in the problem bank.

| Week | Module | Book | Tutorial | Lab |
| --- | --- | --- | --- | --- |
| 1 | Mental model + toolchain | Ch 1–2 | part-00, 01 | Labs 1–2 |
| 2 | Routing + resilience | Ch 3 | part-02 | Lab 3 |
| 3 | Data + mutations | Ch 4–5 | part-03, 05 | Labs 4–5 |
| 4 | Caching + streaming | Ch 6–7 | part-06, 04 | Labs 6–7 |
| 5 | Client + boundary | Ch 8–9 | part-07, 08 | Labs 8–9 |
| 6 | Tests + deploy + capstone | Ch 10 | part-09 | Lab 10 + Set D |

## Regenerating the artifacts (FOSS pipeline)

Everything is reproducible from committed sources:

```bash
# figures (Playwright + CSS diagrams, matplotlib cartoons)
cd tools && NODE_PATH=$(npm root -g) node render_diagrams.mjs && python3 render_cartoons.py

# the four Word documents (docx-js) — then LibreOffice converts the PDFs
cd tools/docgen && npm install && node gen.mjs && python3 postprocess.py ../../books/*.docx
cd ../../books && soffice --headless --convert-to pdf *.docx

# deck (HTML slides → pptx via the committed converter) — sources in the release notes
# content sync: tutorials → portal content, manifest.json, downloads
node scripts/sync-content.mjs
```

## License

- **Code** (`app/`, `website/`, `tools/`, `scripts/`): MIT — see `LICENSE`.
- **Documents, books, guides, slides, diagrams, cartoons, course text**: CC BY-SA 4.0 with
  attribution to *Sean Wong — The Server-First Builder's Ecosystem*.
- Dependency inventory and compliance notes: `THIRD_PARTY_NOTICES.md`.

## About the author

**Sean Wong** is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified
Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and
cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments.
Through training in Singapore and regulated industries, he helps engineers and technical leaders
move from experimental AI pilots to resilient production systems.
