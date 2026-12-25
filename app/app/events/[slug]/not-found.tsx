import Link from 'next/link';

export default function EventNotFound() {
  return (
    <div className="rounded-xl border bg-white p-8">
      <h2 className="text-xl font-semibold">We could not find that event.</h2>
      <p className="mt-1 text-slate-600">It may have been renamed, unpublished, or cancelled by its organizer.</p>
      <Link href="/events" className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800">
        Browse all events
      </Link>
    </div>
  );
}
