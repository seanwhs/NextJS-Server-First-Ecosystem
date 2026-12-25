# Student Guide — Next.js 16 Server-First Architecture Cohort

Welcome. This guide tells you exactly how to prepare, what happens each week, how to take notes that survive contact with real code, and how to know you are on track. Keep it open while you work; it is the map, the main book is the terrain, and the workbook is where your hands meet both.

## 1. What you will be able to do (outcomes)

By the end of the cohort you will have built **DevFlow Events** — a real Next.js 16 application with a public catalog, event detail pages, registration, and an organizer console — and you will be able to: read and shape an App Router route tree with structural resilience; validate and store data through a repository you can test in milliseconds; write mutations that are safe under replay attacks; cache what is shared and never cache what is personal; stream slow slots without layout jank; keep client JavaScript to justified islands; guard a network boundary with `proxy.ts` and action-level authorization; and prove all of it with tests, budgets, and a deployment. Each outcome maps to a graded lab; the capstone set measures the lot.

## 2. Pre-class preparation checklist (do before Week 1)

1. Install Node.js 22 LTS; run `node -v` (expect `v22.x`).
2. Clone the ecosystem repository; run `npm ci` in `app/` and `website/`.
3. Run `npm run dev` inside `app/` and confirm the `▲ Next.js 16 (Turbopack)` banner.
4. Read main book Chapters 1–2 (about 90 minutes). Skim Chapter 3.
5. Create your lab journal (a markdown file per week — see §4).
6. Optional but recommended: complete Lab 0's checklist in the workbook before the first session.

**If any step fails**, bring the error to Session 1 — the troubleshooting matrix in the trainer guide covers every common one, and fixing it together is the first lab.

## 3. Module summaries (what each week covers)

- **Week 1 — Mental model + toolchain (Ch 1–2).** Why server-first: the hydration tax, the self-API toll, state sprawl. What Next.js 16 ships: Turbopack default, async request APIs, uncached-by-default, Cache Components, `proxy.ts`. You verify every claim in the terminal.
- **Week 2 — Routing + resilience (Ch 3).** Folders are routes; layouts are state-preserving boundaries; `loading/error/not-found` are files; `proxy.ts` is one network boundary on the Node.js runtime.
- **Week 3 — Data + mutations (Ch 4–5).** Zod schemas as the single validation authority; the repository interface with two engines; direct reads (no self-API); the waterfall trap; Server Actions with progressive-enhancement forms and idempotency.
- **Week 4 — Caching + streaming (Ch 6–7).** `'use cache'`, `cacheLife`, `cacheTag`; the three surgeries (`updateTag`, `revalidateTag(tag, profile)`, `refresh`); Suspense slots with structure-mirrored skeletons; Partial Prerendering as the composed result.
- **Week 5 — Client + boundary (Ch 8–9).** Capability-justified islands; the four state owners; URL-driven filters; `proxy.ts` sessions; authorization inside actions; the PT-5 attack you run and close; secrets that structurally cannot leak.
- **Week 6 — Tests + deploy + capstone (Ch 10).** Contract tests with Vitest; the client budget in CI; the verification pipeline; deployment runbooks; the six debugging challenges.

## 4. Note-taking prompts (use these every week)

Answer these in your lab journal *in your own words* — the act of rewriting beats re-reading:

1. Today's mechanism in one sentence: *What* is it, and *what problem does it remove*?
2. Where does it belong in the architecture diagram (browser / boundary / server / domain / data)?
3. The failure mode I saw today (demo or lab) and the exact fix that closed it.
4. One question I still have, phrased so a search can answer it.
5. One thing in *my own current project* this changes — and what I would touch first.

## 5. Lab instructions and submission

Each workbook lab follows Target → Concept → Implementation → Verification. Complete the implementation, run **every** verification step, and paste the evidence (terminal excerpts, timings, screenshots of the overlay drills) into your lab journal. Submission = the journal entry + your commit history for the week. Passing is 7/10; the rubric is in the workbook introduction. If a lab takes more than 1.5× the estimated time, stop and post in the cohort channel — stuck-but-silent is the only failure mode trainers cannot help with.

## 6. Self-assessment checkpoints

After each week, answer honestly; any "no" is your homework before the next session:

- **W1:** Can I name the four questions to ask of any framework mechanism, and verify "uncached by default" in a running app?
- **W2:** Can I explain why a layout's state survives navigation — and give one bug that misplaced chrome causes?
- **W3:** Can I say why the repository makes tests browser-free, and name the two write guards?
- **W4:** Can I recite the mutation contract for `cancelEvent` in one sentence, and classify a latency complaint as cost vs perception?
- **W5:** Can I run the curl test against a Server Action and state what must stop it?
- **W6:** Does `node scripts/verify.mjs` pass on my fork, and can I explain each check's pass condition?

## 7. Glossary (first-use definitions)

**RSC (React Server Component)** — a component that runs only on the server and ships its rendered output, not its source, to the browser. **Client island** — a component deliberately marked `'use client'` that ships JavaScript and hydrates. **Server Action** — a `'use server'` function exposed to forms/components over POST RPC; the write path. **Cache Components** — Next.js 16's opt-in caching model (`cacheComponents: true`) built on `'use cache'`. **`cacheLife`** — the profile naming a cache entry's stale/revalidate/expire behaviour. **`cacheTag`** — labels a cache entry so mutations can invalidate it surgically. **`updateTag` / `revalidateTag` / `refresh`** — read-your-writes, stale-while-revalidate, and uncached-only refresh, respectively. **PPR (Partial Prerendering)** — cached shells served instantly while dynamic slots stream; completed by Cache Components. **`proxy.ts`** — the Node-runtime request interceptor replacing `middleware.ts`. **Repository pattern** — one interface over storage with swappable engines. **Progressive enhancement** — forms that work before JavaScript loads. **Idempotency** — replaying a mutation cannot double its effect. **Client budget** — a CI-enforced ceiling on First Load JS per route.

## 8. Post-course action plan (the week after)

1. **Audit your own project** against the final audit (Ch 10 §10.6): one page, five findings, one shipped fix.
2. **Rebuild one flow from your job** using the mutation contract — validation, authorization, idempotency, cache surgery.
3. **Keep the reflexes:** the one-line component audit; the curl test; the "who owns this truth?" question in every review.
4. **Go further:** the ecosystem's mobile-architecture material extends this codebase to PWA/Capacitor/React Native decisions; the portal's 3D cache simulation makes the caching model muscle memory.
5. **Contribute:** the repository is FOSS (MIT code, CC BY-SA docs). Lab journals that become worked examples, or new pitfall fixtures, are the highest-value PRs a graduate can open.
