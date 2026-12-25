import { describe, it, expect } from 'vitest';
import { MemoryRepo } from '../repo/memory';
import { seed } from '../repo/seed';
import { CapacityExceededError, DuplicateRegistrationError } from '../errors';
import { EventSchema, RegistrationSchema } from '../schemas';

const makeRepo = () => new MemoryRepo(seed());

describe('EventsRepo contract — MemoryRepo', () => {
  it('lists published events sorted by start date', async () => {
    const repo = makeRepo();
    const events = await repo.listPublished({});
    expect(events.length).toBe(12);
    for (let i = 1; i < events.length; i++) {
      expect(events[i].startsAt.getTime()).toBeGreaterThanOrEqual(events[i - 1].startsAt.getTime());
    }
  });

  it('applies category, city and text filters', async () => {
    const repo = makeRepo();
    const workshops = await repo.listPublished({ category: 'workshop' });
    expect(workshops.length).toBeGreaterThan(0);
    expect(workshops.every((e) => e.category === 'workshop')).toBe(true);

    const singapore = await repo.listPublished({ city: 'Singapore' });
    expect(singapore.every((e) => e.city === 'Singapore')).toBe(true);

    const searched = await repo.listPublished({ q: 'turbopack' });
    expect(searched.some((e) => e.slug === 'nextjs-16-crash-course')).toBe(true);
  });

  it('resolves events by slug and returns null on a miss', async () => {
    const repo = makeRepo();
    const event = await repo.getBySlug('nextjs-16-crash-course');
    expect(event?.title).toContain('Crash Course');
    expect(await repo.getBySlug('does-not-exist')).toBeNull();
  });

  it('enforces capacity at the repository', async () => {
    const repo = makeRepo();
    const full = (await repo.getBySlug('typescript-deep-dive-workshop'))!;
    await expect(
      repo.register({ eventId: full.id, attendeeName: 'Late Arrival', email: 'late@x.sg', role: 'engineer' }),
    ).rejects.toThrow(CapacityExceededError);
  });

  it('rejects duplicate registration (idempotency by design)', async () => {
    const repo = makeRepo();
    const event = (await repo.listPublished({}))[0];
    const input = { eventId: event.id, attendeeName: 'Wei Lin', email: 'weilin@x.sg', role: 'engineer' } as const;
    await repo.register(input);
    await expect(repo.register(input)).rejects.toThrow(DuplicateRegistrationError);
    const registrations = await repo.listRegistrations(event.id);
    expect(registrations.filter((r) => r.email === 'weilin@x.sg')).toHaveLength(1);
  });

  it('cancels an event exactly once', async () => {
    const repo = makeRepo();
    const event = (await repo.listPublished({}))[0];
    await repo.cancel(event.id);
    await expect(repo.cancel(event.id)).rejects.toThrow('already cancelled');
    expect((await repo.getById(event.id))?.status).toBe('cancelled');
  });
});

describe('Schema authority', () => {
  it('derives types that reject malformed fixtures', () => {
    const result = EventSchema.safeParse({ ...seed()[0], capacity: -5 });
    expect(result.success).toBe(false);
  });

  it('rejects a hostile registration payload', () => {
    const hostile = { eventId: 'not-a-uuid', attendeeName: '', email: 'not-an-email', role: 'superadmin' };
    expect(RegistrationSchema.safeParse(hostile).success).toBe(false);
  });

  it('accepts a well-formed registration payload', () => {
    const good = { eventId: seed()[0].id, attendeeName: 'Wei Lin', email: 'weilin@x.sg', role: 'engineer' };
    expect(RegistrationSchema.safeParse(good).success).toBe(true);
  });
});
