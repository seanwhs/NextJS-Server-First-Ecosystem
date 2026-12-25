import Link from 'next/link';
import type { Event } from '@/lib/events/schemas';

const priceLabel = (priceSgd: number) => (priceSgd === 0 ? 'Free' : `S$${priceSgd.toFixed(0)}`);

export function EventCard({ event }: { event: Event }) {
  const soldOut = event.seatsTaken >= event.capacity;
  return (
    <Link
      href={`/events/${event.slug}`}
      className="block rounded-xl border bg-white p-4 transition hover:shadow-md"
      aria-label={`${event.title}, ${event.category}, ${priceLabel(event.priceSgd)}`}
    >
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium capitalize">{event.category}</span>
        <span>{event.startsAt.toISOString().slice(0, 10)}</span>
      </div>
      <h3 className="mt-2 font-semibold text-slate-900">{event.title}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{event.description}</p>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className={soldOut ? 'font-medium text-rose-600' : 'text-slate-600'}>
          {soldOut ? 'Sold out' : `${event.capacity - event.seatsTaken} seats left`}
        </span>
        <span className="font-semibold text-slate-900">{priceLabel(event.priceSgd)}</span>
      </div>
    </Link>
  );
}
