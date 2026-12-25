// PT-6 — The Unvalidated Action (vulnerable on purpose).
// formData fields are trusted as types: a hostile POST can pass a 10 MB "name",
// a negative price, or an unknown eventId straight through to the repository.
// FIX: RegistrationSchema.safeParse(Object.fromEntries(formData)) at the top,
// with typed field errors returned via useActionState. See Lab 5 / capstone D6.

import 'server-only';
import { getRepo } from '@/lib/events/repo';

export async function registerTrusting(_prev: unknown, formData: FormData) {
  return getRepo().register({
    eventId: String(formData.get('eventId')),
    attendeeName: String(formData.get('attendeeName')),     // unvalidated — may be empty or megabytes
    email: String(formData.get('email')),                    // unvalidated — may be any string
    role: String(formData.get('role')) as 'engineer',        // cast, not validation — the classic tell
  });
}
