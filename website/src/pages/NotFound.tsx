import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-xl border bg-surface/70 p-8 text-center">
      <h1 className="text-2xl font-bold">We could not find that page.</h1>
      <p className="mt-2 text-slate-300">
        The portal routes client-side; deep links are served by the 404 copy of the index in the deployed build
        (<code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs">dist/404.html</code>). If you are seeing this page
        after a fresh deploy, check that the postbuild step ran.
      </p>
      <Link to="/" className="mt-4 inline-block">
        <Button variant="accent">Back to the portal home</Button>
      </Link>
    </div>
  );
}
