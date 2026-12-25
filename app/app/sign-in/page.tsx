import { redirect } from 'next/navigation';
import { setSessionCookie, type Session } from '@/lib/auth/session';

export const metadata = { title: 'Sign in — DevFlow Events' };

// Demo credentials for the cohort environment (documented in the student guide):
// organizer@devflow.sg / attendee@devflow.sg — password "devflow-demo".
const DEMO_ACCOUNTS: Record<string, Session> = {
  'organizer@devflow.sg': { userId: 'org-df-academy', role: 'organizer', name: 'DevFlow Academy' },
  'attendee@devflow.sg': { userId: 'user-attendee-demo', role: 'attendee', name: 'Demo Attendee' },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  async function signIn(formData: FormData) {
    'use server';
    const email = String(formData.get('email') ?? '').toLowerCase().trim();
    const session = DEMO_ACCOUNTS[email];
    if (!session) throw new Error('Unknown demo account — use organizer@devflow.sg or attendee@devflow.sg.');
    await setSessionCookie(session);
    const { next } = await searchParams;
    redirect(next && next.startsWith('/') ? next : '/organizer');
  }

  return (
    <div className="mx-auto max-w-md space-y-4 py-8">
      <h1 className="text-2xl font-bold">Sign in</h1>
      <p className="text-sm text-slate-600">
        Demo sign-in for the cohort environment. The session is a signed, HttpOnly cookie verified
        server-side; authorization still runs inside every action (never here, never in hidden UI).
      </p>
      <form action={signIn} className="space-y-3 rounded-xl border bg-white p-4">
        <label className="block text-sm font-medium text-slate-700">
          Email
          <input name="email" type="email" required className="mt-1 w-full rounded-lg border border-slate-300 p-2" placeholder="organizer@devflow.sg" />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Password
          <input name="password" type="password" required className="mt-1 w-full rounded-lg border border-slate-300 p-2" placeholder="devflow-demo" />
        </label>
        <button type="submit" className="w-full rounded-lg bg-slate-900 px-4 py-2.5 font-semibold text-white hover:bg-slate-800">
          Sign in
        </button>
      </form>
      <p className="text-xs text-slate-500">
        Demo accounts: <code>organizer@devflow.sg</code> and <code>attendee@devflow.sg</code>, password <code>devflow-demo</code>.
      </p>
    </div>
  );
}
