> **Status:** Completed: part-06-caching | **Active:** part-07-client-discipline | **Next:** part-08-boundary

# Part 7 — Client Discipline: Islands, URL State, and the Budget

> **Prerequisites:** part-04, part-06 · **Build time:** ~50 minutes

**The Target.** The catalog filter bar as a URL-driven client island; a capability-justified `'use client'` audit of the whole app; a CI-ready client budget check.

**The Concept.** `'use client'` is a capability claim — the component needs handlers, browser APIs, or live measurement — and everything it imports crosses the boundary with it. State has four lawful owners: the server (database truth), the URL (shareable view state), the component (local UI), and the device (persistent client state). Filters belong to the URL: shareable, restorable, and server-readable.

**The Implementation.**

1. The island — small, no fetch, no store:

```tsx
// app/events/CatalogFilters.tsx
'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { categories } from '@/lib/events/categories';

export function CatalogFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    router.push(`${pathname}?${next}`, { scroll: false });
  }

  return (
    <div role="group" aria-label="Filter events" className="flex flex-wrap gap-2">
      {categories.map(c => (
        <button key={c}
          aria-pressed={params.get('category') === c}
          onClick={() => setFilter('category', c)}
          className="rounded-full border px-3 py-1.5 text-sm aria-pressed:bg-slate-900 aria-pressed:text-white">
          {c}
        </button>
      ))}
    </div>
  );
}
```

2. The catalog page stays a Server Component: it reads `await searchParams` and re-renders the grid when the island changes the URL. The island writes state; the server owns the data; nobody mirrors seat counts into `useState`.

3. **The PT-2 drill** — feel the trap, then undo it: temporarily add `'use client'` to `app/events/page.tsx`, run `npm run build`, and record First Load JS. Revert to the island and record again. The delta is the hydration tax you just declined to ship.

4. The budget — one script CI can run (the reference implementation ships it as `scripts/check-budget.mjs`): parse `next build`'s route table, fail any public route whose First Load JS exceeds **120 KB gzipped**. Wire it after `next build` in CI (Part 9).

5. Audit: `grep -rn "'use client'" app/` — each hit must name its capability in a comment (`// island: click handlers + URL write`). Any file that cannot, gets demoted.

6. Commit: `part-07: url-driven filter island, client budget, boundary audit`.

**The Verification.**

1. **URL round-trip** — click "workshop", copy the URL (`/events?category=workshop`) into a new tab: the filtered view renders server-side. Press back: state restores. That is URL state doing its job.
2. **Budget deltas** — the PT-2 drill's before/after First Load JS numbers are in your lab log, and the island build is the smaller one by a wide margin.
3. **Audit clean** — every `'use client'` file names a capability; the catalog page is server-side again.
4. **State table** — five features classified (seat count → server; filter selection → URL; accordion → local UI; draft title → persistent client; theme → persistent client) with owner, storage, and refresh mechanism. Compare against the workbook's Worksheet C.

> **The classification habit:** when a bug says "two tabs disagree," "refresh lost my filter," or "the bundle grew but features did not," you are looking at a state-classification violation. The table fixes arguments before they become tickets.
