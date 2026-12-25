# Introduction — How to Use This Workbook

This workbook is the hands-on counterpart to *Next.js 16 Server-First Architecture*. Each lab corresponds to one chapter, uses the **DevFlow Events** codebase (in `app/` in this repository), and follows the same rhythm: **The Target** (what you will have), **The Concept** (the idea being exercised), **The Implementation** (the steps), and **The Verification** (the proof it works). Every lab ends with a graded checklist and self-check questions whose complete worked answers appear in the Answer Key at the end of this workbook.

**Grading model.** Each lab is scored out of 10: *Implementation* (6 points — steps completed and verified), *Understanding* (2 points — self-check answers correct and in your own words), *Craft* (2 points — code passes lint, types, and the lab's accessibility requirements). A lab is "complete" at 7/10 or higher. The capstone debugging challenges (Set D) are scored separately against the rubric in the Appendix.

**Before Lab 1, complete the environment checklist** (Lab 0): Node.js 22 LTS installed (`node -v` ≥ 22), pnpm/npm current, repository cloned, `npm ci` run in both `app/` and `website/`, and `npm run dev` in `app/` showing the `▲ Next.js 16 (Turbopack)` banner. If any item fails, fix it now — nothing later in this workbook will paper over a broken environment.

> **Trainer note** — In the 6-week cohort, Labs 1–2 run in Week 1, Labs 3–4 in Weeks 1–2, Labs 5–6 in Week 2, Labs 7–8 in Week 3, Labs 9–10 in Weeks 4–5, and the capstone set in Week 6. The self-paced track maps one lab per session.

---

# Lab 1 — Establish the Mental Model and the Baseline (Chapter 1)

**Target.** A written audit of one page of a real (or provided) client-heavy application, plus the DevFlow Events checkout of the audit's first fix. **Prerequisites:** [Lab 0 environment]. **Estimated time:** 45 minutes.

**Concept.** Before changing code, you must be able to *see* the costs the server-first model removes: hydration weight, self-API calls, and state sprawl. This lab makes them visible.

**Implementation.**

1. Run `npm run build` in `app/` and record the **First Load JS** for each route from the output table.
2. Run `grep -rn "'use client'" app/ components/` and list each match with a one-line justification ("needs event handlers", "needs browser API") or verdict ("unjustified — candidate for server component").
3. Run `grep -rn "fetch('/api" app/ components/` — every hit is a self-API call on the read path.
4. Pick the catalog page. In two paragraphs, answer: which components genuinely need the browser, and what would move to the server first?

**Verification.** Your audit document contains: build-size table, `'use client'` inventory with justifications, self-API inventory, and the two-paragraph recommendation. Compare your inventory against the Answer Key's version — the counts should match exactly; the prose is yours.

**Self-check.** (a) State the one-line audit question for every component. (b) Name the three costs from Chapter 1 and one user-visible symptom of each. (c) Give one legitimate example where a large client runtime is the right call.

---

# Lab 2 — Boot the Toolchain and Read the Build (Chapter 2)

**Target.** DevFlow Events running under Turbopack, with four framework claims verified in the terminal. **Prerequisites:** [Lab 1]. **Estimated time:** 40 minutes.

**Concept.** Next.js 16's headline behaviours — Turbopack default, async request APIs, uncached-by-default, split dev logs — are all *checkable*. Engineers who verify claims once stop arguing about them.

**Implementation.**

1. `npm run dev` — confirm the banner shows `▲ Next.js 16 (Turbopack)`.
2. Edit `app/events/[slug]/page.tsx` and remove the `await` before `params`. Record the TypeScript error verbatim. Restore the `await`.
3. Add `const t = new Date().toISOString()` to the catalog page body, render it, and reload twice with the dev log visible. Note whether the timestamp changes per request (it must — uncached by default).
4. Wrap the events query in `'use cache'` with `cacheLife('minutes')` and reload twice again. The second request's Render segment collapses; the timestamp inside the cached function's scope no longer changes per request.
5. Run `npm run build` and record the per-phase timings the output prints.

**Verification.** A short log excerpt for steps 1, 3, 4, and 5, each annotated with the claim it verifies.

**Self-check.** (a) What does `'use cache'` promise about inputs? (b) Which Node.js and TypeScript versions does Next.js 16 require? (c) Name two removed APIs from Next.js 16 and the lesson their removal encodes.

---

# Lab 3 — Build the Route Tree with Structural Resilience (Chapter 3)

**Target.** The full DevFlow Events route tree — catalog, detail, organizer console — with `loading.tsx`, `error.tsx`, `not-found.tsx`, and a one-file `proxy.ts`. **Prerequisites:** [Lab 2]. **Estimated time:** 60 minutes.

**Concept.** Routes are files, and resilience is structural: segment-level states and the network boundary are part of the tree, reviewable in a diff.

**Implementation.**

1. Create `app/events/[slug]/page.tsx` with `await params`, a `getEventBySlug` read, and `notFound()` on a miss.
2. Add the three structural files for the detail segment: a skeleton whose shape mirrors `EventShell` (three ghost cards for similar events), a client `error.tsx` rendering `reset()`, and a `not-found.tsx` with search suggestions.
3. Add `app/events/[slug]/loading.tsx` and prove with an artificial 1.5 s delay in the data function that it paints before data arrives.
4. Move the organizer gate from component-level checks to `proxy.ts`: redirect cookie-less `/organizer` requests to `/sign-in?next=…`, and set `X-Frame-Options` + `X-Content-Type-Options` on every response.
5. Delete the old `middleware.ts` if one exists in your working copy (there should be exactly one interceptor file).

**Verification.** Four checks, each in your lab log: two slugs render from one file; layout persistence (console `console.log` fires once per navigation within the console); the skeleton paints under throttle; a session-less request to `/organizer` redirects with the security headers present.

**Self-check.** (a) Why must `error.tsx` be a client component? (b) What is the difference in scope between `loading.tsx` and a `<Suspense>` boundary? (c) What breaks if you keep both `middleware.ts` and `proxy.ts`?

---

# Lab 4 — The Data Layer: Schemas, Repository, and the Waterfall Fix (Chapter 4)

**Target.** `lib/events/` with Zod schemas, the `EventsRepo` interface, `MemoryRepo` and `PostgresRepo`, and the PT-1 waterfall fixed with a measured before/after. **Prerequisites:** [Lab 3]. **Estimated time:** 75 minutes.

**Concept.** One validation authority, one repository interface, two engines — and data fetching that runs in parallel by construction, not by luck.

**Implementation.**

1. Type the domain: implement `EventSchema`, `RegistrationSchema`, and the `EventCategory` enum exactly as in Chapter 4. Run `tsc --noEmit` — fix any seed fixture the schema rejects (this is the point: types are real).
2. Implement `EventsRepo` (interface), `MemoryRepo` (seeded, capacity guard, idempotent `register`), and wire `getRepo()` to switch on `DATABASE_URL`.
3. **Waterfall drill (PT-1).** In the dashboard page, first write the sequential version (three independent queries awaited in order). Measure with `console.time` against `MemoryRepo` with an artificial 50 ms per-query delay. Record the total. Refactor to `Promise.all` for the independent pair; measure again; move the dependent join *into* the repository as a single query if your engine allows.
4. Run the repo contract test suite (`npm test` in `app/`) — the same six assertions pass against `MemoryRepo`.

**Verification.** Timing table (sequential vs parallel vs joined), green test run, and a `grep` proving no page component calls `fetch('/api/…')` on the read path.

**Self-check.** (a) Why does the repository interface make the same tests valid for both engines? (b) What distinguishes an imaginary data dependency from a real one? (c) Where does authorization belong relative to the repository, and why?
