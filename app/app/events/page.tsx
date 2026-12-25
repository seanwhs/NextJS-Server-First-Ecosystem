import { Suspense } from 'react';
import { listPublishedEvents } from '@/lib/events/queries';
import { EventGrid } from '@/components/EventGrid';
import { CatalogFilters } from './CatalogFilters';
import type { EventCategory } from '@/lib/events/schemas';

export const metadata = {
  title: 'All events — DevFlow Events',
  description: 'Filter workshops, meetups, conferences and hackathons across Singapore.',
};

type CatalogQuery = { category?: string; city?: string; q?: string };

// Cache Components discipline (Next.js 16): searchParams is runtime data, so the
// filter-dependent listing streams inside <Suspense> while the static shell —
// title and layout — prerenders and paints instantly (PPR in action). The params
// promise is passed down and awaited INSIDE the slot, never in the page shell.
export default function EventsCatalog({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">All events</h1>
        <p className="text-sm text-slate-600">Filters live in the URL, so every view is shareable.</p>
      </header>
      <Suspense fallback={<div className="h-9 w-72 animate-pulse rounded-full bg-slate-200" />}>
        <CatalogFilters />
      </Suspense>
      <Suspense fallback={<GridSkeleton count={6} />}>
        <CatalogResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CatalogResults({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const { category, city, q } = await searchParams;
  const validCategory = ['workshop', 'meetup', 'conference', 'hackathon'].includes(category ?? '')
    ? (category as EventCategory) : undefined;
  const events = await listPublishedEvents({ category: validCategory, city, q });
  return (
    <section aria-label="Event results" className="space-y-3">
      <p className="text-sm text-slate-600">{events.length} published events.</p>
      <EventGrid events={events} />
    </section>
  );
}

function GridSkeleton({ count }: { count: number }) {
  return (
    <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-44 animate-pulse rounded-xl border bg-slate-200" />
      ))}
    </div>
  );
}
