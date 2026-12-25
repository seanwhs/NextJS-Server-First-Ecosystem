# Third-Party Notices

All software, fonts and tooling used to build this ecosystem is Free and Open-Source
Software. This file records what we depend on, under which license, and for what.
The runnable check `node scripts/verify.mjs` audits both lockfiles against a FOSS
allowlist on every CI run.

## Reference application (`app/`)

| Package | License | Role |
| --- | --- | --- |
| next (16.x) | MIT | React framework — App Router, Turbopack, Cache Components |
| react / react-dom (19.2) | MIT | UI runtime |
| zod | MIT | Schema validation — the single validation authority |
| postgres (postgres.js) | MIT | Production repository engine (selected by `DATABASE_URL`) |
| server-only | MIT | Build-time guard keeping server modules out of client bundles |
| tailwindcss (+ @tailwindcss/postcss) | MIT | Styling |
| typescript | Apache-2.0 | Language |
| vitest | MIT | Test runner — repo contract suite |

## Learning portal (`website/`)

| Package | License | Role |
| --- | --- | --- |
| react / react-dom (19.2) | MIT | UI runtime |
| react-router-dom (v7) | MIT | Client routing (BrowserRouter with build-time basename) |
| three | MIT | 3D engine for the Cache Mission simulation |
| @react-three/fiber | MIT | React renderer for three.js |
| @react-three/drei | MIT | Scene helpers (OrbitControls, Text, Float) |
| tailwindcss (+ @tailwindcss/vite) | MIT | Styling |
| class-variance-authority / clsx / tailwind-merge | MIT | shadcn-style component primitives |
| lucide-react | ISC | Interface icons (FOSS icon set) |
| vite | MIT | Build tool and dev server |
| typescript | Apache-2.0 | Language |
| vitest | MIT | Portal test suite (tracker, bank, renderer, simulation logic) |

## Document & media pipeline (`tools/`, root `scripts/`)

| Tool | License | Role |
| --- | --- | --- |
| docx (docx-js) | MIT | Word document generation for the four books/guides |
| image-size | MIT | Aspect-ratio-preserving figure embedding |
| playwright | Apache-2.0 | Headless rendering of CSS diagrams (book figures, deck slides) |
| matplotlib | Python Software Foundation License (BSD-style) | Cartoon panels (xkcd-style) and chart support |
| LibreOffice (soffice) | MPL-2.0 | DOCX → PDF conversion for all documents |
| Poppler (pdftoppm, pdfinfo) | GPL-2.0 / GPL-3.0 (dual per file) | PDF verification renders |
| Node.js | MIT-like (Node license) | Runtime for all build tooling |
| GitHub Actions | MIT (starter-workflows patterns) | CI/CD for Pages publishing |

## Fonts

| Font | License | Where |
| --- | --- | --- |
| Inter (Google Fonts) | SIL Open Font License 1.1 | Portal interface, slide deck |
| JetBrains Mono (Google Fonts) | SIL Open Font License 1.1 | Code samples, numerals |
| DejaVu Sans / Liberation / Noto families (system) | BSD / SIL OFL / Apache-2.0 | Diagram rendering fallbacks |

## Content and assets

- Book, workbook, guide and tutorial text, plus all diagrams, cartoons and the slide
  deck: **original work for this ecosystem**, licensed CC BY-SA 4.0 (see LICENSE).
- Sample data (events, venues, organizers, registration counts) is **synthetic and
  illustrative** — modeled on the Singapore developer-community context but representing
  no real agency, vendor or event.
- External documentation facts (Next.js 16 release behaviour) are grounded in the
  official Next.js 16 announcement (nextjs.org/blog/next-16, October 21, 2025);
  trademarks belong to their respective owners (Next.js™, React™, Vercel Inc.).
- The uploaded sample repositories and PDFs that seeded this project were used as
  reference material only; no mirror artifacts, scraper caches (`hts-cache/`,
  `*.whtt`, `cdn-cgi/`) or vendored code from them is included in this repository.

## Compliance notes

- No proprietary SDKs, paid APIs, closed-source SaaS dependencies or unlicensed
  assets are used anywhere in the build or runtime paths.
- `npm ci` installs from the committed lockfiles; CI verifies license metadata of
  every locked dependency against the FOSS allowlist above.
