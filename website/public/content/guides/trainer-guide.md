# Trainer Guide — Next.js 16 Server-First Architecture Cohort

This guide equips the trainer to run the 6-week blended cohort: run-of-show, facilitation cues, live-demo scripts, misconception remediation, and assessment. It assumes the cohort uses the full ecosystem: main book, companion workbook, tutorial series, slide deck, learning portal (with embedded sandbox and problem bank).

## 1. Course at a glance

**Audience:** working adult developers and career-switchers with React fundamentals, no assumed Next.js experience. **Format:** 6 weeks × one 3-hour live lab (evenings, Singapore time) + self-paced reading and workbook labs (~4 h/week). **Total learning time:** ~42 hours. **Cohort size:** 8–16 (pair labs for larger cohorts). **Assessment:** weekly lab completion (7/10 to pass) + capstone debugging set (≥ 42/60, D3 and D5 mandatory).

| Week | Module | Book chapters | Workbook | Live-lab focus |
| --- | --- | --- | --- | --- |
| 1 | M1–M2 Mental model, toolchain | Ch 1–2 | Labs 0–2 | Baseline audit; boot under Turbopack; verify claims |
| 2 | M3 Routing + resilience | Ch 3 | Lab 3 | Route tree, structural states, proxy skeleton |
| 3 | M4–M5 Data + mutations | Ch 4–5 | Labs 4–5 | Repo pattern; waterfall drill; registration E2E |
| 4 | M6–M7 Caching + streaming | Ch 6–7 | Labs 6–7 | Cache policy; PT-3; skeleton overlay drill |
| 5 | M8–M9 Client + boundary | Ch 8–9 | Labs 8–9 | PT-2 drill; PT-5 attack lab; secrets audit |
| 6 | M10 Tests + deploy + capstone | Ch 10 | Lab 10 + Set D | Budget CI; verify pipeline; capstone clinic |

## 2. Run-of-show template (each live lab)

| Segment | Minutes | What happens |
| --- | --- | --- |
| Recap + self-check poll | 15 | 3 problem-bank questions on last week's module (portal), discuss wrong answers |
| Concept talk | 30 | Slides for the week's module; Four-Question framework on every concept |
| Live demo | 30 | Scripted demo (see §4) with pre-planned failure |
| Paired lab | 75 | The week's workbook lab; trainer circulates with troubleshooting matrix |
| Show & tell + exit ticket | 30 | Two pairs demo verification steps; each learner writes one sentence: "the mutation owns its ___" style completion |

## 3. Slide-by-slide facilitation cues

- **Slide 3 (manifesto):** ask the room "which of the five lines would your current project fail?" — 2-minute pair share before advancing.
- **Slide 7 (rendering spectrum):** run the live poll: "where does your home page sit?" Most answer wrong (static) — the correction lands the chapter's point.
- **Slide 12 (proxy.ts):** demo the rename live; emphasize *one boundary file* — ask who still has a `middleware.ts` in a real project.
- **Slide 18 (three surgeries):** have learners chant the selection rule; it is the most-tested rubric item in the capstone.
- **Slide 24 (skeleton overlay):** run the PT-4 three-frame demo live; the visible layout jump converts skeptics faster than any argument.
- **Slide 31 (final audit):** close by having each learner audit *their own* current codebase for one item; assignment is due next week.

## 4. Live-demo scripts (with planned failure)

**Demo A — Uncached by default (Week 1).** Timestamp inside a page: reload twice, changes. Add `'use cache'` + `cacheLife('minutes')`: second reload freezes. *Planned failure:* remove the directive and expect the cache to persist "for a bit" — it does not; default is dynamic. The failure is the lesson.

**Demo B — The waterfall (Week 3).** PT-1 fixture with 3 × 50 ms delays: measure 150 ms. `Promise.all`: 50 ms. *Planned failure:* put the dependent join in `Promise.all` anyway — type error; dependencies live in data, not syntax.

**Demo C — The invisible mutation (Week 4).** Comment out `updateTag('events')`; register; badge lies. Restore; badge truth. *Planned failure:* use `refresh()` instead — cached shell stays stale; wrong surgery, right intent.

**Demo D — The boundary attack (Week 5).** Replay `cancelEvent` POST as attendee: fixture succeeds (alarm!), fixed action rejects. *Planned failure:* "fix" by hiding the button only — the curl replay still succeeds; naming the failure is the point.

**Demo E — Stream under curl (Week 4).** `curl -N` the detail page: two flushes visible in the terminal. *Planned failure:* wrap the whole page in Suspense — one flush, benefit gone; boundary placement matters.

## 5. Misconception matrix

| Misconception | Signal | Remediation |
| --- | --- | --- |
| "'use client' = bad" | Learners delete islands wholesale | Reframe: capability claim; audit with four questions, not prohibition |
| "Server Actions are APIs" | Learners add GET-style reads via actions | Route reads through queries/components; actions are for writes |
| "Caching is dangerous, avoid it" | All-uncached apps after Week 4 | Start from the policy table; tags make invalidation safe and surgical |
| "Streaming = slower total load" | Confusion in Week 4 | Same total time, earlier first paint; the overlay makes it visceral |
| "The proxy is our security layer" | PT-5 fixture shocks | Boundary gate ≠ authorization; the curl test is the rule |
| "SSR means no SEO issues" | Metadata skipped | `generateMetadata` on the detail route in Lab 10's bonus; verify with view-source |

## 6. Troubleshooting matrix

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Dev banner says webpack | Old scaffold | Update `package.json` scripts to `--turbopack`; re-run `npm ci` |
| TS error on `params.slug` | Sync params habit (pre-15/16) | `const { slug } = await params` — everywhere, including layouts |
| `updateTag` import error | Called outside a Server Action | Move into the action, or use `revalidateTag(tag, profile)` |
| 404 on deep link of the portal | Missing 404.html copy | Run the build postbuild step (copies `dist/index.html` → `dist/404.html`) |
| Sandbox iframe blank on Pages | Wrong base path | Rebuild sandbox with `base: './'`; confirm `website/public/app/index.html` exists |
| Postgres tests skipped locally | No Docker service | Expected; CI runs the full matrix — say so, do not fake it |

## 7. Assessment and rubric notes

Grade labs with the workbook's 10-point model; the capstone uses its 4-criterion rubric (diagnosis 3, correct-layer fix 3, reproducible proof 3, regression guard 1). Calibrate grading in Week 1: grade one sample lab as a group. The two mandatory capstone passes — PT-3 (data integrity) and PT-5 (security) — are non-negotiable because they protect users, not marks. Rubric notes for edge cases: a learner who fixes D1 with an N+1 join instead of `Promise.all` earns the diagnosis points but not the fix points — the fix must be at the layer that owns the problem. Learners who complete early do the bonus items (metadata, `generateStaticParams`, budget tightening) rather than freestyle features.

## 8. Cohort logistics (Singapore context)

Evening sessions 19:00–22:00 SGT; venue or videoconference; labs pair-programmed on personal machines (no vendor tooling required — full FOSS stack). Accessibility: slides use WCAG-AA contrast, the portal reader has a keyboard-complete path, and all demos are verbalized for screen-reader parity. Class agreement: no production credentials in the room; all sample data is synthetic; the codebase is FOSS (MIT) and learners' forks belong to them.
