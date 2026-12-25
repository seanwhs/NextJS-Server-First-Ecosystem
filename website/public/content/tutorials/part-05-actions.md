> **Status:** Completed: part-04-streaming | **Active:** part-05-actions | **Next:** part-06-caching

# Part 5 — Mutations: Server Actions, Forms, and Validation

> **Prerequisites:** part-03 · **Build time:** ~60 minutes

**The Target.** The registration flow end to end: a form that works without JavaScript, validated once at the schema, authorized server-side, idempotent at the repository, with inline field errors via `useActionState`.

**The Concept.** A Server Action is a server function annotated `'use server'` exposed over a POST-based RPC. It is *not* a security boundary — assume anyone can call it — so validation and authorization happen inside it, every call. The form-first wiring gives you progressive enhancement for free: plain HTML before hydration, upgraded UX after.

**The Implementation.**

1. The action — three reviewed steps: validate, authorize/business-check, write:

```ts
// app/actions.ts
'use server';

import { redirect } from 'next/navigation';
import { RegistrationSchema } from '@/lib/events/schemas';
import { getRepo } from '@/lib/events/repo';
import { CapacityExceededError, DuplicateRegistrationError } from '@/lib/events/errors';

export type RegisterState = { ok: boolean; message?: string; fieldErrors?: Record<string, string> };

export async function registerForEvent(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const parsed = RegistrationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join('.')] = issue.message;
    return { ok: false, fieldErrors };
  }
  try {
    await getRepo().register(parsed.data);
  } catch (e) {
    if (e instanceof CapacityExceededError) return { ok: false, message: 'This event just sold out.' };
    if (e instanceof DuplicateRegistrationError) return { ok: true, message: 'You are already registered — see you there!' };
    return { ok: false, message: 'Registration failed. Please try again.' };
  }
  redirect(`/events/${slugFor(parsed.data.eventId)}?registered=1`);
}

function slugFor(eventId: string) {
  // part-06 replaces this with a tagged cached read; a direct repo read is correct today
  return eventIdToSlug(getRepo(), eventId);
}
```

*(In the reference implementation `slugFor` is a small helper in `lib/events/queries.ts`; keep the read off the client path either way.)*

2. The island — the smallest component that needs the browser:

```tsx
// app/events/[slug]/RegistrationForm.tsx
'use client';

import { useActionState } from 'react';
import { registerForEvent, type RegisterState } from '@/app/actions';

const initial: RegisterState = { ok: false };

export function RegistrationForm({ eventId, seatsLeft }: { eventId: string; seatsLeft: number }) {
  const [state, formAction, pending] = useActionState(registerForEvent, initial);

  return (
    <form action={formAction} aria-busy={pending} className="space-y-3 rounded border bg-white p-4">
      <input type="hidden" name="eventId" value={eventId} />
      <label className="block text-sm font-medium">Name
        <input name="attendeeName" required className="mt-1 w-full rounded border p-2" />
      </label>
      {state.fieldErrors?.attendeeName && <p role="alert" className="text-sm text-rose-600">{state.fieldErrors.attendeeName}</p>}
      <label className="block text-sm font-medium">Email
        <input name="email" type="email" required className="mt-1 w-full rounded border p-2" />
      </label>
      <label className="block text-sm font-medium">Role
        <select name="role" defaultValue="engineer" className="mt-1 w-full rounded border p-2">
          <option value="engineer">Engineer</option><option value="student">Student</option>
          <option value="manager">Manager</option><option value="other">Other</option>
        </select>
      </label>
      <button disabled={pending || seatsLeft === 0}
        className="w-full rounded bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-50">
        {seatsLeft === 0 ? 'Sold out' : pending ? 'Registering…' : 'Register'}
      </button>
      {state.message && <p aria-live="polite" className="text-sm text-emerald-700">{state.message}</p>}
    </form>
  );
}
```

3. Mount it from the server-rendered detail shell: `<RegistrationForm eventId={event.id} seatsLeft={event.capacity - event.seatsTaken} />` — props cross the boundary; credentials and queries do not.

4. Commit: `part-05: registration server action with progressive-enhancement form`.

**The Verification.**

1. **Happy path** — register; the redirect lands with `?registered=1` and the seats-left badge has decreased.
2. **Validation path** — submit empty: inline field errors render from `state.fieldErrors`; the network tab shows exactly one POST.
3. **Server enforcement** — fill a seeded event to capacity (repo console or a loop); the button shows "Sold out"; then replay the action's POST with `curl` and receive the sold-out message *from the server* — the disabled button was never the guard.
4. **Idempotency** — register the same email twice: one row, friendly duplicate message.
5. **No-JS path** — disable JavaScript and register: plain POST, redirect, success banner. Progressive enhancement, proven.

> **Author in the action, not the UI:** hiding the Register button for a sold-out event is presentation; the capacity check at the repository is security. Both exist; neither substitutes for the other — a fact Part 8 turns into an attack drill.
