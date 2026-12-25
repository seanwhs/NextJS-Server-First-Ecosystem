// PT-5 — Hidden UI is not authorization (vulnerable on purpose).
// The organizer UI hides the Cancel button for attendees, but the action trusts
// its caller. An attacker who replays the POST with ANY valid session succeeds.
// FIX: inside the action — session → role → ownership → repo.cancel, exactly as
// app/actions.ts implements. See Lab 9 / capstone D5.

import 'server-only';
import { getRepo } from '@/lib/events/repo';

export async function cancelEventVulnerable(eventId: string): Promise<void> {
  // ← the missing checks: await getSession(); role; ownership.
  await getRepo().cancel(eventId);
}
