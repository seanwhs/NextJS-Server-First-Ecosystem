import Link from 'next/link';

export default function OrganizerLayout({ children }: { children: React.ReactNode }) {
  // Console chrome lives in the layout so its state survives navigation between pages.
  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      <aside aria-label="Organizer navigation" className="rounded-xl border bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Organizer console</p>
        <nav className="mt-3 flex flex-col gap-2 text-sm">
          <Link href="/organizer" className="rounded px-2 py-1.5 hover:bg-slate-100">Overview</Link>
          <Link href="/events" className="rounded px-2 py-1.5 hover:bg-slate-100">Public catalog</Link>
        </nav>
        <p className="mt-6 text-xs text-slate-400">Live registration counts on this sidebar are rendered by a Server Component — they survive page navigation.</p>
      </aside>
      <section>{children}</section>
    </div>
  );
}
