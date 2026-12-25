# Lab 5 — Server Actions: Registration End to End (Chapter 5)

**Target.** The registration flow working through progressive enhancement, `useActionState`, schema validation, capacity guard, and idempotency — verified with JavaScript disabled. **Prerequisites:** [Lab 4]. **Estimated time:** 60 minutes.

**Concept.** The form posts to a server function; validation happens once at the schema; the server, not the disabled button, enforces the rules.

**Implementation.**

1. Implement `registerForEvent` in `app/actions.ts` with the three reviewed steps: `safeParse` (field errors map), authorization/business checks, repository write with typed error mapping (`CapacityExceededError`, `DuplicateRegistrationError`).
2. Wire `RegistrationForm.tsx` as a client island using `useActionState`; render `pending` and `aria-busy` states; keep the island receiving only `eventId` and `seatsLeft` props.
3. Prove **progressive enhancement**: disable JavaScript in the browser, register, and confirm the redirect and success banner still work (the plain POST path).
4. Prove **server enforcement**: fill a seeded event to capacity via the repo console; confirm the button shows "Sold out", then replay the action's POST directly (fetch/curl) and receive the capacity error message from the server.
5. Prove **idempotency**: register the same email twice; confirm one registration row and the friendly "already registered" message.

**Verification.** Lab log with the four proofs (no-JS path, capacity replay, duplicate path, inline field errors from an empty submit) and the island's final props interface.

**Self-check.** (a) Why is a client-side `required` attribute not validation? (b) What does the action return type give `useActionState` that a thrown error would not? (c) Classify three mutations of your choice into idempotent / non-idempotent and name the protection each needs.

---

# Lab 6 — Cache Components: The Strategy and the Surgery (Chapter 6)

**Target.** A one-screen caching policy implemented with `'use cache'`, `cacheLife`, `cacheTag`, and the correct invalidation API for each mutation; the PT-3 Invisible Mutation reproduced and repaired. **Prerequisites:** [Lab 5]. **Estimated time:** 70 minutes.

**Concept.** Caching is opt-in and tagged; the mutation owns its invalidation; three APIs cover three semantic needs (read-your-writes, SWR, uncached refresh).

**Implementation.**

1. Enable `cacheComponents: true` in `next.config.ts`; restart dev.
2. Cache the catalog and detail reads: `listPublishedEvents` and `getEventBySlug` gain `'use cache'`, `cacheLife('minutes')`, and `cacheTag('events', 'events:<city>')`. Confirm the second load hits cache (Render segment collapses).
3. **Reproduce PT-3**: comment out the action's `updateTag('events')`; register; observe the seats-left badge lying. Restore `updateTag` and observe read-your-writes.
4. Add the policy table as code comments above `queries.ts`: catalog cached `'minutes'`/`events`; my-registrations never cached; seats-left uncached + `refresh()`; organizer aggregates `cacheLife('minutes')` + tag `organizer-stats`.
5. Demonstrate SWR: change seed data externally, hit the catalog (stale answers instantly), hit again (fresh — background revalidate). Demonstrate tag targeting: cache a `venues` entry, run `updateTag('events')`, prove the `venues` entry survived.

**Verification.** Lab log with: cache-hit evidence, PT-3 before/after screenshot notes, SWR sequence, tag-targeting proof, and the policy table.

**Self-check.** (a) Which API gives read-your-writes, and why is it Actions-only? (b) Why did `revalidateTag` gain a required profile argument in Next.js 16? (c) Say the one-sentence mutation contract for `cancelEvent`.

---

# Lab 7 — Streaming and Honest Skeletons (Chapter 7)

**Target.** A streamed "similar events" slot with a structure-mirrored skeleton, verified by a three-frame overlay; the PT-4 Skeleton Swap reproduced and repaired. **Prerequisites:** [Lab 6]. **Estimated time:** 55 minutes.

**Concept.** The fallback is a layout commitment. Streaming is a perception tool; caching is a cost tool; the two compose.

**Implementation.**

1. Wrap `SimilarEvents` in `<Suspense>` with a three-ghost-card skeleton matching the resolved cards' height and grid.
2. Verify the stream with `curl -N`: two HTML flushes (shell, then slot).
3. **Reproduce PT-4**: replace the skeleton with a small spinner; capture frames at 0 ms / 300 ms / post-resolve on a throttled connection; overlay them and observe the footer jump. Restore the honest skeleton and repeat — zero movement.
4. Move the boundary up (wrap the whole page) and observe the shell no longer paints early; restore the slot-level boundary.
5. With `cacheComponents: true`, confirm the catalog's prerendered shell serves the second hit while the dynamic slot streams fresh.

**Verification.** The three-frame overlay (before/after fix), the curl excerpt, and one sentence classifying a latency complaint of your choice as a cost problem or a perception problem.

**Self-check.** (a) What is the fallback *committing* to? (b) When is `loading.tsx` the right tool versus `<Suspense>`? (c) Why can a cached page still feel slow, and what fixes each half?

---

# Lab 8 — Client Discipline: Islands and State Classification (Chapter 8)

**Target.** The catalog's filter bar as a URL-driven island; a `'use client'` audit of the whole app; every piece of state classified into the four owners. **Prerequisites:** [Lab 7]. **Estimated time:** 60 minutes.

**Concept.** `'use client'` is a capability claim; state ownership follows data ownership; the URL is the best state manager you are not using.

**Implementation.**

1. Implement `CatalogFilters` as a client island writing `?category=…&city=…` via `useRouter`/`useSearchParams`; the catalog re-renders from `searchParams` server-side.
2. Prove URL round-trips: copy the filtered URL into a new tab; press back; both restore state.
3. **Reproduce PT-2**: add `'use client'` to the catalog page itself; record the build output's First Load JS delta; revert with the island approach and record the smaller number.
4. Run the audit: for each `'use client'` file, name the browser capability; delete or shrink any island that cannot.
5. Produce the state table for five features (seat count, filter selection, accordion, draft title, theme) — owner, storage, and refresh mechanism for each.

**Verification.** Build-size comparison (PT-2 before/after), the audit list, and the state table reviewed against the Answer Key.

**Self-check.** (a) Why does "it needs `useState`" not justify a client boundary? (b) Which state class does a copied `seatsLeft` violate, and what bug does it cause? (c) When is `useState` exactly correct?

---

# Lab 9 — The Boundary: proxy.ts, Authorization, and Secrets (Chapter 9)

**Target.** One `proxy.ts` with gatekeeping + policy headers; action-level authorization for organizer mutations; the PT-5 Hidden-≠-Authorized attack demonstrated and closed; a clean secrets audit. **Prerequisites:** [Lab 8]. **Estimated time:** 55 minutes.

**Concept.** Authentication is "who is asking" (boundary); authorization is "may this identity do this thing" (action). Hidden UI is presentation, not security.

**Implementation.**

1. Finalize `proxy.ts` (redirect + headers) and delete any `middleware.ts` remnant.
2. Implement `cancelEvent` with session → role → ownership checks exactly as in Chapter 9.
3. **Run the PT-5 attack** against the provided vulnerable fixture (`fixtures/pt5-vulnerable/`): replay the action POST as a non-organizer with a valid session; observe the cancel succeed. Then apply the fix and observe rejection.
4. Run the curl test from the chapter: forged-session replay of each organizer action; every one must reject server-side.
5. Secrets audit: `grep -rn "process.env" app/ components/ | grep -v "use server\|server-only"` must return zero component files; confirm no `NEXT_PUBLIC_` prefix guards anything sensitive.

**Verification.** Attack transcript (vulnerable vs fixed), header dump from the proxy, and the clean secrets grep.

**Self-check.** (a) Why can the proxy not replace action-level authorization? (b) What does `NEXT_PUBLIC_` promise, and to whom? (c) State the "curl test" as a rule you could enforce in code review.

---

# Lab 10 — Tests, Budget, and Deployment (Chapter 10)

**Target.** The repo contract suite green; a CI-enforced client budget; the verification script passing; and a written deployment runbook for both artifacts. **Prerequisites:** [Lab 9]. **Estimated time:** 70 minutes.

**Concept.** Architecture is real when CI says so. Two artifacts, two topologies: static portal to GitHub Pages, Next.js app to a Node host.

**Implementation.**

1. Extend the repo contract suite with the idempotency and capacity tests from Chapter 10; run `npm test` in `app/` — all green against `MemoryRepo`.
2. Add the client budget check to CI: fail any route whose First Load JS exceeds 120 KB gzipped; demonstrate by temporarily importing the chart library eagerly, watching CI fail, and restoring the dynamic import.
3. Run `node scripts/verify.mjs` from the repository root; record the artifact audit, bundle budget, offline-fallback, and accessibility smoke results.
4. Write the deployment runbook (one page): portal build with `VITE_BASE`, 404 copy, Pages activation; app build with Turbopack, `DATABASE_URL`, proxy in place.
5. **Migration mini-exercise**: take the provided legacy SPA page (`fixtures/legacy-spa/`), apply the five-move blueprint, and record First Load JS and time-to-content before/after.

**Verification.** CI screenshot/log with the budget check, `verify.mjs` output, and the runbook.

**Self-check.** (a) Why does the repository pattern make the domain testable without a browser? (b) What two numbers does the migration report, and why those? (c) Which artifact needs a server runtime, and what does the other need instead?
