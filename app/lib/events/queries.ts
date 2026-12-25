import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { getRepo } from './repo';
import type { Filters } from './repo/types';

/*
 * DevFlow Events caching policy (Cache Components, next.config: cacheComponents: true)
 * - Catalog list / event detail: 'use cache', cacheLife('minutes'), tag 'events'.
 * - "My registrations": NEVER cached (reads cookies per request).
 * - "Seats left": uncached read on the detail shell; refresh() after mutations keeps it honest.
 * - Organizer aggregates: 'use cache', cacheLife('minutes'), tag 'organizer-stats'.
 * Rule: cache what is shared and stable; never cache what is personal;
 *       let tags make invalidation surgical; let the mutation lead.
 */

export async function listPublishedEvents(filters: Filters) {
  'use cache';
  cacheLife('minutes');
  cacheTag('events', `events:${filters.city ?? 'all'}`);
  return getRepo().listPublished(filters);
}

export async function getEventBySlug(slug: string) {
  'use cache';
  cacheLife('minutes');
  cacheTag('events');
  return getRepo().getBySlug(slug);
}

export async function getVenues() {
  'use cache';
  cacheLife('days');
  cacheTag('venues');
  const events = await getRepo().listAll();
  return [...new Set(events.map((e) => e.venue))].sort();
}

export async function organizerStats() {
  'use cache';
  cacheLife('minutes');
  cacheTag('organizer-stats');
  const events = await getRepo().listAll();
  const published = events.filter((e) => e.status === 'published');
  return {
    total: events.length,
    published: published.length,
    seatsFilled: Math.round((published.reduce((sum, e) => sum + e.seatsTaken / e.capacity, 0) / (published.length || 1)) * 100),
  };
}
