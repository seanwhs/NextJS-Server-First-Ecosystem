> **Status:** Completed: part-03-data-layer | **Active:** part-04-streaming | **Next:** part-05-actions

# Part 4 — Streaming, Suspense, and Honest Skeletons

> **Prerequisites:** part-03 · **Build time:** ~45 minutes

**The Target.** The detail page with a fast shell and a streamed "similar events" slot behind a structure-mirrored skeleton — verified with `curl -N` and a three-frame overlay.

**The Concept.** Streaming makes the slowest query stop setting the price of the whole page: React ships the shell immediately and fills `<Suspense>` holes as they resolve. The fallback is a *layout commitment* — it must occupy the box the content will fill, or you ship the PT-4 jank. With Cache Components enabled (Part 6 flips the switch), the shell itself becomes a prerendered artifact; today you build the streaming shape that PPR will later make free.

**The Implementation.**

1. A deliberately slow slot — a stand-in for the similarity join (~600 ms in production):

```tsx
// app/events/[slug]/SimilarEvents.tsx — a Server Component, uncached
import { getRepo } from '@/lib/events/repo';
import type { Event } from '@/lib/events/schemas';

export async function SimilarEvents({ event }: { event: Event }) {
  await new Promise(r => setTimeout(r, 600));            // simulate the slow join
  const similar = await getRepo().listPublished({ category: event.category });
  const others = similar.filter(e => e.id !== event.id).slice(0, 3);
  return (
    <section className="grid gap-3 sm:grid-cols-3">
      {others.map(e => (
        <a key={e.id} href={`/events/${e.slug}`} className="rounded border bg-white p-4 hover:shadow-sm">
          <h3 className="font-semibold">{e.title}</h3>
          <p className="text-sm text-slate-600">{e.startsAt.toISOString().slice(0, 10)} · {e.venue}</p>
        </a>
      ))}
    </section>
  );
}
```

2. The honest skeleton — same box, same grid, same count:

```tsx
// app/events/[slug]/SimilarEventsSkeleton.tsx
export function SimilarEventsSkeleton() {
  return (
    <section aria-busy="true" className="grid gap-3 sm:grid-cols-3">
      {[0, 1, 2].map(i => (
        <div key={i} className="h-28 animate-pulse rounded border bg-slate-200" />
      ))}
    </section>
  );
}
```

3. Compose the page — shell fast, hole slow:

```tsx
// app/events/[slug]/page.tsx (excerpt)
import { Suspense } from 'react';
import { SimilarEvents } from './SimilarEvents';
import { SimilarEventsSkeleton } from './SimilarEventsSkeleton';

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  return (
    <EventShell event={event}>
      <Suspense fallback={<SimilarEventsSkeleton />}>
        <SimilarEvents event={event} />
      </Suspense>
    </EventShell>
  );
}
```

4. Commit: `part-04: streamed similar-events slot with mirrored skeleton`.

**The Verification.**

1. `curl -N -s http://localhost:3000/events/<seeded-slug>` prints **two** HTML flushes: the shell (title, venue, registration placeholder), then the similar-events section. Streaming is observable, not folklore.
2. **Three-frame overlay (PT-4 drill):** throttle to "Slow 3G", screenshot at 0 ms and 300 ms and post-resolve, overlay the frames: with the honest skeleton, nothing moves above the fold. Swap the fallback for a one-line spinner, repeat, and watch the footer jump ~40 px. Restore the honest skeleton.
3. Move `<Suspense>` to wrap the whole page body and observe: the shell no longer paints before data — you killed the benefit by misplacing the boundary. Restore the slot-level boundary.
4. `loading.tsx` (Part 2) still guards *navigation into* the route; `<Suspense>` guards the slot *within* it. Both can coexist — name the difference in one sentence in your commit message.

> **What you just learned to feel:** caching and streaming solve different problems. Caching asks "must we compute this again?" — a cost question. Streaming asks "must the user wait to see the page?" — a perception question. DevFlow Events will use both: a cached shell (Part 6) that streams instantly, and an uncached slot that streams fresh. Same URL, two cost profiles.
