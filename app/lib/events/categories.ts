import type { EventCategory } from './schemas';

export const categories: EventCategory[] = ['workshop', 'meetup', 'conference', 'hackathon'];

export const categoryLabels: Record<EventCategory, string> = {
  workshop: 'Workshop',
  meetup: 'Meetup',
  conference: 'Conference',
  hackathon: 'Hackathon',
};
