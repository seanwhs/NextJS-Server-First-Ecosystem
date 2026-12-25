import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { sandboxRepo, type SandboxResult, type StoredEvent } from './sandboxRepo';
import type { Event, RegistrationRole } from '../../lib/events/schemas';
import './styles.css';

// Hash routing — the sandbox runs inside an iframe on GitHub Pages, where the
// parent URL is owned by the portal. Hash routes keep the bundle self-contained.
type Route = { name: 'home' } | { name: 'event'; slug: string } | { name: 'admin' };

function parseHash(): Route {
  const hash = window.location.hash.replace(/^#/, '');
  const eventMatch = hash.match(/^\/event\/([a-z0-9-]+)$/);
  if (eventMatch) return { name: 'event', slug: eventMatch[1] };
  if (hash === '/admin') return { name: 'admin' };
  return { name: 'home' };
}

function useRoute(): [Route, () => void] {
  const [route, setRoute] = useState<Route>(parseHash);
  useEffect(() => {
    const onChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return [route, useCallback(() => setRoute(parseHash()), [])];
}

// Pure-render data hook: reads the repo ONCE into state, then refreshes from
// explicit change events. Never touches localStorage during render — impure
// renders trip React 19's concurrent-recovery path (error #520).
function useSnapshot(): { events: StoredEvent[]; counts: Record<string, number> } {
  const [snap, setSnap] = useState(() => {
    const events = sandboxRepo.listPublished();
    const counts: Record<string, number> = {};
    for (const e of events) counts[e.id] = sandboxRepo.registrationCount(e.id);
    return { events, counts };
  });
  useEffect(() => {
    const refresh = () => {
      const events = sandboxRepo.listPublished();
      const counts: Record<string, number> = {};
      for (const e of events) counts[e.id] = sandboxRepo.registrationCount(e.id);
      setSnap({ events, counts });
    };
    window.addEventListener('dfx-sandbox-changed', refresh);
    window.addEventListener('dfx-sandbox-reset', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('dfx-sandbox-changed', refresh);
      window.removeEventListener('dfx-sandbox-reset', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return snap;
}

function bump() {
  window.dispatchEvent(new Event('dfx-sandbox-changed'));
  window.parent?.postMessage({ type: 'dfx-sandbox-state', sandbox: true }, '*');
}

function Banner() {
  return (
    <div className="sb-banner" role="note">
      <strong>Running in client-side sandbox mode.</strong>
      <span>
        This is the same DevFlow Events domain as the <span className="sb-code">app/</span> reference
        application, backed by this browser's localStorage instead of a server. Register and organize freely —
        the portal's Reset control (or a message <span className="sb-code">{'{type: "dfx-sandbox-reset"}'}</span>) clears it.
      </span>
    </div>
  );
}

function Nav({ route }: { route: Route }) {
  return (
    <nav className="sb-nav" aria-label="Sandbox navigation">
      <span className="sb-brand">DevFlow Events</span>
      <a className="sb-link" href="#/" aria-current={route.name === 'home' ? 'page' : undefined}>Events</a>
      <a className="sb-link" href="#/admin" aria-current={route.name === 'admin' ? 'page' : undefined}>Organizer</a>
      <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--muted)' }}>sandbox · localStorage adapter</span>
    </nav>
  );
}

function EventList() {
  const { events } = useSnapshot();
  return (
    <div>
      <h1 className="sb-title">All events</h1>
      <div className="sb-grid">
        {events.map((event) => {
          const soldOut = event.seatsTaken >= event.capacity;
          return (
            <a key={event.id} className="sb-card" href={`#/event/${event.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="sb-meta">
                <span className="sb-pill cat">{event.category}</span>
                <span>{event.startsAt.slice(0, 10)}</span>
              </div>
              <h2 style={{ fontSize: 16, margin: '8px 0 4px' }}>{event.title}</h2>
              <div className="sb-meta" style={{ justifyContent: 'space-between' }}>
                <span>{soldOut ? 'Sold out' : `${event.capacity - event.seatsTaken} seats left`}</span>
                <strong>{event.priceSgd === 0 ? 'Free' : `S$${event.priceSgd}`}</strong>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function EventDetail({ slug }: { slug: string }) {
  const { events } = useSnapshot();
  const event = events.find((e) => e.slug === slug);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<RegistrationRole>('engineer');
  const [result, setResult] = useState<SandboxResult | null>(null);
  const [pending, setPending] = useState(false);

  if (!event) return <div className="sb-card">Event not found — it may have been cancelled in this sandbox.</div>;

  const seatsLeft = event.capacity - event.seatsTaken;
  const eventId = event.id;
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    // Validation mirrors the Server Action's Zod authority (see app/lib/events/schemas.ts);
    // the sandbox adapter applies the same rules client-side for parity.
    const errors: string[] = [];
    if (name.trim().length < 2) errors.push('Name needs at least 2 characters.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Provide a valid email address.');
    if (errors.length > 0) {
      setResult({ ok: false, message: errors.join(' ') });
      setPending(false);
      return;
    }
    const outcome = sandboxRepo.register(eventId, name.trim(), email.trim(), role);
    setResult(outcome);
    setPending(false);
    bump();
  }

  return (
    <article>
      <a className="sb-link" href="#/">← All events</a>
      <div className="sb-card" style={{ marginTop: 10 }}>
        <div className="sb-meta">
          <span className="sb-pill cat">{event.category}</span>
          <span className="sb-pill status">{event.status}</span>
          <span>{new Date(event.startsAt).toLocaleString('en-SG', { dateStyle: 'full', timeStyle: 'short' })}</span>
        </div>
        <h1 className="sb-title" style={{ marginTop: 8 }}>{event.title}</h1>
        <p style={{ color: 'var(--muted)', fontSize: 14.5, marginTop: 0 }}>{event.description}</p>
        <div className="sb-meta">
          <span>📍 {event.venue}</span>
          <span>🕒 {Math.round(event.durationMinutes / 60)}h</span>
          <span>🎟️ {event.priceSgd === 0 ? 'Free' : `S$${event.priceSgd}`}</span>
        </div>
      </div>

      <form className="sb-card" style={{ marginTop: 12 }} onSubmit={submit} aria-busy={pending}>
        <h2 className="sb-h2">{seatsLeft === 0 ? 'Sold out' : `Register — ${seatsLeft} of ${event.capacity} seats left`}</h2>
        <label className="sb-label">Name
          <input className="sb-input" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="sb-label">Email
          <input className="sb-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="sb-label">Role
          <select className="sb-input" value={role} onChange={(e) => setRole(e.target.value as RegistrationRole)}>
            <option value="engineer">Engineer</option>
            <option value="student">Student</option>
            <option value="manager">Manager</option>
            <option value="other">Other</option>
          </select>
        </label>
        <button className="sb-btn" style={{ marginTop: 14, width: '100%' }} disabled={pending || seatsLeft === 0}>
          {seatsLeft === 0 ? 'Sold out' : pending ? 'Registering…' : 'Register'}
        </button>
        {result && <p className={`sb-msg ${result.ok ? 'ok' : 'err'}`} aria-live="polite">{result.message}</p>}
      </form>
    </article>
  );
}

function AdminConsole() {
  const { events, counts } = useSnapshot();
  const [form, setForm] = useState({ title: '', category: 'meetup' as Event['category'], venue: '', startsAt: '', capacity: 40, priceSgd: 0, description: '' });
  const [message, setMessage] = useState('');

  function create(e: React.FormEvent) {
    e.preventDefault();
    const outcome = sandboxRepo.createEvent(form);
    setMessage(outcome.message);
    bump();
  }

  return (
    <div>
      <h1 className="sb-title">Organizer console</h1>
      <p style={{ color: 'var(--muted)', fontSize: 14 }}>
        The full application authorizes every write inside its Server Actions (<span className="sb-code">app/actions.ts</span>).
        The sandbox grants the organizer role to everyone — it stores nothing sensitive.
      </p>
      <div className="sb-card" style={{ marginTop: 10 }}>
        <h2 className="sb-h2">Create event</h2>
        <form onSubmit={create}>
          <div className="sb-row">
            <label className="sb-label">Title
              <input className="sb-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3} />
            </label>
            <label className="sb-label">Category
              <select className="sb-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Event['category'] })}>
                <option value="meetup">Meetup</option><option value="workshop">Workshop</option>
                <option value="conference">Conference</option><option value="hackathon">Hackathon</option>
              </select>
            </label>
            <label className="sb-label">Venue
              <input className="sb-input" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} required />
            </label>
            <label className="sb-label">Starts at
              <input className="sb-input" type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required />
            </label>
            <label className="sb-label">Capacity
              <input className="sb-input" type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
            </label>
            <label className="sb-label">Price SGD (0 = free)
              <input className="sb-input" type="number" min={0} value={form.priceSgd} onChange={(e) => setForm({ ...form, priceSgd: Number(e.target.value) })} />
            </label>
          </div>
          <label className="sb-label">Description
            <textarea className="sb-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <button className="sb-btn" style={{ marginTop: 14 }}>Create event</button>
          {message && <p className="sb-msg ok" aria-live="polite">{message}</p>}
        </form>
      </div>

      <div className="sb-card" style={{ marginTop: 12 }}>
        <h2 className="sb-h2">All events</h2>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {events.map((event) => (
            <li key={event.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: '1px solid var(--line)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{event.title}</div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                  {event.startsAt.slice(0, 10)} · {event.seatsTaken}/{event.capacity} seats · {counts[event.id] ?? 0} registrations
                </div>
              </div>
              <button className="sb-btn danger" onClick={() => { sandboxRepo.cancel(event.id); bump(); }}>Cancel</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function App() {
  const [route] = useRoute();
  return (
    <div className="sb-shell">
      <Banner />
      <Nav route={route} />
      {route.name === 'home' && <EventList />}
      {route.name === 'event' && <EventDetail key={route.slug} slug={route.slug} />}
      {route.name === 'admin' && <AdminConsole />}
      <p className="sb-foot">
        Client-side sandbox adapter of the DevFlow Events reference application (Next.js 16).
        Full-stack behavior — Server Actions, Cache Components, Postgres — runs in <span className="sb-code">app/</span> on a Node host.
      </p>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
