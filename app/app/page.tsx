import Link from 'next/link';
import { listPublishedEvents } from '@/lib/events/queries';
import { EventCard } from '@/components/EventCard';

export default async function Home() {
  const events = await listPublishedEvents({});
  const featured = events.slice(0, 3);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-slate-900 p-8 text-white">
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">Singapore · developer community</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Build with the community, not against the clock.</h1>
        <p className="mt-3 max-w-2xl text-slate-300">
          DevFlow Events aggregates hands-on workshops, meetups and hackathons across the island.
          Registration takes one form — powered by a Server Action, rendered server-first.
        </p>
        <Link href="/events" className="mt-5 inline-block rounded-lg bg-cyan-400 px-5 py-2.5 font-semibold text-slate-900 hover:bg-cyan-300">
          Browse events
        </Link>
      </section>

      <section aria-labelledby="featured" className="space-y-4">
        <h2 id="featured" className="text-xl font-bold">Featured this month</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {featured.map((event) => <EventCard key={event.id} event={event} />)}
        </div>
      </section>
    </div>
  );
}
