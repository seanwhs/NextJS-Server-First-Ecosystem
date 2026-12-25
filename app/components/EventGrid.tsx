import { EventCard } from './EventCard';
import type { Event } from '@/lib/events/schemas';

export function EventGrid({ events }: { events: Event[] }) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center text-slate-600">
        No events match these filters — try clearing the search or picking another category.
      </div>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => <EventCard key={event.id} event={event} />)}
    </div>
  );
}
