// Uncached Server Component: the similarity join runs per request (~600 ms in production).
// It streams into its Suspense slot while the cached shell paints immediately.
import Link from 'next/link';
import { getRepo } from '@/lib/events/repo';
import type { Event } from '@/lib/events/schemas';

export async function SimilarEvents({ event }: { event: Event }) {
  await new Promise((resolve) => setTimeout(resolve, 600)); // stand-in for the production similarity join
  const similar = await getRepo().listPublished({ category: event.category });
  const others = similar.filter((e) => e.id !== event.id).slice(0, 3);

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {others.map((e) => (
        <Link key={e.id} href={`/events/${e.slug}`} className="rounded border bg-white p-4 transition hover:shadow-sm">
          <h3 className="font-semibold">{e.title}</h3>
          <p className="mt-1 text-sm text-slate-600">
            {e.startsAt.toISOString().slice(0, 10)} · {e.venue}
          </p>
        </Link>
      ))}
    </div>
  );
}
