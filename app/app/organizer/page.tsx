import { cancelEvent, createEvent } from '@/app/actions';
import { organizerStats } from '@/lib/events/queries';
import { getRepo } from '@/lib/events/repo';
import { getSession } from '@/lib/auth/session';

export const metadata = { title: 'Organizer console — DevFlow Events' };

// Private, per-request console: reads cookies() (runtime data) at the top, and a
// session-dependent view has no meaningful static shell. Declaring `instant = false`
// makes this a deliberate blocking route under Cache Components — the official
// opt-out for pages that should never prerender.
export const instant = false;

export default async function OrganizerPage() {
  const [session, stats, events] = await Promise.all([
    getSession(),
    organizerStats(),
    getRepo().listAll(),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Overview</h1>
        <p className="text-sm text-slate-600">
          Signed in as {session?.name ?? 'unknown'} ({session?.role ?? 'no role'}).
        </p>
      </header>

      <section aria-label="Aggregate stats" className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Total events', value: stats.total },
          { label: 'Published', value: stats.published },
          { label: 'Avg seats filled', value: `${stats.seatsFilled}%` },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border bg-white p-4">
            <p className="text-xs uppercase tracking-wide text-slate-400">{card.label}</p>
            <p className="mt-1 text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="create-event" className="rounded-xl border bg-white p-4">
        <h2 id="create-event" className="font-semibold">Create event</h2>
        <form action={createEvent} className="mt-3 grid gap-3 sm:grid-cols-2">
          <input name="title" placeholder="Title" required aria-label="Title" className="rounded-lg border border-slate-300 p-2" />
          <select name="category" aria-label="Category" defaultValue="meetup" className="rounded-lg border border-slate-300 p-2">
            <option value="meetup">Meetup</option>
            <option value="workshop">Workshop</option>
            <option value="conference">Conference</option>
            <option value="hackathon">Hackathon</option>
          </select>
          <input name="venue" placeholder="Venue" required aria-label="Venue" className="rounded-lg border border-slate-300 p-2" />
          <input name="startsAt" type="datetime-local" required aria-label="Starts at" className="rounded-lg border border-slate-300 p-2" />
          <input name="capacity" type="number" min={1} placeholder="Capacity" required aria-label="Capacity" className="rounded-lg border border-slate-300 p-2" />
          <input name="priceSgd" type="number" min={0} step="0.5" placeholder="Price SGD (0 = free)" aria-label="Price SGD" className="rounded-lg border border-slate-300 p-2" />
          <textarea name="description" placeholder="Description" aria-label="Description" className="sm:col-span-2 rounded-lg border border-slate-300 p-2" />
          <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 sm:col-span-2">
            Create event
          </button>
        </form>
      </section>

      <section aria-labelledby="all-events" className="rounded-xl border bg-white p-4">
        <h2 id="all-events" className="font-semibold">All events</h2>
        <ul className="mt-3 divide-y">
          {events.map((event) => (
            <li key={event.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{event.title}</p>
                <p className="text-xs text-slate-500">
                  {event.startsAt.toISOString().slice(0, 10)} · {event.seatsTaken}/{event.capacity} seats · {event.status}
                </p>
              </div>
              {event.status === 'published' && (
                <form action={cancelEvent.bind(null, event.id)}>
                  <button type="submit" className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50">
                    Cancel event
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
