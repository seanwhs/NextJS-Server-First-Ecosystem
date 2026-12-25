// PT-1 — The Data Waterfall (defective on purpose).
// Three independent queries awaited in sequence. The dashboard needs all three,
// but none uses the result of the one before it: the dependencies are imaginary.
// FIX: fetch independent reads in parallel with Promise.all (or a single joined query).
// See Lab 4 / capstone D1.

import { getRepo } from '@/lib/events/repo';

export async function WaterfallDashboard() {
  const featured = await getRepo().listPublished({ category: 'workshop' }); // 50 ms (artificial)
  const meetups = await getRepo().listPublished({ category: 'meetup' });   // 50 ms — independent!
  const conferences = await getRepo().listPublished({ category: 'conference' }); // 50 ms — independent!
  return { featured, meetups, conferences }; // sequential cost: 150 ms; parallel cost: ~50 ms
}
