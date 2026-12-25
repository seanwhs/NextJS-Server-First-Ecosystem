# DevFlow Events — the Next.js 16 server-first reference application

The running case study for *Next.js 16 Server-First Architecture*. A developer-events
platform for Singapore's tech community: public catalog, event detail pages with
streamed slots, registration via Server Actions, and an organizer console behind a
`proxy.ts` network boundary.

## Stack

Next.js 16 (Turbopack, Cache Components) · React 19.2 · TypeScript 5 · Tailwind CSS v4 · Zod 4 · Vitest 3. Node.js ≥ 20.9 (22 LTS recommended). FOSS only — see the repository's `THIRD_PARTY_NOTICES.md`.

## Quick start

```bash
npm ci
cp .env.example .env.local    # empty DATABASE_URL → MemoryRepo (no database needed)
npm run dev                   # ▲ Next.js 16 (Turbopack)
```

Demo sign-in (cohort environment): `organizer@devflow.sg` or `attendee@devflow.sg`, password `devflow-demo`. The session is a signed HttpOnly cookie; authorization still runs inside every Server Action.

## Architecture map

```
app/
├── proxy.ts                  network boundary — Node.js runtime, one file
├── actions.ts                Server Actions — validate → authorize → write → cache surgery
├── layout.tsx  page.tsx      root shell + home
├── events/                   catalog (+ URL-driven filter island), [slug] detail
│   └── [slug]/               page · loading · error · not-found · RegistrationForm · SimilarEvents
├── organizer/                console (layout preserves state; actions do the writes)
├── sign-in/                  demo session issuing
└── api/events/               read-only JSON publication for integrations
lib/
├── events/                   Zod schemas · repository interface · Memory/Postgres engines · queries (the caching units)
├── auth/session.ts           signed-cookie sessions (server-only)
fixtures/                    deliberately defective code for the workbook's pitfall traps — never import into routes
```

## The write path (memorize this shape)

1. **Validate** — `RegistrationSchema.safeParse` (one authority, typed field errors).
2. **Authorize + business rules** — server-side, every call; the repository guards capacity and duplication transactionally.
3. **Write** — through the `EventsRepo` interface.
4. **Cache surgery** — `updateTag('events')` for read-your-writes; the mutation owns its invalidation.

## Tests

```bash
npm test        # contract suite: filters, capacity, idempotency, cancellation, schema authority
npm run typecheck
```

The same contract suite runs against `PostgresRepo` in CI (service container); locally it exercises `MemoryRepo` in milliseconds — that is why the domain layer sits behind an interface.

## Production notes

- Set `DATABASE_URL` (Postgres) and a real `SESSION_SECRET` (`openssl rand -base64 32`).
- Schema bootstrap SQL lives in `lib/events/repo/postgres.ts` assumptions: tables `events`, `registrations` with the columns used by `PostgresRepo`.
- Deploy anywhere Node runs: `npm run build && npm start`. `proxy.ts` ships with the app.

## License

MIT (code). Docs and course materials in the parent repository are CC BY-SA 4.0. Sample data is synthetic and illustrative.
