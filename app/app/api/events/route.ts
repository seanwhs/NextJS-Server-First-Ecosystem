import { NextResponse } from 'next/server';
import { listPublishedEvents } from '@/lib/events/queries';

// Read-only publication of the events domain for integrations (mobile prototype,
// third parties). The web UI never fetches this route — see Chapter 4.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const category = url.searchParams.get('category') ?? undefined;
  const city = url.searchParams.get('city') ?? undefined;
  const q = url.searchParams.get('q') ?? undefined;
  const validCategory = ['workshop', 'meetup', 'conference', 'hackathon'].includes(category ?? '')
    ? (category as 'workshop' | 'meetup' | 'conference' | 'hackathon') : undefined;

  const events = await listPublishedEvents({ category: validCategory, city, q });
  return NextResponse.json(
    { count: events.length, events },
    { headers: { 'Cache-Control': 'public, max-age=60' } },
  );
}
