'use client';

export default function EventError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6">
      <h2 className="font-semibold text-rose-900">Something broke while loading this event.</h2>
      <p className="mt-1 text-sm text-rose-700">
        The incident was logged{error.digest ? ` as ${error.digest}` : ''}. You can retry — the rest of the site is unaffected.
      </p>
      <button onClick={reset} className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
        Try again
      </button>
    </div>
  );
}
