> **Status:** Completed: part-07-client-discipline | **Active:** part-08-boundary | **Next:** part-09-tests-deploy

# Part 8 — The Boundary: proxy.ts, Sessions, Authorization, and Secrets

> **Prerequisites:** part-02, part-05 · **Build time:** ~55 minutes

**The Target.** The completed network boundary: session authentication for the organizer console, authorization inside every organizer action, the PT-5 Hidden-≠-Authorized attack demonstrated and closed, and a clean secrets audit.

**The Concept.** Authentication ("who is asking?") lives at the boundary — a signed session cookie verified server-side, coarse path gates in `proxy.ts`. Authorization ("may this identity do this thing?") lives in the action, where row-level context exists. Hidden UI is presentation, never security: an attacker who can see the button once can replay it forever.

**The Implementation.**

1. Sessions — one helper, server-only:

```ts
// lib/auth/session.ts
import { cookies } from 'next/headers';
import { createHmac, timingSafeEqual } from 'node:crypto';

const SECRET = process.env.SESSION_SECRET!;         // server-side only — see audit below
type Session = { userId: string; role: 'organizer' | 'attendee' };

export function sign(payload: string) {
  return createHmac('sha256', SECRET).update(payload).digest('base64url');
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const raw = jar.get('dfx_session')?.value;
  if (!raw) return null;
  const [payload, mac] = raw.split('.');
  if (!payload || !mac || !timingSafeEqual(Buffer.from(mac), Buffer.from(sign(payload)))) return null;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()) as Session; }
  catch { return null; }
}
```

*(Sign-in route omitted for brevity in the series — the reference implementation's `/sign-in` issues the signed cookie after a demo credential check, and sets `HttpOnly; SameSite=Lax`.)*

2. The proxy gate you built in Part 2 is the *navigation* half. The action is the *effect* half:

```ts
// app/actions.ts (organizer mutations)
'use server';
import { cookies } from 'next/headers';
import { updateTag } from 'next/cache';
import { getSession } from '@/lib/auth/session';
import { getRepo } from '@/lib/events/repo';
import { notFound } from 'next/navigation';

export async function cancelEvent(eventId: string) {
  const session = await getSession();
  if (!session) throw new Error('Sign in required.');
  const repo = getRepo();
  const event = await repo.getById(eventId);
  if (!event) notFound();
  if (session.role !== 'organizer' && event.organizer !== session.userId) {
    throw new Error('You may only cancel events you organize.');
  }
  await repo.cancel(eventId);
  updateTag('events');
}
```

3. **The PT-5 drill** — attack, then fix:

```bash
# as a signed-in attendee, replay the organizer's cancel action POST:
curl -X POST http://localhost:3000/ -H "Cookie: dfx_session=<attendee-cookie>" \
     -H "Next-Action: <action-id-from-network-tab>" --data "[]" -i
```

Against the vulnerable fixture (`app/fixtures/pt5-vulnerable/`), the cancel succeeds. Against your fixed action, the server rejects with the authorization error — *the boundary held*. The console button's conditional render stays; its job is honesty, not security.

4. Secrets audit — structural, not aspirational:

```bash
grep -rln "process.env" app/ lib/ --include='*.ts*' \
  | xargs grep -L "use server\|server-only"   # must print NOTHING
grep -rn "NEXT_PUBLIC_" app/ lib/            # each hit is a promise to every visitor
```

Add `import 'server-only'` to `lib/auth/session.ts` and `lib/events/repo/*` so a stray client import fails the build instead of leaking at runtime.

5. Commit: `part-08: session auth, action-level authorization, secrets audit`.

**The Verification.**

1. Signed-in attendee navigating to `/organizer` passes the proxy (cookie present); signed-out navigation redirects to `/sign-in?next=/organizer`.
2. The curl replay above: attendee session + organizer action → **rejected** by the action, with the PT-5 fixture (pre-fix) demonstrating the attack succeeding first.
3. The audit greps return clean; the build fails if `session.ts` is imported from a client component (try it — `server-only` earns its keep).
4. Security headers from Part 2 still present on every response; exactly one boundary file exists.

> **What held the line:** not the hidden button, not the disabled input — the three lines inside `cancelEvent` that asked *who are you, what is your role, do you own this row*. That is the entire security model of a server-first app, and it is testable (Part 9 wires the fixture into CI).
