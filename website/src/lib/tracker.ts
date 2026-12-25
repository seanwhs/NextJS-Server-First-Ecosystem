// Local mastery tracker — localStorage only (never authoritative for shared data,
// per Chapter 8's state classification). Exports/imports JSON; prints worksheets.
export type TrackerState = {
  version: 1;
  visited: Record<string, number>;
  labs: Record<string, number>;
  selfcheck: Record<string, { correct: number; attempts: number; ts: number }>;
  updatedAt: number;
};

const KEY = 'dfx.tracker.v1';

export function emptyTracker(): TrackerState {
  return { version: 1, visited: {}, labs: {}, selfcheck: {}, updatedAt: Date.now() };
}

export function loadTracker(): TrackerState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyTracker();
    const parsed = JSON.parse(raw) as TrackerState;
    if (parsed.version !== 1) return emptyTracker();
    return parsed;
  } catch {
    return emptyTracker();
  }
}

function save(state: TrackerState): TrackerState {
  const next = { ...state, updatedAt: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage blocked — tracker stays session-local
  }
  return next;
}

export function markVisited(routeId: string): TrackerState {
  const state = loadTracker();
  if (state.visited[routeId]) return state;
  state.visited[routeId] = Date.now();
  return save(state);
}

export function markLab(labId: string): TrackerState {
  const state = loadTracker();
  state.labs[labId] = Date.now();
  return save(state);
}

export function recordAnswer(questionId: string, correct: boolean): TrackerState {
  const state = loadTracker();
  const prev = state.selfcheck[questionId] ?? { correct: 0, attempts: 0, ts: 0 };
  state.selfcheck[questionId] = {
    correct: prev.correct + (correct ? 1 : 0),
    attempts: prev.attempts + 1,
    ts: Date.now(),
  };
  return save(state);
}

export function trackerStats(state: TrackerState) {
  const attempted = Object.values(state.selfcheck).filter((s) => s.attempts > 0);
  const correct = attempted.filter((s) => s.correct > 0);
  return {
    visited: Object.keys(state.visited).length,
    labsCompleted: Object.keys(state.labs).length,
    attempted: attempted.length,
    selfCheckCorrect: correct.length,
    accuracy: attempted.length === 0 ? 0 : Math.round((correct.length / attempted.length) * 100),
  };
}

export function exportTracker(state: TrackerState): string {
  return JSON.stringify({ kind: 'dfx-tracker', exportedAt: new Date().toISOString(), state }, null, 2);
}

export function importTracker(json: string): TrackerState {
  const parsed = JSON.parse(json) as { kind?: string; state?: TrackerState };
  const candidate = parsed.kind === 'dfx-tracker' ? parsed.state : (parsed as unknown as TrackerState);
  if (!candidate || candidate.version !== 1 || typeof candidate.visited !== 'object') {
    throw new Error('Not a valid dfx-tracker export.');
  }
  return save(candidate);
}

export function resetTracker(): TrackerState {
  return save(emptyTracker());
}

export function trackerToCsv(state: TrackerState): string {
  const rows = [['kind', 'id', 'value', 'timestamp']];
  for (const [id, ts] of Object.entries(state.visited)) rows.push(['visited', id, '1', new Date(ts).toISOString()]);
  for (const [id, ts] of Object.entries(state.labs)) rows.push(['lab', id, 'completed', new Date(ts).toISOString()]);
  for (const [id, s] of Object.entries(state.selfcheck)) {
    rows.push(['selfcheck', id, `${s.correct}/${s.attempts}`, s.ts ? new Date(s.ts).toISOString() : '']);
  }
  return rows.map((r) => r.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
}
