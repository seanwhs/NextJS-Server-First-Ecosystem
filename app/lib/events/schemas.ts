import { z } from 'zod';

export const EventCategory = z.enum(['workshop', 'meetup', 'conference', 'hackathon']);
export type EventCategory = z.infer<typeof EventCategory>;

export const EventSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug may contain lowercase letters, digits and hyphens.'),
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
  eventId: z.string().uuid('Unknown event reference.'),
  attendeeName: z.string().min(2, 'Name needs at least 2 characters.').max(80),
  email: z.string().email('Provide a valid email address.'),
  role: z.enum(['engineer', 'student', 'manager', 'other']),
});

export type Registration = z.infer<typeof RegistrationSchema>;
export type RegistrationRole = Registration['role'];
