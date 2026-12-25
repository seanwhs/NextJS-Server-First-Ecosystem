# Architecture Worksheets

Use these worksheets during design reviews or the capstone. Each is structured so that a completed sheet *is* the review artifact — every field has a worked example from DevFlow Events in the Answer Key, and no field may be left blank.

## Worksheet A — Route Tree Plan

| Field | Your answer (worked example in Key) |
| --- | --- |
| Segments and their files | `/` home, `/events` catalog, `/events/[slug]` detail, `/organizer` console (grouped), `api/events` handler |
| Layout boundaries and what state they preserve | root shell (header/footer); console sidebar with registration counts |
| Structural states per segment | detail: `loading.tsx`, `error.tsx`, `not-found.tsx`; catalog: `loading.tsx` |
| Dynamic segments and their params (async!) | `[slug]` → `await params` |
| Boundary rules in `proxy.ts` | `/organizer` session gate; security headers on all responses |

## Worksheet B — Component Boundary Audit

For every component in the diff, complete one row. The example row is filled; complete the rest.

| Component | Needs browser? (capability) | Island or server? | Large dependency? | Verdict |
| --- | --- | --- | --- | --- |
| `CatalogFilters` | click handlers, URL write | island | none | keep, ~2 KB |
| `EventGrid` | none | server | none | demote from client (PT-2 fix) |
| *(yours)* | | | | |

## Worksheet C — State Classification Sheet

| Feature | Class (1–4) | Owner | Storage | Refresh mechanism |
| --- | --- | --- | --- | --- |
| Seats left | 1 server | database | repo read (uncached) | cache surgery + `refresh()` |
| Filter selection | 2 URL | address bar | `searchParams` | `router.push` |
| Accordion open | 3 local UI | component | `useState` | n/a |
| *(yours)* | | | | |

## Worksheet D — Mutation Contract

One sheet per Server Action. The example is filled; complete yours before review.

| Field | Worked example: `registerForEvent` |
| --- | --- |
| Validation authority | `RegistrationSchema.safeParse` — errors map to field keys |
| Authorization check | public write; capacity and duplicate checks at repo |
| Idempotency class | idempotent (duplicate returns existing registration) |
| Cache surgery | `updateTag('events')` — read-your-writes for the registrant |
| Failure UX | inline field errors; sold-out / duplicate messages via `useActionState` |
| Attack it must survive | replayed POST, forged capacity, double-click, JS disabled |

## Worksheet E — Caching Policy Table

| Read/write | Cached? | `cacheLife` | Tags | Invalidation API | Tolerance |
| --- | --- | --- | --- | --- | --- |
| Catalog list | yes | `minutes` | `events`, `events:<city>` | `updateTag` on mutation | seconds |
| My registrations | no | — | — | `refresh()` after writes | never stale |
| Organizer aggregates | yes | `minutes` | `organizer-stats` | `revalidateTag(tag, 'max')` | minutes |
| *(yours)* | | | | | |

---

# Capstone — Debugging Challenge Set

Six challenges, one per Pitfall Trap. Each provides a fixture in `app/fixtures/` that reproduces the bug; your job is to diagnose, fix, and *prove* the fix. Score with the rubric below.

**D1 — The Data Waterfall (PT-1).** `fixtures/pt1-dashboard/` renders a dashboard with four sequential awaits (three independent). *Diagnose:* identify the imaginary dependencies. *Fix:* parallelize independent reads; move the dependent join into the repository. *Prove:* timing table showing ≥ 2.5× improvement.

**D2 — The Eager Boundary (PT-2).** `fixtures/pt2-catalog/` ships the whole catalog as a client tree because one filter needs state. *Diagnose:* run the four-question audit. *Fix:* extract the URL-driven island. *Prove:* First Load JS before/after and the audit list.

**D3 — The Invisible Mutation (PT-3).** `fixtures/pt3-stale/` writes registrations without cache surgery. *Diagnose:* explain why the database and the UI disagree. *Fix:* the correct invalidation API for read-your-writes. *Prove:* badge decrements after redirect; SWR sequence documented.

**D4 — The Skeleton Swap (PT-4).** `fixtures/pt4-skeleton/` uses a spinner fallback. *Diagnose:* three-frame overlay showing layout jump. *Fix:* structure-mirrored skeleton with reserved height. *Prove:* overlay shows zero movement; heights within 4 px.

**D5 — Hidden ≠ Authorized (PT-5).** `fixtures/pt5-vulnerable/` hides the Cancel button but the action trusts callers. *Diagnose:* replay the action POST as a non-organizer. *Fix:* session → role → ownership checks in the action. *Prove:* attack transcript, before vs after.

**D6 — The Unvalidated Action (PT-6).** `fixtures/pt6-trusting/` reads `formData` fields as trusted types. *Diagnose:* craft a POST with a 10 MB "name", a negative seat delta, and an unknown `eventId`. *Fix:* schema parse at the boundary; typed errors; repo guards. *Prove:* attack transcript with the three hostile payloads, each rejected with a specific message.

## Scoring rubric (per challenge, 10 points)

| Criterion | Points | Evidence expected |
| --- | --- | --- |
| Diagnosis names the trap and its mechanism | 3 | 2–3 sentences in your own words, referencing the failing behaviour |
| Fix is minimal and at the correct layer | 3 | diff touches the layer that owns the problem (no workarounds in the UI) |
| Proof is reproducible | 3 | transcript/timing/overlay another engineer could rerun |
| Regression guard added | 1 | a test or CI check that fails if the bug returns |

A capstone pass requires ≥ 42/60 with D3 and D5 mandatory-pass (these two guard data integrity and security).

---

# Appendix — Answer Key (Complete Worked Answers)

This key covers every lab self-check and every capstone diagnosis. Use it *after* attempting the work — the value is in the attempt.

## Lab 1

**(a)** *"Does this component need the browser, or does the browser merely receive its output?"* — asked of every component before granting `'use client'`.

**(b)** Hydration tax → a page of fifty components ships and re-executes all fifty for two interactive pieces; the user pays in data and battery. Self-API toll → a spinner while `/api/events` round-trips to the same machine's database; the user pays in time-to-content. State sprawl → two tabs disagree on seat availability; the user pays in trust.

**(c)** A live collaborative whiteboard (or offline-first field tool) genuinely belongs client-side for sub-100 ms interaction; even then the hosting page and surrounding app remain server-first.

## Lab 2

**(a)** That identical arguments should return the same result *until a tagged mutation invalidates it* — with a declared staleness tolerance.

**(b)** Node.js ≥ 20.9 (18 dropped), TypeScript ≥ 5.1; App Router runs React 19.2.

**(c)** `next lint` removed (one tool, one job — frameworks should not own lint policy); sync `params`/`cookies()` removed (request time must be explicit); single-arg `revalidateTag` deprecated (invalidation and staleness are one decision). Any two, correctly explained.

## Lab 3

**(a)** It receives `reset()` — the retry handle — which only exists in the browser; a server component cannot attach retry handlers.

**(b)** `loading.tsx` wraps the whole route segment (route-level wait, skeleton replaces the page); `<Suspense>` wraps a slot inside a page (widget-level wait, shell already painted).

**(c)** Two interceptors run: the deprecated Edge `middleware.ts` can execute instead of your Node `proxy.ts` on some paths, so your security gate may silently never run. Exactly one boundary file must exist and be verified.

## Lab 4

**(a)** Both engines implement the same interface; the tests assert the *contract* (list/filter/capacity/idempotency), which is engine-independent. Storage is a detail.

**(b)** A real dependency exists when a later read *uses* an earlier result (its arguments need it). An imaginary one is sequential only by syntax — `Promise.all` removes it.

**(c)** Inside the Server Action/query path, before the repository write: the repo can enforce data rules (capacity), but *role/identity* checks need the request context only the action has.

## Lab 5

**(a)** HTML constraints are UX for honest users; any attacker bypasses them with `curl`. Validation authority = the Zod schema inside the action.

**(b)** A typed result object threads cleanly into `useActionState` for inline, restorable field errors; a thrown error produces an error boundary, not a form UX.

**(c)** Register → idempotent (duplicate returns existing). Charge payment → non-idempotent (needs idempotency key or explicit confirm). Update profile → idempotent (last write wins with audit).

## Lab 6

**(a)** `updateTag(tag)` — Actions-only because it expires *and re-reads within the request*, which requires the action's execution context; that is the read-your-writes guarantee.

**(b)** Because "when may a stale copy be served" and "how long may it live" are one decision; the profile argument makes SWR explicit (`'max'` recommended).

**(c)** *"Cancel event: the organizer's console must reflect it immediately — `updateTag('events')`; the public catalog may lag seconds — the `'minutes'` profile covers it."*

## Lab 7

**(a)** The fallback commits to the *resolved layout*: same box, same grid position, same count — so the swap moves nothing the user is reading.

**(b)** `loading.tsx` when the whole segment waits (route-level); `<Suspense>` when one widget is slow inside an otherwise-fast page (slot-level).

**(c)** Cached-but-unstreamed blocks on its slowest (cheap) hole — a cost problem; fix with cache tuning. Uncached-but-unstreamed blocks the whole paint — a perception problem; fix with slot-level Suspense. Compose both for shell-instant + fresh holes.

## Lab 8

**(a)** `useState` runs in both worlds; the boundary is justified by *browser capabilities* (handlers, APIs). "Needs state" for server data is PT-2's signature.

**(b)** Class 1 (server state). The copy drifts on any concurrent write — two tabs disagree; refresh "reverts" the badge.

**(c)** For class 3 local UI state — accordion open, focused input, animation frames — inside the smallest island, with no guilt.

## Lab 9

**(a)** The proxy answers "who is asking" at path granularity; it cannot know row-level facts ("does this session organize event #7?"). Only the action, with request context and repo data, can decide per-effect authority.

**(b)** That the value is public — compiled into every visitor's bundle. It must never carry secrets.

**(c)** *"For every Server Action: if I called it from curl with a forged session, what stops it?"* — and the answer must be code inside the action, reviewed like any other security control.

## Lab 10

**(a)** Domain behaviour (validation, capacity, idempotency) is plain server code against an interface; no browser, no network, milliseconds per test.

**(b)** First Load JS (what users pay) and p75 time-to-content (what users feel). Both are user-visible outcomes, not artifact counts.

**(c)** DevFlow Events (`app/`) needs a Node runtime + Postgres. The portal needs a static CDN — hence its embedded app is the client-side sandbox adapter.

## Capstone diagnoses (one-line keys)

**D1** imaginary dependencies sequenced by syntax → parallelize + join in repo. **D2** one filter's state justified a whole-page boundary → island at the capability. **D3** write without invalidation → `updateTag` in the action. **D4** fallback broke a layout commitment → mirrored skeleton, reserved height. **D5** hidden UI substituted for authorization → checks in the action. **D6** trusted client input → schema parse + typed errors + repo guards.

> **Key Concept (the workbook in one line)** — every fix in this key repairs *ownership*: data to the server, truth to its owner, consequences to the mutation, authority to the boundary. Fix the ownership and the bug class disappears; fix the symptom and it returns.
