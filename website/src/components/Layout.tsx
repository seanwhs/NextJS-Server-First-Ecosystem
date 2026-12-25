import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, Boxes, Gamepad2, GraduationCap, HardDriveDownload, LayoutDashboard, Library, Sparkles } from 'lucide-react';
import { RigorToggle } from './RigorToggle';
import { useEffect } from 'react';
import { markVisited } from '../lib/tracker';
import { assetUrl } from '../lib/utils';

const NAV = [
  { to: '/', label: 'Home', icon: LayoutDashboard, id: 'route:home' },
  { to: '/library', label: 'Library', icon: Library, id: 'route:library' },
  { to: '/books', label: 'Downloads', icon: HardDriveDownload, id: 'route:books' },
  { to: '/live-app', label: 'Live App', icon: Boxes, id: 'route:live-app' },
  { to: '/simulation', label: 'Cache Mission', icon: Gamepad2, id: 'route:simulation' },
  { to: '/studio', label: 'Studio', icon: Sparkles, id: 'route:studio' },
  { to: '/progress', label: 'Progress', icon: GraduationCap, id: 'route:progress' },
  { to: '/about', label: 'About', icon: BookOpen, id: 'route:about' },
];

export default function Layout() {
  const location = useLocation();
  useEffect(() => {
    const nav = NAV.find((n) => n.to === location.pathname);
    if (nav) markVisited(nav.id);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-ink text-slate-100">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-accent focus:text-ink focus:px-3 focus:py-2 focus:rounded">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-ink/95 backdrop-blur no-print">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to="/" className="mr-2 flex items-center gap-2 font-extrabold tracking-tight">
            <span className="rounded-lg bg-accent-deep px-2 py-1 text-white">DFX</span>
            <span className="hidden sm:inline">Server-First Portal</span>
          </Link>
          <nav aria-label="Main" className="flex flex-1 flex-wrap items-center gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-accent-deep text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`
                }
              >
                <Icon size={15} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
          <RigorToggle />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-800 py-6 text-center text-sm text-slate-400 no-print">
        <p>
          Next.js 16 Server-First Architecture — Draft Edition · FOSS (MIT code · CC BY-SA 4.0 docs) ·
          authored by Sean Wong
        </p>
        <p className="mt-1">
          <a className="text-accent underline" href={assetUrl('downloads/main-book.pdf')}>Main book (PDF)</a>
          {' · '}
          <a className="text-accent underline" href={assetUrl('downloads/companion-workbook.pdf')}>Workbook (PDF)</a>
          {' · '}
          <a className="text-accent underline" href={assetUrl('downloads/trainer-guide.pdf')}>Trainer guide</a>
          {' · '}
          <a className="text-accent underline" href={assetUrl('downloads/student-guide.pdf')}>Student guide</a>
        </p>
      </footer>
    </div>
  );
}
