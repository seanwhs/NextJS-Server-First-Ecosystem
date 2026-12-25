import { useEffect, useState } from 'react';
import {
  loadTracker, markLab, recordAnswer, resetTracker, exportTracker, importTracker,
  trackerStats, trackerToCsv, type TrackerState,
} from '../lib/tracker';
import { assetUrl } from '../lib/content';
import { Button } from '../components/ui/button';
import { Card, CardTitle, Badge } from '../components/ui/card';
import { Download, FileJson, Printer, RotateCcw, Upload } from 'lucide-react';

const LABS = [
  'lab:1-mental-model', 'lab:2-toolchain', 'lab:3-route-tree', 'lab:4-data-layer',
  'lab:5-server-actions', 'lab:6-caching', 'lab:7-streaming', 'lab:8-client-discipline',
  'lab:9-boundary', 'lab:10-tests-deploy',
];

type Question = { id: string; question: string; options?: string[] };

// Self-check questions mirror the problem bank (public/content/bank.json); the
// tracker records correctness per question id.
export default function Progress() {
  const [state, setState] = useState<TrackerState>(() => loadTracker());
  const [bank, setBank] = useState<Question[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stats = trackerStats(state);

  useEffect(() => { markLab('progress:opened'); }, []);
  useEffect(() => {
    fetch(assetUrl('content/bank.json'))
      .then((r) => r.json())
      .then((data) => setBank(data.questions?.slice(0, 8) ?? []))
      .catch(() => setBank([]));
  }, []);

  function refresh(next: TrackerState) { setState(next); }

  function answer(qid: string, correctAnswer: string, choice: string) {
    const correct = choice.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
    refresh(recordAnswer(qid, correct));
    setFlash(correct ? `✓ ${qid} correct — logged to your local tracker.` : `✗ ${qid} — logged; the explanation is in the library's answer key.`);
  }

  function doExport(kind: 'json' | 'csv') {
    const content = kind === 'json' ? exportTracker(state) : trackerToCsv(state);
    const blob = new Blob([content], { type: kind === 'json' ? 'application/json' : 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dfx-mastery-${kind === 'json' ? 'tracker.json' : 'tracker.csv'}`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold">Mastery tracker</h1>
        <Badge>localStorage only · exportable</Badge>
      </header>
      <p className="max-w-3xl text-slate-300">
        Everything here is local to this browser — visited documents, completed labs, self-check accuracy.
        It is persistent client state (state class 4), never authoritative: export it before switching machines.
      </p>

      <section aria-label="Progress stats" className="grid gap-4 sm:grid-cols-5">
        {[
          { label: 'Routes visited', value: stats.visited },
          { label: 'Labs completed', value: stats.labsCompleted },
          { label: 'Self-checks tried', value: stats.attempted },
          { label: 'Correct', value: stats.selfCheckCorrect },
          { label: 'Accuracy', value: `${stats.accuracy}%` },
        ].map((s) => (
          <Card key={s.label} className="text-center">
            <p className="text-3xl font-extrabold text-accent">{s.value}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-slate-400">{s.label}</p>
          </Card>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle>Lab checklist</CardTitle>
          <p className="mt-1 text-sm text-slate-400">Tick a lab when its workbook verification block passes.</p>
          <ul className="mt-3 space-y-2">
            {LABS.map((lab, idx) => {
              const done = Boolean(state.labs[lab]);
              return (
                <li key={lab}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-700 px-3 py-2 text-sm hover:border-slate-500">
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => refresh(markLab(lab))}
                      aria-label={`Lab ${idx + 1} completed`}
                    />
                    <span className={done ? 'text-emerald-400' : 'text-slate-300'}>Lab {idx + 1} — {lab.replace('lab:', '').replace(/-/g, ' ')}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardTitle>Data & worksheets</CardTitle>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => doExport('json')}><FileJson size={14} aria-hidden="true" /> Export JSON</Button>
            <Button variant="outline" size="sm" onClick={() => doExport('csv')}><Download size={14} aria-hidden="true" /> Export CSV</Button>
            <Button variant="outline" size="sm" onClick={() => document.getElementById('tracker-import')?.click()}>
              <Upload size={14} aria-hidden="true" /> Import
            </Button>
            <input id="tracker-import" type="file" accept="application/json" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try { refresh(importTracker(await f.text())); setFlash('Tracker imported.'); }
              catch (err) { setError(String((err as Error).message ?? err)); }
            }} />
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer size={14} aria-hidden="true" /> Print worksheet
            </Button>
            <Button variant="danger" size="sm" onClick={() => { refresh(resetTracker()); setFlash('Tracker reset.'); }}>
              <RotateCcw size={14} aria-hidden="true" /> Reset
            </Button>
          </div>
          {flash && <p role="status" className="mt-3 text-sm text-emerald-400">{flash}</p>}
          {error && <p role="alert" className="mt-3 text-sm text-rose-400">{error}</p>}

          <div className="print-worksheet mt-4 rounded-lg border border-slate-700 p-3">
            <h3 className="text-sm font-bold">Printable worksheet — this week's open items</h3>
            <ul className="mt-2 space-y-1 text-sm text-slate-300">
              {LABS.filter((l) => !state.labs[l]).map((l) => (
                <li key={l}>☐ {l.replace('lab:', '').replace(/-/g, ' ')} — verification block not yet passed</li>
              ))}
              {LABS.every((l) => state.labs[l]) && <li>All ten labs ticked — run the capstone debugging set next.</li>}
            </ul>
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle>Self-check (scored, from the problem bank)</CardTitle>
        <div className="mt-3 space-y-4">
          {bank.length === 0 && <p className="text-sm text-slate-400">Problem bank not reachable in this build — open the Library's answer key instead.</p>}
          {bank.map((q) => (
            <div key={q.id} className="rounded-lg border border-slate-700 p-3">
              <p className="text-sm font-semibold">{q.question}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(q.options ?? []).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => answer(q.id, (q as Question & { answer: string }).answer, opt)}
                    className="rounded-full border border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-accent"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {state.selfcheck[q.id] && (
                <p className="mt-2 text-xs text-slate-400">
                  Logged: {state.selfcheck[q.id].correct}/{state.selfcheck[q.id].attempts} correct
                </p>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
