> **Status:** Completed: part-01-scaffold | **Active:** part-02-routing | **Next:** part-03-data-layer

# Part 2 — Routing, Layouts, and Structural Resilience

> **Prerequisites:** part-01 · **Build time:** ~45 minutes

**The Target.** The full public route tree — home, catalog, event detail — plus the organizer console behind a `proxy.ts` gate, with `loading.tsx`, `error.tsx`, and `not-found.tsx` as first-class files.

**The Concept.** In the App Router, folders are routes and layouts are architectural boundaries whose state survives navigation. Resilience is structural: segment-level states live in the tree where reviewers can see them, and the network boundary is one file on the Node.js runtime. Two conventions from Next.js 16 shape every file you write today: `params` is a Promise (`await params`), and `proxy.ts` replaces `middleware.ts`.

**The Implementation.**

1. Build the tree (empty pages are fine; data arrives in Part 3):

```bash
mkdir -p app/events/\[slug\] app/organizer app/api/events
```

2. Root shell — `app/layout.tsx` carries chrome and fonts, and nothing per-URL:

```tsx
import './globals.css';

export const metadata = { title: 'DevFlow Events — Singapore developer events', description: 'Workshops, meetups, hackathons.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b bg-white">
          <nav className="mx-auto flex max-w-5xl items-center gap-6 p-4">
            <a href="/" className="font-bold">DevFlow Events</a>
            <a href="/events" className="text-slate-600">Events</a>
            <a href="/organizer" className="text-slate-600">Organizer</a>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl p-4">{children}</main>
        <footer className="border-t p-4 text-center text-sm text-slate-500">FOSS cohort reference app</footer>
      </body>
    </html>
  );
}
```

3. Detail page with the async-params contract and the not-found path:

```tsx
// app/events/[slug]/page.tsx
import { notFound } from 'next/navigation';

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventStub(slug);        // replaced by the repo in Part 3
  if (!event) notFound();
  return <h1 className="text-3xl font-bold">{event.title}</h1>;
}

async function getEventStub(slug: string) {
  return slug === 'react-meetup-june' ? { title: 'React Meetup — June' } : null;
}
```

4. Structural files for the detail segment — skeleton, recovery, and a *content* 404:

```tsx
// app/events/[slug]/loading.tsx — mirrors the future detail layout's shape
export default function Loading() {
  return (
    <div aria-busy="true" className="space-y-4">
      <div className="h-10 w-2/3 animate-pulse rounded bg-slate-200" />
      <div className="h-24 animate-pulse rounded bg-slate-200" />
      <div className="h-40 animate-pulse rounded bg-slate-200" />
    </div>
  );
}

// app/events/[slug]/error.tsx — client component: reset() lives in the browser
'use client';
export default function EventError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="rounded border border-rose-200 bg-rose-50 p-4">
      <h2 className="font-semibold">Something broke while loading this event.</h2>
      <p className="text-sm text-slate-600">Logged{error.digest ? ` as ${error.digest}` : ''}.</p>
      <button onClick={reset} className="mt-2 rounded bg-slate-900 px-3 py-1.5 text-white">Try again</button>
    </div>
  );
}

// app/events/[slug]/not-found.tsx — unknown slugs are normal user states
import Link from 'next/link';
export default function EventNotFound() {
  return (
    <div className="rounded border bg-white p-6">
      <h2 className="text-xl font-semibold">We could not find that event.</h2>
      <p className="mt-1 text-slate-600">It may have been renamed or unpublished.</p>
      <Link href="/events" className="mt-3 inline-block rounded bg-slate-900 px-3 py-1.5 text-white">Browse all events</Link>
    </div>
  );
}
```

5. The boundary — one `proxy.ts` at the project root (delete any `middleware.ts`):

```ts
// proxy.ts — DevFlow Events network boundary (Node.js runtime)
import { NextRequest, NextResponse } from 'next/server';

export default function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/organizer') && !request.cookies.get('dfx_session')) {
    const signIn = new URL('/sign-in', request.url);
    signIn.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(signIn);
  }
  const res = NextResponse.next();
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  return res;
}
```

6. Organizer shell — `app/organizer/layout.tsx` (sidebar placeholder) and `page.tsx`. Commit: `part-02: route tree, structural states, proxy boundary`.

**The Verification.**

1. `/events/react-meetup-june` renders the stub title; `/events/nope` renders the friendly not-found page (status 404).
2. Add `console.log('layout')` to `app/organizer/layout.tsx` and a log to its page: navigating between two console pages logs the layout **once** and the page every time — layout persistence, proven.
3. Add `await new Promise(r => setTimeout(r, 1500))` inside the detail data stub: the skeleton paints immediately, before the title — the structural wait works with zero loading flags.
4. `curl -sI http://localhost:3000/organizer` shows a redirect to `/sign-in?next=/organizer` and — on any response — `x-frame-options: DENY`. The boundary runs before routes; its headers are on every reply.
5. `ls proxy.ts middleware.ts` → exactly one file exists.

If all five pass, your tree has enforceable guarantees. Part 3 gives it a real data layer.
