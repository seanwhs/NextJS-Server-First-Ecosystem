import type { Event, Registration, EventCategory } from '../schemas';

export type Filters = { category?: EventCategory | 'all'; city?: string; q?: string };

// A persisted registration: the domain fields of Registration plus server-generated identity.
export type RegistrationRecord = Registration & { id: string; createdAt: Date };

export interface EventsRepo {
  listPublished(filters?: Filters): Promise<Event[]>;
  listAll(): Promise<Event[]>;
  getById(id: string): Promise<Event | null>;
  getBySlug(slug: string): Promise<Event | null>;
  createEvent(input: Omit<Event, 'id' | 'seatsTaken' | 'status'> & { status?: Event['status'] }): Promise<Event>;
  cancel(id: string): Promise<void>;
  register(input: Registration): Promise<RegistrationRecord>;
  listRegistrations(eventId: string): Promise<RegistrationRecord[]>;
}

export function seatsLeft(event: Event): number {
  return Math.max(0, event.capacity - event.seatsTaken);
}
