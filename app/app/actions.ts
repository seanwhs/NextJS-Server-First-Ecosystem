'use server';

import { updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { notFound } from 'next/navigation';
import { RegistrationSchema } from '@/lib/events/schemas';
import { getRepo } from '@/lib/events/repo';
import { getSession } from '@/lib/auth/session';
import { CapacityExceededError, DuplicateRegistrationError } from '@/lib/events/errors';

export type RegisterState = { ok: boolean; message?: string; fieldErrors?: Record<string, string> };

export async function registerForEvent(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  // 1. Validate — the schema is the only authority.
  const parsed = RegistrationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join('.')] = issue.message;
    return { ok: false, fieldErrors };
  }

  // 2. Business rules — enforced server-side, every call.
  const repo = getRepo();
  try {
    await repo.register(parsed.data);
  } catch (error) {
    if (error instanceof CapacityExceededError) return { ok: false, message: 'This event just sold out.' };
    if (error instanceof DuplicateRegistrationError) return { ok: true, message: 'You are already registered — see you there!' };
    return { ok: false, message: 'Registration failed. Please try again.' };
  }

  // 3. Cache surgery — read-your-writes for the registrant; the mutation owns its invalidation.
  updateTag('events');

  const event = await repo.getById(parsed.data.eventId);
  redirect(`/events/${event?.slug ?? ''}?registered=1`);
}

export async function cancelEvent(eventId: string): Promise<void> {
  // Authorization INSIDE the action — hidden UI is not authorization (PT-5).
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

export async function createEvent(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session || session.role !== 'organizer') throw new Error('Organizer role required.');

  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const category = String(formData.get('category') ?? '');
  const venue = String(formData.get('venue') ?? '').trim();
  const startsAt = String(formData.get('startsAt') ?? '');
  const capacity = Number(formData.get('capacity') ?? 0);
  const priceSgd = Number(formData.get('priceSgd') ?? 0);

  if (title.length < 3) throw new Error('Title needs at least 3 characters.');
  if (!venue) throw new Error('Venue is required.');
  if (!Number.isFinite(capacity) || capacity <= 0) throw new Error('Capacity must be a positive number.');
  if (!Number.isFinite(priceSgd) || priceSgd < 0) throw new Error('Price cannot be negative.');
  const parsedDate = new Date(startsAt);
  if (Number.isNaN(parsedDate.getTime())) throw new Error('Provide a valid start date and time.');

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  const repo = getRepo();
  const existing = await repo.getBySlug(slug);
  const finalSlug = existing ? `${slug}-${Date.now().toString(36)}` : slug;

  await repo.createEvent({
    slug: finalSlug,
    title,
    description,
    category: (['workshop', 'meetup', 'conference', 'hackathon'].includes(category) ? category : 'meetup') as 'workshop' | 'meetup' | 'conference' | 'hackathon',
    city: 'Singapore',
    venue,
    startsAt: parsedDate,
    durationMinutes: 120,
    capacity,
    priceSgd,
    tags: [],
    organizer: session.userId,
  });

  updateTag('events');
  redirect('/organizer?created=1');
}
