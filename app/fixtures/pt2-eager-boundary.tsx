// PT-2 — The Eager Boundary (defective on purpose).
// One filter needs state, so the WHOLE catalog page became a client tree:
// the grid, the cards and the footer now ship as JavaScript and hydrate.
// FIX: extract the URL-driven island (app/events/CatalogFilters.tsx) and keep the
// page server-rendered. See Lab 8 / capstone D2.

'use client';

import { useState } from 'react';
import type { Event } from '@/lib/events/schemas';

export function EagerCatalog({ events }: { events: Event[] }) {
  // ← the tell: server data copied into client state so the page can be a client component
  const [category, setCategory] = useState<string>('all');
  const filtered = events.filter((e) => category === 'all' || e.category === category);

  return (
    <div>
      <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
        <option value="all">All</option>
        <option value="workshop">Workshops</option>
      </select>
      <ul>
        {filtered.map((e) => <li key={e.id}>{e.title}</li>)}
      </ul>
    </div>
  );
}
