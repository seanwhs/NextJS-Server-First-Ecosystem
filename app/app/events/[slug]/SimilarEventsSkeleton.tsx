export function SimilarEventsSkeleton() {
  // Same box, same grid, same count as SimilarEvents — a layout commitment (PT-4).
  return (
    <section aria-busy="true" className="grid gap-3 sm:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-28 animate-pulse rounded border bg-slate-200" />
      ))}
    </section>
  );
}
