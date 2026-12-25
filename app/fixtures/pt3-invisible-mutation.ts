// PT-3 — The Invisible Mutation (defective on purpose).
// The write commits, the user is redirected — and every cached view of 'events'
// still shows the old data, because nothing invalidated the tagged entries.
// FIX: call updateTag('events') inside the action (read-your-writes), exactly as
// app/actions.ts does. See Lab 6 / capstone D3.

import { redirect } from 'next/navigation';
import { getRepo } from '@/lib/events/repo';

export async function registerWithoutSurgery(_prev: unknown, formData: FormData) {
  const eventId = String(formData.get('eventId'));
  await getRepo().register({
    eventId,
    attendeeName: String(formData.get('attendeeName')),
    email: String(formData.get('email')),
    role: 'engineer',
  });
  // ← the missing step: updateTag('events');
  redirect(`/events?stale=1`);
}
