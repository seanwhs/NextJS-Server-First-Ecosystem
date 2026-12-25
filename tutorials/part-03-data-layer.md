> **Status:** Completed: part-02-routing | **Active:** part-03-data-layer | **Next:** part-04-streaming

# Part 3 — The Data Layer: Schemas, Repository, and Direct Reads

> **Prerequisites:** part-02 · **Build time:** ~60 minutes

**The Target.** A framework-free domain layer — `lib/events/` — with Zod schemas, an `EventsRepo` interface, a seeded `MemoryRepo`, a `PostgresRepo`, and the catalog/detail pages reading through it directly. No self-API calls, no waterfalls.

**The Concept.** The repository pattern gives you three properties the old client-fetch model never had: testability without a browser, one place for authorization and cache tags, and engine portability. Zod gives you one validation authority whose types are *derived*, not declared twice.

**The Implementation.**

1. Schemas — the single authority:

```ts
// lib/events/schemas.ts
import { z } from 'zod';

export const EventCategory = z.enum(['workshop', 'meetup', 'conference', 'hackathon']);

export const EventSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(3).max(120),
  description: z.string().max(4000),
  category: EventCategory,
  city: z.string().default('Singapore'),
  venue: z.string().min(2),
  startsAt: z.coerce.date(),
  durationMinutes: z.number().int().positive().max(24 * 60),
  capacity: z.number().int().positive(),
  seatsTaken: z.number().int().nonnegative(),
  priceSgd: z.number().nonnegative(),
  tags: z.array(z.string()).max(8),
  organizer: z.string().min(2),
  status: z.enum(['draft', 'published', 'cancelled']),
});
export type Event = z.infer<typeof EventSchema>;

export const RegistrationSchema = z.object({
  eventId: z.string().uuid(),
  attendeeName: z.string().min(2).max(80),
  email: z.string().email(),
  role: z.enum(['engineer', 'student', 'manager', 'other']),
});
export type Registration = z.infer<typeof RegistrationSchema>;
```

2. Interface and errors:

```ts
// lib/events/repo/types.ts
import type { Event, Registration } from '../schemas';
import type { EventCategory } from '../schemas';

export type Filters = { category?: EventCategory | 'all'; city?: string; q?: string };

export interface EventsRepo {
  listPublished(filters: Filters): Promise<Event[]>;
  getById(id: string): Promise<Event | null>;
  getBySlug(slug: string): Promise<Event | null>;
  createEvent(input: Omit<Event, 'id' | 'seatsTaken' | 'status'>): Promise<Event>;
  cancel(id: string): Promise<void>;
  register(input: Registration): Promise<Registration>;
  listRegistrations(eventId: string): Promise<Registration[]>;
}
```

```ts
// lib/events/errors.ts
export class CapacityExceededError extends Error { constructor() { super('Event is at capacity.'); } }
export class DuplicateRegistrationError extends Error { constructor() { super('Already registered.'); } }
```

3. `MemoryRepo` — seeded, guarded, idempotent. Key methods:

```ts
// lib/events/repo/memory.ts (core excerpt)
import { seed } from './seed';
import { CapacityExceededError, DuplicateRegistrationError } from '../errors';
import type { EventsRepo, Filters } from './types';
import type { Event, Registration } from '../schemas';

export class MemoryRepo implements EventsRepo {
  #events: Event[]; #registrations: Registration[] = [];
  constructor(seedData?: Event[]) { this.#events = structuredClone(seedData ?? seed()); }

  async listPublished(f: Filters = {}) {
    const q = f.q?.toLowerCase();
    return this.#events.filter(e =>
      e.status === 'published'
      && (!f.category || f.category === 'all' || e.category === f.category)
      && (!f.city || e.city === f.city)
      && (!q || e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q))
    ).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }

  async register(input: Registration) {
    const event = this.#events.find(e => e.id === input.eventId);
    if (!event) throw new Error('Unknown event.');
    const dupe = this.#registrations.find(r => r.eventId === input.eventId && r.email === input.email);
    if (dupe) throw new DuplicateRegistrationError();
    if (event.seatsTaken >= event.capacity) throw new CapacityExceededError();
    const reg: Registration = { ...input, id: crypto.randomUUID(), createdAt: new Date() };
    this.#registrations.push(reg); event.seatsTaken += 1;
    return reg;
  }
  // getById / getBySlug / createEvent / cancel / listRegistrations follow the same pattern
}
```

4. `PostgresRepo` — the identical interface over parameterized SQL (engine file in `repo/postgres.ts`, selected only when `DATABASE_URL` exists). Engine selection is environment data:

```ts
// lib/events/repo/index.ts
import { MemoryRepo } from './memory';
import { PostgresRepo } from './postgres';
import type { EventsRepo } from './types';

export function getRepo(): EventsRepo {
  return process.env.DATABASE_URL ? new PostgresRepo(process.env.DATABASE_URL) : new MemoryRepo();
}
```

5. Query functions — the future caching units (uncached for now; Part 6 tags them):

```ts
// lib/events/queries.ts
import { getRepo } from './repo';
import type { Filters } from './repo/types';

export async function listPublishedEvents(filters: Filters) { return getRepo().listPublished(filters); }
export async function getEventBySlug(slug: string) { return getRepo().getBySlug(slug); }
```

6. Wire the pages — the catalog reads `searchParams` (async!) and the detail page replaces its stub:

```tsx
// app/events/page.tsx (excerpt)
const { category, city, q } = await searchParams;
const events = await listPublishedEvents({ category: category as never, city, q });
// render <EventGrid events={events} />
```

Commit: `part-03: zod schemas, repo interface, memory+postgres engines, direct reads`.

**The Verification.**

1. `npm run typecheck` green; temporarily remove `'hackathon'` from `EventCategory` and watch the seed fixture fail to compile — types are real. Restore.
2. `/events` lists the twelve seeded Singapore events; `/events/<seeded-slug>` renders; `/events/react-meetup-june` (not seeded) shows the not-found page.
3. `curl -s http://localhost:3000/api/events | head -c 200` returns JSON from the read-only route handler — integrations exist; the web UI does not depend on it (`grep -rn "fetch('/api" app/` proves it).
4. `npm test` runs the repo contract suite green against `MemoryRepo` (Part 9 expands it; the seed suite runs now).
5. **Waterfall drill (PT-1):** add three independent queries awaited in sequence to a scratch page with 50 ms artificial delays each — `console.time` prints ~150 ms. Refactor to `Promise.all` — ~50 ms. Delete the scratch page; you have felt the waterfall.
