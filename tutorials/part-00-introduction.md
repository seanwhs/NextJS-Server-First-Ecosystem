> **Status:** Completed: — | **Active:** part-00-introduction | **Next:** part-01-scaffold

# Part 0 — Introduction, Architecture, Roadmap, and Workspace Setup

Welcome to the **DevFlow Events** build series. Over ten parts you will construct a complete, production-shaped Next.js 16 application — a developer-events platform for Singapore's tech community with a public catalog, event detail pages, registration, and an organizer console — using **server-first architecture** as the organizing discipline. Every part follows the same rhythm for each implementation step: **The Target** (what you will have), **The Concept** (the idea being exercised), **The Implementation** (exact steps and code), and **The Verification** (how you prove it worked). If a part's verification fails, do not continue: each part builds on the previous one's guarantees.

This series is the tutorial track of a larger FOSS ecosystem. The *main book* explains the architecture; the *companion workbook* grades it; the *learning portal* hosts an interactive reader, a 3D cache simulation, and a fully client-side sandbox build of this very application. When you finish Part 9, your codebase and the portal's embedded sandbox implement the same domain — you can diff them as a self-review exercise.

## Outcomes

By the end of Part 9 you will be able to:

1. Build an App Router route tree with structural loading, error, and not-found states, and a `proxy.ts` network boundary on the Node.js runtime.
2. Implement a Zod-validated domain layer with a repository interface and two swappable engines (in-memory for tests and demos, Postgres for production).
3. Read data directly in Server Components — no self-API calls, no waterfalls — and stream slow slots behind honest Suspense skeletons under Cache Components.
4. Write mutations as Server Actions with progressive-enhancement forms, one validation authority, idempotency, and explicit cache surgery (`updateTag`, `revalidateTag(tag, profile)`, `refresh`).
5. Apply client-boundary discipline: capability-justified `'use client'` islands, URL-driven filter state, and a CI-enforced client budget.
6. Guard the network boundary: authentication at the proxy, authorization in every action, secrets server-side, hidden UI never mistaken for security.
7. Test the domain contract with Vitest and deploy both artifacts of the ecosystem — the Next.js app to a Node host, the learning portal to GitHub Pages.

## Audience and prerequisites

You are a working adult developer or career-switcher comfortable with JavaScript/TypeScript, React fundamentals (components, props, `useState`, basic hooks), and the command line. You do **not** need prior Next.js experience. Machine requirements: Node.js **22 LTS** (Next.js 16 requires ≥ 20.9), npm 10+, a code editor, and ~500 MB free disk. All dependencies are FOSS.

**Module prerequisite map** (enforced as non-blocking chips on the portal):

| Part | Build | Requires |
| --- | --- | --- |
| 00–01 | Setup + scaffold | — |
| 02 | Routing + resilience | 01 |
| 03 | Data layer | 02 |
| 04 | Streaming + PPR | 03 |
| 05 | Server Actions | 03 |
| 06 | Caching | 05 |
| 07 | Client islands | 04, 06 |
| 08 | Boundary + security | 02, 05 |
| 09 | Tests + deploy | all |

## The architecture you are building

```
┌──────────────────────────── Browser ────────────────────────────┐
│  Server-rendered HTML + RSC payload   ·   client islands only   │
│        (EventGrid, pages)              (Filters, RegisterForm)  │
└───────────────────────────────┬─────────────────────────────────┘
                                │ HTTP
┌───────────────────────────────▼─────────────────────────────────┐
│  proxy.ts — network boundary (Node.js runtime)                  │
│  auth gate for /organizer · security headers · request policy   │
└───────────────────────────────┬─────────────────────────────────┘
┌───────────────────────────────▼─────────────────────────────────┐
│  React Server Component tree (app/)                             │
│  layouts → pages → cached reads ('use cache' + cacheTag)        │
│        writes: Server Actions ('use server') → Zod parse →      │
│        authorization → repository write → cache surgery         │
└───────────────────────────────┬─────────────────────────────────┘
┌───────────────────────────────▼─────────────────────────────────┐
│  Domain: lib/events — Zod schemas · EventsRepo interface        │
│  Engines: MemoryRepo (tests/sandbox) ⇄ PostgresRepo (prod)      │
└─────────────────────────────────────────────────────────────────┘
```

The dependency arrow points one way: UI → actions → domain → data. The browser never touches the bottom two layers; secrets never travel up; the mutation path is the only write route. (A rendered version of this diagram, and eight more, live in the main book and the portal reader.)

## Roadmap

| Part | You build | Key Next.js 16 machinery |
| --- | --- | --- |
| 01 | Scaffold + toolchain | Turbopack default, async request APIs |
| 02 | Route tree + resilience + proxy skeleton | layouts, `loading/error/not-found`, `proxy.ts` |
| 03 | Domain + data layer | Zod, repository, direct reads |
| 04 | Streaming + skeletons | Suspense, PPR via Cache Components |
| 05 | Registration mutations | Server Actions, `useActionState`, forms |
| 06 | Caching strategy | `'use cache'`, `cacheLife`, `cacheTag`, surgery APIs |
| 07 | Client discipline | islands, URL state, client budget |
| 08 | Security boundary | `proxy.ts` full, session auth, secrets audit |
| 09 | Tests + deploy | Vitest, budget CI, runbooks |

## Workspace setup

**The Target.** A clean workspace with the repository cloned, dependencies installed, and the dev server booting under Turbopack.

**The Concept.** Reproducible environments are a security and sanity requirement, not a nicety: pinned Node, lockfile installs, and one command to green.

**The Implementation.**

1. Install Node.js 22 LTS (`node -v` must print `v22.x`).
2. Clone this repository and enter `app/`.
3. Run `npm ci` (lockfile install — never `npm install` in CI or on a fresh clone).
4. Copy `.env.example` to `.env.local`. Leave `DATABASE_URL` empty for now (Part 3 wires Postgres; until then `MemoryRepo` serves everything).
5. Start the dev server: `npm run dev`.

**The Verification.** You see the banner `▲ Next.js 16 (Turbopack)` and the home page at `http://localhost:3000` renders the DevFlow Events shell with zero console errors. `npm test` runs the seed test suite green. That is the whole checklist — if any item fails, fix it before Part 1; nothing later will paper over it.

> **Working convention for the whole series:** small commits, one concern each (`part-02: structural error states`), and run the verification block before every commit. The git history of the reference implementation in `app/` mirrors exactly these commits.
