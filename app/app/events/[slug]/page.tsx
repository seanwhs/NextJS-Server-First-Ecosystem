import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getEventBySlug } from '@/lib/events/queries';
import { seatsLeft } from '@/lib/events/repo/types';
import { SimilarEvents } from './SimilarEvents';
import { SimilarEventsSkeleton } from './SimilarEventsSkeleton';
import { RegistrationForm } from './RegistrationForm';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: 'Event not found — DevFlow Events' };
  return { title: `${event.title} — DevFlow Events`, description: event.description.slice(0, 150) };
}

// The params promise passes into the Suspense slot and is awaited inside
// EventContent — the page shell stays prerenderable under cacheComponents.
export default function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <EventContent params={params} />
    </Suspense>
  );
}

async function EventContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const remaining = seatsLeft(event);
  const priceLabel = event.priceSgd === 0 ? 'Free' : `S$${event.priceSgd.toFixed(0)}`;

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
          <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-medium capitalize text-white">{event.category}</span>
          <time dateTime={event.startsAt.toISOString()}>
            {event.startsAt.toLocaleString('en-SG', { dateStyle: 'full', timeStyle: 'short' })}
          </time>
          <span>· {Math.round(event.durationMinutes / 60)}h · {event.venue} · {priceLabel}</span>
        </div>
        <h1 className="text-3xl font-bold">{event.title}</h1>
        <p className="max-w-3xl text-slate-700">{event.description}</p>
        {event.tags.length > 0 && (
          <ul aria-label="Tags" className="flex gap-2">
            {event.tags.map((tag) => (
              <li key={tag} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">#{tag}</li>
            ))}
          </ul>
        )}
      </header>

      {event.status === 'published' ? (
        <section aria-label="Register" className="max-w-md">
          <p className="mb-2 text-sm font-medium text-slate-700">
            {remaining === 0 ? 'This event is sold out.' : `${remaining} of ${event.capacity} seats left`}
          </p>
          <RegistrationForm eventId={event.id} seatsLeft={remaining} />
        </section>
      ) : (
        <p className="rounded-xl border bg-white p-4 text-slate-600">This event is {event.status} — registration is closed.</p>
      )}

      <section aria-labelledby="similar" className="space-y-3">
        <h2 id="similar" className="text-lg font-bold">Similar events</h2>
        <Suspense fallback={<SimilarEventsSkeleton />}>
          <SimilarEvents event={event} />
        </Suspense>
      </section>
    </article>
  );
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <div className="h-5 w-64 animate-pulse rounded bg-slate-200" />
      <div className="h-10 w-2/3 animate-pulse rounded bg-slate-200" />
      <div className="h-24 max-w-3xl animate-pulse rounded bg-slate-200" />
      <div className="h-56 w-full max-w-md animate-pulse rounded-xl bg-slate-200" />
    </div>
  );
}
