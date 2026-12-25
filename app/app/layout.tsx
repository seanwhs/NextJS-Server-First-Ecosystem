import './globals.css';
import Link from 'next/link';

export const metadata = {
  title: 'DevFlow Events — Singapore developer events',
  description: 'Workshops, meetups, hackathons and conferences for Singapore developer community. Built with Next.js 16 server-first architecture.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b bg-white">
          <nav aria-label="Main navigation" className="mx-auto flex max-w-5xl items-center gap-6 p-4">
            <Link href="/" className="font-bold text-slate-900">DevFlow Events</Link>
            <Link href="/events" className="text-slate-600 hover:text-slate-900">Events</Link>
            <Link href="/organizer" className="text-slate-600 hover:text-slate-900">Organizer</Link>
            <span className="ml-auto text-xs text-slate-400">Next.js 16 · server-first reference app</span>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl p-4">{children}</main>
        <footer className="border-t p-4 text-center text-sm text-slate-500">
          FOSS cohort reference application · MIT licensed
        </footer>
      </body>
    </html>
  );
}
