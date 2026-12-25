> **Status:** Completed: part-08-boundary | **Active:** part-09-tests-deploy | **Next:** — (series complete)

# Part 9 — Tests, Client Budget, and Deployment

> **Prerequisites:** all parts · **Build time:** ~60 minutes

**The Target.** A green contract test suite, a CI-enforced client budget, the repository's own verification script passing, and two deployment runbooks — Next.js app to a Node host, learning portal to GitHub Pages.

**The Concept.** Architecture is real when CI says so. The repository pattern made the domain testable without a browser; the budget turns "keep islands small" into a number; and the two artifacts of this ecosystem deploy on two honest topologies — a runtime for the app, a CDN for the portal.

**The Implementation.**

1. The contract suite — one file, both engines:

```ts
// lib/events/__tests__/repo.contract.test.ts
import { describe, it, expect } from 'vitest';
import { MemoryRepo } from '../repo/memory';
import { seed } from '../repo/seed';
import { CapacityExceededError, DuplicateRegistrationError } from '../errors';

const makeRepo = () => new MemoryRepo(seed());

describe('EventsRepo contract', () => {
  it('lists published events with filters applied', async () => {
    const workshops = await makeRepo().listPublished({ category: 'workshop' });
    expect(workshops.length).toBeGreaterThan(0);
    expect(workshops.every(e => e.category === 'workshop')).toBe(true);
  });

  it('enforces capacity at the repository', async () => {
    const repo = makeRepo();
    const [event] = await repo.listPublished({});
    for (let i = 0; i < event.capacity; i++) {
      await repo.register({ eventId: event.id, attendeeName: `T${i}`, email: `t${i}@x.sg`, role: 'engineer' });
    }
    await expect(repo.register({ eventId: event.id, attendeeName: 'Late', email: 'late@x.sg', role: 'engineer' }))
      .rejects.toThrow(CapacityExceededError);
  });

  it('is idempotent on duplicate registration', async () => {
    const repo = makeRepo();
    const input = { eventId: (await repo.listPublished({}))[0].id, attendeeName: 'Wei Lin', email: 'weilin@x.sg', role: 'engineer' } as const;
    await repo.register(input);
    await expect(repo.register(input)).rejects.toThrow(DuplicateRegistrationError);
    expect((await repo.listRegistrations(input.eventId)).filter(r => r.email === 'weilin@x.sg')).toHaveLength(1);
  });
});
```

*(The reference implementation additionally runs the same suite against `PostgresRepo` in CI with a service container; locally the suite skips that block without Docker.)*

2. Action tests — validation and authorization paths, including the PT-5/PT-6 fixtures asserting the attack now fails.

3. Budget in CI — after `next build`, run the budget script; fail the pipeline over 120 KB First Load JS on public routes. Demonstrate: eagerly import the chart library, watch CI fail, restore the dynamic import inside the island that needs it.

4. Verification pipeline — from the repository root: `node scripts/verify.mjs` audits artifacts (all books/deck/guides present and non-empty), bundle budgets (website dist), offline-fallback markers, `localStorage` import/export logic tests, keyboard/ARIA smoke on built markup, embedded-app smoke (sandbox bundle exists, boots client-side, exposes its reset channel), and simulation smoke (the 3D game's scoring module).

5. **Runbook A — DevFlow Events (Node host).** `npm ci` → `npm run typecheck` → `npm test` → `npm run build` (Turbopack) → provision Postgres → set `DATABASE_URL`, `SESSION_SECRET` → `npm start` (or containerize: Node 20.9+ base, copy standalone output) → smoke: register, cancel as organizer, stale-then-fresh catalog. `proxy.ts` ships with the app; secrets never leave the server env.

6. **Runbook B — Learning portal (GitHub Pages).** Already automated by `.github/workflows/deploy-pages.yml`: `npm ci` in `website/`, build with `VITE_BASE=/<repo>/`, copy `dist/index.html` → `dist/404.html` (client-side routing survives deep links), run `verify.mjs`, upload the Pages artifact. The embedded `/app` view is the client-side sandbox adapter — 100% interactive on static hosting, with a visible "sandbox mode" banner and a reset channel.

7. Commit: `part-09: contract tests, budget CI, verification pipeline, runbooks`.

**The Verification.**

1. `npm test` — contract suite green in milliseconds, no browser, no network.
2. CI (or local replication) — budget check fails the eager-import run and passes the dynamic-import run.
3. `node scripts/verify.mjs` — every check prints PASS with its pass condition visible in the output.
4. Runbook dry-runs — Portal: push to a GitHub repo, enable Pages via Actions; the site loads at `https://<user>.github.io/<repo>/` with deep links (e.g. `/events`) resolving through the 404 copy. App: `npm start` on the Node host; the smoke list above passes against `PostgresRepo`.

**Series complete.** You built the read path, the write path, the cache, the stream, the islands, the boundary, and the proof. The reference implementation in `app/` is your diff target; the workbook's capstone set is your exam. Ship something.
