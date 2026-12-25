export default function Loading() {
  // Mirrors the detail layout's shape (PT-4 discipline): heading, meta, description, form card, three-card slot.
  return (
    <div aria-busy="true" className="space-y-5">
      <div className="h-5 w-64 animate-pulse rounded bg-slate-200" />
      <div className="h-10 w-2/3 animate-pulse rounded bg-slate-200" />
      <div className="h-24 max-w-3xl animate-pulse rounded bg-slate-200" />
      <div className="h-56 w-full max-w-md animate-pulse rounded-xl bg-slate-200" />
      <div className="h-6 w-40 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded border bg-slate-200" />)}
      </div>
    </div>
  );
}
