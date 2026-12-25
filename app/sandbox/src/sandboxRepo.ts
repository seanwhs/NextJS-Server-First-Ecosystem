// Client-side sandbox repository — mirrors the MemoryRepo contract of the reference
// application, persisted in localStorage. This is the "sandbox adapter" that makes
// the embedded /app view 100% interactive on static GitHub Pages hosting.
import type { Event, Registration } from '../../lib/events/schemas';
import { seed } from '../../lib/events/repo/seed';

const KEY = 'dfx-sandbox.v1';

// The persisted (JSON) shape: dates are ISO strings, not Date objects.
export type StoredEvent = Omit<Event, 'startsAt'> & { startsAt: string };
type StoredRegistration = Registration & { id: string; createdAt: string };

type Snapshot = { events: StoredEvent[]; registrations: StoredRegistration[] };

function freshSnapshot(): Snapshot {
  // Serialize the seed so the in-memory shape matches the persisted (JSON) shape —
  // dates become ISO strings exactly like a loaded snapshot.
  return JSON.parse(JSON.stringify({ events: seed(), registrations: [] })) as Snapshot;
}

// Pure read — never writes storage (renders must not mutate external stores).
function readSnapshot(): Snapshot {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Snapshot;
  } catch {
    // corrupted storage → fall through to the seeded snapshot
  }
  return freshSnapshot();
}

function load(): Snapshot {
  const snapshot = readSnapshot();
  save(snapshot);
  return snapshot;
}

function save(snapshot: Snapshot) {
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot));
  } catch {
    // storage full or blocked — sandbox stays in-memory for this session
  }
}

export type SandboxResult = { ok: boolean; message: string };

export const sandboxRepo = {
  listPublished(): StoredEvent[] {
    return readSnapshot().events
      .filter((e) => e.status === 'published')
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  },
  getBySlug(slug: string): StoredEvent | null {
    return readSnapshot().events.find((e) => e.slug === slug) ?? null;
  },
  register(eventId: string, attendeeName: string, email: string, role: Registration['role']): SandboxResult {
    const snapshot = load();
    const event = snapshot.events.find((e) => e.id === eventId);
    if (!event) return { ok: false, message: 'Unknown event.' };
    if (event.status !== 'published') return { ok: false, message: 'Event is not open for registration.' };
    if (snapshot.registrations.some((r) => r.eventId === eventId && r.email === email)) {
      return { ok: true, message: 'You are already registered — see you there! (sandbox: idempotent)' };
    }
    if (event.seatsTaken >= event.capacity) return { ok: false, message: 'This event just sold out.' };
    snapshot.registrations.push({ eventId, attendeeName, email, role, id: crypto.randomUUID(), createdAt: new Date().toISOString() });
    event.seatsTaken += 1;
    save(snapshot);
    return { ok: true, message: `Registered! (sandbox mode — stored in this browser only)` };
  },
  cancel(eventId: string): SandboxResult {
    const snapshot = load();
    const event = snapshot.events.find((e) => e.id === eventId);
    if (!event) return { ok: false, message: 'Unknown event.' };
    event.status = 'cancelled';
    save(snapshot);
    return { ok: true, message: `${event.title} cancelled (sandbox).` };
  },
  createEvent(input: { title: string; category: Event['category']; venue: string; startsAt: string; capacity: number; priceSgd: number; description: string }): SandboxResult {
    const snapshot = load();
    const slugBase = input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'event';
    const slug = snapshot.events.some((e) => e.slug === slugBase) ? `${slugBase}-${Date.now().toString(36)}` : slugBase;
    const event: StoredEvent = {
      id: crypto.randomUUID(),
      slug,
      title: input.title,
      description: input.description,
      category: input.category,
      city: 'Singapore',
      venue: input.venue,
      startsAt: new Date(input.startsAt).toISOString(),
      durationMinutes: 120,
      capacity: input.capacity,
      seatsTaken: 0,
      priceSgd: input.priceSgd,
      tags: [],
      organizer: 'org-sandbox-you',
      status: 'published',
    };
    snapshot.events.push(event);
    save(snapshot);
    return { ok: true, message: `${event.title} created (sandbox).` };
  },
  registrationCount(eventId: string): number {
    return readSnapshot().registrations.filter((r) => r.eventId === eventId).length;
  },
  reset(): void {
    localStorage.removeItem(KEY);
  },
  exportState(): Snapshot {
    return readSnapshot();
  },
};

// Reset channel for the portal's "Reset / Sandbox State" control.
if (typeof window !== 'undefined') {
  window.addEventListener('message', (event) => {
    if (event.data?.type === 'dfx-sandbox-reset') {
      sandboxRepo.reset();
      window.location.hash = '#/';
      // Defer the reload so the current React render can settle (avoids a
      // mid-render teardown racing the message handler).
      setTimeout(() => window.location.reload(), 60);
    }
  });
  window.parent?.postMessage({ type: 'dfx-sandbox-ready', sandbox: true }, '*');
}
