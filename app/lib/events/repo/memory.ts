import { CapacityExceededError, DuplicateRegistrationError } from '../errors';
import type { EventsRepo, Filters, RegistrationRecord } from './types';
import type { Event, Registration } from '../schemas';
import { seed } from './seed';

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

// In-memory engine: default for tests, demos and the client-side sandbox.
// Implements the same contract as PostgresRepo, including its write guards.
export class MemoryRepo implements EventsRepo {
  #events: Event[];
  #registrations: RegistrationRecord[] = [];

  constructor(seedData?: Event[]) {
    this.#events = structuredClone(seedData ?? seed());
  }

  async listPublished(filters: Filters = {}): Promise<Event[]> {
    const q = filters.q?.toLowerCase();
    return this.#events
      .filter((e) =>
        e.status === 'published'
        && (!filters.category || filters.category === 'all' || e.category === filters.category)
        && (!filters.city || e.city === filters.city)
        && (!q || e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }

  async listAll(): Promise<Event[]> {
    return structuredClone(this.#events);
  }

  async getById(id: string): Promise<Event | null> {
    const found = this.#events.find((e) => e.id === id);
    return found ? structuredClone(found) : null;
  }

  async getBySlug(slug: string): Promise<Event | null> {
    const found = this.#events.find((e) => e.slug === slug);
    return found ? structuredClone(found) : null;
  }

  async createEvent(input: Omit<Event, 'id' | 'seatsTaken' | 'status'> & { status?: Event['status'] }): Promise<Event> {
    const event: Event = { ...input, id: makeId(), seatsTaken: 0, status: input.status ?? 'published' };
    this.#events.push(event);
    return structuredClone(event);
  }

  async cancel(id: string): Promise<void> {
    const event = this.#events.find((e) => e.id === id);
    if (!event) throw new Error(`Unknown event: ${id}`);
    if (event.status === 'cancelled') throw new Error('Event is already cancelled.');
    event.status = 'cancelled';
  }

  async register(input: Registration): Promise<RegistrationRecord> {
    const event = this.#events.find((e) => e.id === input.eventId);
    if (!event) throw new Error('Unknown event.');
    if (event.status !== 'published') throw new Error('Event is not open for registration.');
    const duplicate = this.#registrations.find((r) => r.eventId === input.eventId && r.email === input.email);
    if (duplicate) throw new DuplicateRegistrationError();
    if (event.seatsTaken >= event.capacity) throw new CapacityExceededError();
    const registration: RegistrationRecord = {
      eventId: input.eventId,
      attendeeName: input.attendeeName,
      email: input.email,
      role: input.role,
      id: makeId(),
      createdAt: new Date(),
    };
    this.#registrations.push(registration);
    event.seatsTaken += 1;
    return { ...registration };
  }

  async listRegistrations(eventId: string): Promise<RegistrationRecord[]> {
    return this.#registrations.filter((r) => r.eventId === eventId);
  }
}
