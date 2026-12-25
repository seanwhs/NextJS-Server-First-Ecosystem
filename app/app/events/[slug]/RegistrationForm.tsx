'use client';

// Island justification: pending state + inline field errors via useActionState.
// The event data it renders beside was fetched by a Server Component; this island
// receives only ids and counts — never credentials, never queries.
import { useActionState } from 'react';
import { registerForEvent, type RegisterState } from '@/app/actions';

const initial: RegisterState = { ok: false };

export function RegistrationForm({ eventId, seatsLeft }: { eventId: string; seatsLeft: number }) {
  const [state, formAction, pending] = useActionState(registerForEvent, initial);

  return (
    <form action={formAction} aria-busy={pending} className="space-y-3 rounded-xl border bg-white p-4">
      <input type="hidden" name="eventId" value={eventId} />
      <label className="block text-sm font-medium text-slate-700">
        Name
        <input name="attendeeName" required className="mt-1 w-full rounded-lg border border-slate-300 p-2" autoComplete="name" />
      </label>
      {state.fieldErrors?.attendeeName && <p role="alert" className="text-sm text-rose-600">{state.fieldErrors.attendeeName}</p>}
      <label className="block text-sm font-medium text-slate-700">
        Email
        <input name="email" type="email" required className="mt-1 w-full rounded-lg border border-slate-300 p-2" autoComplete="email" />
      </label>
      {state.fieldErrors?.email && <p role="alert" className="text-sm text-rose-600">{state.fieldErrors.email}</p>}
      <label className="block text-sm font-medium text-slate-700">
        Role
        <select name="role" defaultValue="engineer" className="mt-1 w-full rounded-lg border border-slate-300 p-2">
          <option value="engineer">Engineer</option>
          <option value="student">Student</option>
          <option value="manager">Manager</option>
          <option value="other">Other</option>
        </select>
      </label>
      <button
        type="submit"
        disabled={pending || seatsLeft === 0}
        className="w-full rounded-lg bg-slate-900 px-4 py-2.5 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {seatsLeft === 0 ? 'Sold out' : pending ? 'Registering…' : 'Register'}
      </button>
      {state.message && <p aria-live="polite" className="text-sm font-medium text-emerald-700">{state.message}</p>}
    </form>
  );
}
