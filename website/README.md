# Learning Portal — website/

React 19 + Vite 7 + TypeScript + Tailwind CSS v4 + shadcn-style UI primitives + React Router v7 +
React Three Fiber. Static, GitHub-Pages-ready, no backend required.

## Routes

| Route | What |
| --- | --- |
| `/` | Ecosystem overview + entry points |
| `/library` | All content with search/filters; prereq chips; rigor toggles in the header |
| `/read/:collection/:slug` | Online reader (syntax highlighting, TOC outline, rigor filtering) |
| `/books` | Download center — every PDF/DOCX/PPTX shipped in the repository |
| `/live-app` | **Embedded live application**: the DevFlow Events client sandbox in a sandboxed iframe — Reset/Sandbox-state control, full-screen toggle, standalone link, local full-stack setup instructions |
| `/simulation` | **Cache Mission** — React Three Fiber pipeline game (DOM-accessible controls) |
| `/studio` | Dynamic content uploader & library — IndexedDB persistence, JSON manifest export/import |
| `/progress` | Mastery tracker — visited routes, lab checklist, scored self-checks, JSON/CSV export, print worksheet |
| `/about` | Author bio, FOSS inventory, Draft Edition note, repository map |

## Pages deployment contract (non-negotiables, all enforced by CI)

1. `vite.config.ts`: `const base = process.env.VITE_BASE ?? "/";`
2. `src/main.tsx`: `<BrowserRouter basename={import.meta.env.BASE_URL}>`
3. No hard-coded `/` asset paths — use `assetUrl()`/`BASE_URL` everywhere; the embedded app
   bundle builds with `base: "./"` (see `app/sandbox/vite.config.ts` → outputs to
   `public/app/`, served at `/app/index.html` inside the sandboxed iframe).
4. After every build: `npm run postbuild` copies `dist/index.html` → `dist/404.html` so
   client-side deep links survive GitHub Pages' 404 handling.

## Local development & verification

```bash
npm ci
npm run dev           # local dev server
npm run typecheck     # tsc -b --noEmit
npm test              # vitest: tracker round-trip, problem bank CSV, highlighter, rigor filter, sim logic
npm run build && npm run postbuild

# simulate the Pages subpath exactly:
VITE_BASE=/nextjs16-server-first-ecosystem/ npm run build
npm run postbuild
npx serve dist -s
```

Then from the repository root: `node scripts/verify.mjs` — the full check suite
(artifacts, licenses, bundle budget, offline fallback, tracker round-trip, ARIA smoke,
embedded-app smoke, simulation smoke, content integrity).

## Content pipeline

`node scripts/sync-content.mjs` (repo root) copies `tutorials/*.md` into
`public/content/tutorials/`, writes `public/content/manifest.json` (titles, sections,
descriptions, machine-readable prerequisite badges, downloads list) and copies the book/deck
artifacts into `public/downloads/`. The online reader, library search, download center and
mastery tracker all consume the manifest — one source of truth for the whole ecosystem.

## State discipline (as taught by the course itself)

- Server/shared truth → the repo's own build artifacts and manifest (read-only at runtime).
- URL state → filters, collection selection, reader location.
- Local UI state → dialogs, toggles.
- Persistent client state → mastery tracker (`localStorage`, exportable) and studio library
  (`IndexedDB`, manifest export/import). Never authoritative; always exportable.
