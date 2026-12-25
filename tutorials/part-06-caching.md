> **Status:** Completed: part-05-actions | **Active:** part-06-caching | **Next:** part-07-client-discipline

# Part 6 — Caching: Cache Components and the Three Surgeries

> **Prerequisites:** part-05 · **Build time:** ~55 minutes

**The Target.** A one-screen caching policy implemented with `'use cache'`, `cacheLife`, and `cacheTag` — and every mutation performing explicit, correct cache surgery (`updateTag` / `revalidateTag(tag, profile)` / `refresh`). The PT-3 Invisible Mutation reproduced, then repaired.

**The Concept.** Next.js 16 makes caching opt-in and explicit: `cacheComponents: true` turns on the model, and *uncached code runs per request by default*. A cached entry has a compiler-generated key, a `cacheLife` profile (stale/revalidate/expire semantics), and tags that mutations target. Invalidation is a property of the mutation, not a ritual.

**The Implementation.**

1. Enable the model:

```ts
// next.config.ts
import type { NextConfig } from 'next';
const nextConfig: NextConfig = { cacheComponents: true };
export default nextConfig;
```

2. Tag the shared reads — the functions from Part 3 gain three lines:

```ts
// lib/events/queries.ts
import { cacheLife, cacheTag } from 'next/cache';
import { getRepo } from './repo';
import type { Filters } from './repo/types';

export async function listPublishedEvents(filters: Filters) {
  'use cache';
  cacheLife('minutes');
  cacheTag('events', `events:${filters.city ?? 'all'}`);
  return getRepo().listPublished(filters);
}

export async function getEventBySlug(slug: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag('events');
  return getRepo().getBySlug(slug);
}
```

3. The policy, as a code comment the whole team can quote:

```ts
/*
 * DevFlow Events caching policy
 * - Catalog list / event detail: 'use cache', cacheLife('minutes'), tag 'events'.
 * - "My registrations": NEVER cached (reads cookies per request).
 * - "Seats left": uncached read; refresh() after mutations keeps it honest.
 * - Organizer aggregates: 'use cache', cacheLife('minutes'), tag 'organizer-stats'.
 * Rule: cache what is shared and stable; never cache what is personal;
 *       let tags make invalidation surgical; let the mutation lead.
 */
```

4. Surgery in the actions — read-your-writes where it matters:

```ts
// app/actions.ts (registerForEvent, before redirect)
import { updateTag } from 'next/cache';
updateTag('events');
redirect(...);
```

```ts
// app/actions.ts (cancelEvent — organizer console)
'use server';
import { updateTag } from 'next/cache';
export async function cancelEvent(eventId: string) {
  // authorization added in Part 8; data rule today
  await getRepo().cancel(eventId);
  updateTag('events');
}
```

API selection rule, as code review guidance: the *user must see their own write now* → `updateTag(tag)` (Actions-only, read-your-writes). *Eventual consistency is fine* → `revalidateTag(tag, 'max')` (serve stale instantly, revalidate in background; the profile argument is required in Next.js 16). *A badge fed by uncached data changed* → `refresh()` (re-runs uncached reads only; caches untouched).

5. Commit: `part-06: cache components policy + updateTag surgery on mutations`.

**The Verification.**

1. **Cache hit is visible** — load `/events` twice; the second request's Render segment in the dev log collapses (shell served from cache).
2. **Reproduce PT-3** — comment out `updateTag('events')` in `registerForEvent`; register; the detail badge still shows the old seat count. Restore; register again; the redirected page already shows the decrement. That is read-your-writes.
3. **SWR behaviour** — modify seed data out-of-band; first catalog hit returns the stale copy instantly; the next hit reflects the change (background revalidate).
4. **Tag targeting** — cache a `getVenues()` with tag `venues`; run `updateTag('events')`; prove the `venues` entry survived (its Render segment stays collapsed) while `events` entries revalidated. Tags are surgical, not global.
5. **Uncached stays uncached** — the "seats left" read has no `'use cache'`; a timestamp inside it changes per request, exactly as Chapter 2 promised.

> **The one-sentence contract you now enforce in review:** for every write, name its tags and its API, out loud. If the sentence does not exist, the mutation is not finished.
