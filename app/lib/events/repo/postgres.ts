// Production engine: same EventsRepo contract, parameterized SQL over postgres.js.
// Selected automatically when DATABASE_URL is set (see repo/index.ts).
import 'server-only';
import postgres from 'postgres';
import { CapacityExceededError, DuplicateRegistrationError } from '../errors';
import type { EventsRepo, Filters, RegistrationRecord } from './types';
import type { Event, Registration } from '../schemas';
import type { EventCategory } from '../schemas';

type Row = {
  id: string; slug: string; title: string; description: string; category: EventCategory;
  city: string; venue: string; starts_at: Date; duration_minutes: number; capacity: number;
  seats_taken: number; price_sgd: string | number; tags: string[]; organizer: string; status: Event['status'];
};

function toEvent(row: Row): Event {
  return {
    id: row.id, slug: row.slug, title: row.title, description: row.description,
    category: row.category, city: row.city, venue: row.venue,
    startsAt: new Date(row.starts_at), durationMinutes: Number(row.duration_minutes),
    capacity: Number(row.capacity), seatsTaken: Number(row.seats_taken),
    priceSgd: Number(row.price_sgd), tags: row.tags ?? [], organizer: row.organizer, status: row.status,
  };
}

export class PostgresRepo implements EventsRepo {
  #sql: postgres.Sql;

  constructor(databaseUrl: string) {
    this.#sql = postgres(databaseUrl, { max: 10 });
  }

  async listPublished(filters: Filters = {}): Promise<Event[]> {
    const rows = await this.#sql<Row[]>`
      select * from events
      where status = 'published'
        and (${filters.category ?? null}::text is null or category = ${filters.category ?? null})
        and (${filters.city ?? null}::text is null or city = ${filters.city ?? null})
        and (${filters.q ?? null}::text is null or title ilike ${'%' + (filters.q ?? '') + '%'} or description ilike ${'%' + (filters.q ?? '') + '%'})
      order by starts_at asc`;
    return rows.map(toEvent);
  }

  async listAll(): Promise<Event[]> {
    const rows = await this.#sql<Row[]>`select * from events order by starts_at asc`;
    return rows.map(toEvent);
  }

  async getById(id: string): Promise<Event | null> {
    const rows = await this.#sql<Row[]>`select * from events where id = ${id} limit 1`;
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async getBySlug(slug: string): Promise<Event | null> {
    const rows = await this.#sql<Row[]>`select * from events where slug = ${slug} limit 1`;
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async createEvent(input: Omit<Event, 'id' | 'seatsTaken' | 'status'> & { status?: Event['status'] }): Promise<Event> {
    const rows = await this.#sql<Row[]>`
      insert into events (id, slug, title, description, category, city, venue, starts_at,
                          duration_minutes, capacity, seats_taken, price_sgd, tags, organizer, status)
      values (gen_random_uuid(), ${input.slug}, ${input.title}, ${input.description}, ${input.category},
              ${input.city}, ${input.venue}, ${input.startsAt}, ${input.durationMinutes},
              ${input.capacity}, 0, ${input.priceSgd}, ${input.tags}, ${input.organizer}, ${input.status ?? 'published'})
      returning *`;
    return toEvent(rows[0]);
  }

  async cancel(id: string): Promise<void> {
    const rows = await this.#sql`update events set status = 'cancelled' where id = ${id} and status <> 'cancelled' returning id`;
    if (rows.length === 0) throw new Error(`Nothing to cancel for event ${id}.`);
  }

  async register(input: Registration): Promise<RegistrationRecord> {
    return this.#sql.begin(async (tx): Promise<RegistrationRecord> => {
      // Guarded write: capacity and duplication enforced inside the transaction.
      const locked = await tx<Row[]>`select * from events where id = ${input.eventId} for update`;
      if (!locked[0]) throw new Error('Unknown event.');
      const event = toEvent(locked[0]);
      if (event.status !== 'published') throw new Error('Event is not open for registration.');
      const dupes = await tx`select 1 from registrations where event_id = ${input.eventId} and email = ${input.email}`;
      if (dupes.length > 0) throw new DuplicateRegistrationError();
      if (event.seatsTaken >= event.capacity) throw new CapacityExceededError();
      const inserted = await tx<Array<{ id: string; created_at: Date }>>`
        insert into registrations (id, event_id, attendee_name, email, role)
        values (gen_random_uuid(), ${input.eventId}, ${input.attendeeName}, ${input.email}, ${input.role})
        returning id, created_at`;
      await tx`update events set seats_taken = seats_taken + 1 where id = ${input.eventId}`;
      return {
        id: inserted[0].id, eventId: input.eventId, attendeeName: input.attendeeName,
        email: input.email, role: input.role, createdAt: new Date(inserted[0].created_at),
      };
    });
  }

  async listRegistrations(eventId: string): Promise<RegistrationRecord[]> {
    const rows = await this.#sql<Array<{ id: string; event_id: string; attendee_name: string; email: string; role: Registration["role"]; created_at: Date }>>`
      select id, event_id, attendee_name, email, role, created_at from registrations where event_id = ${eventId} order by created_at asc`;
    return rows.map((r) => ({
      id: r.id, eventId: r.event_id, attendeeName: r.attendee_name,
      email: r.email, role: r.role, createdAt: new Date(r.created_at),
    }));
  }
}
