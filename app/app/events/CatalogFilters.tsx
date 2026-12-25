'use client';

// Island justification: needs click handlers + URL writes. Everything else on the
// catalog page stays server-rendered (see Part 7 of the tutorial series).
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { categories } from '@/lib/events/categories';

export function CatalogFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${pathname}?${next}`, { scroll: false });
  }

  return (
    <div role="group" aria-label="Filter events" className="flex flex-wrap gap-2">
      {categories.map((category) => (
        <button
          key={category}
          type="button"
          aria-pressed={params.get('category') === category}
          onClick={() => setFilter('category', params.get('category') === category ? '' : category)}
          className="rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium capitalize text-slate-700 aria-pressed:border-slate-900 aria-pressed:bg-slate-900 aria-pressed:text-white"
        >
          {category}
        </button>
      ))}
    </div>
  );
}
