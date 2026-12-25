import { describe, it, expect, beforeEach } from 'vitest';
import {
  emptyTracker, loadTracker, markVisited, markLab, recordAnswer,
  trackerStats, exportTracker, importTracker, resetTracker, trackerToCsv,
} from './tracker';

// Minimal localStorage stub — the tracker is browser-targeted but must be
// testable in node (verify.mjs runs this suite too).
class MemoryStorage {
  #map = new Map<string, string>();
  getItem(k: string) { return this.#map.get(k) ?? null; }
  setItem(k: string, v: string) { this.#map.set(k, String(v)); }
  removeItem(k: string) { this.#map.delete(k); }
  clear() { this.#map.clear(); }
}
const storage = new MemoryStorage();
Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });

beforeEach(() => { storage.clear(); });

describe('mastery tracker (localStorage state class 4)', () => {
  it('records a route visit once and timestamps it', () => {
    const first = markVisited('route:home');
    expect(Object.keys(first.visited)).toEqual(['route:home']);
    const second = markVisited('route:home');
    expect(Object.keys(second.visited)).toHaveLength(1);
  });

  it('marks labs completed', () => {
    markLab('lab:6-caching');
    expect(trackerStats(loadTracker()).labsCompleted).toBe(1);
  });

  it('accumulates self-check correctness per question', () => {
    recordAnswer('q-m6-01', true);
    recordAnswer('q-m6-01', false);
    recordAnswer('q-m6-01', true);
    const state = loadTracker();
    expect(state.selfcheck['q-m6-01']).toEqual(expect.objectContaining({ correct: 2, attempts: 3 }));
    expect(trackerStats(state).selfCheckCorrect).toBe(1);
  });

  it('exports and re-imports the full state (round-trip)', () => {
    markVisited('route:library');
    markLab('lab:3-route-tree');
    recordAnswer('q-m1-01', true);
    const json = exportTracker(loadTracker());
    resetTracker();
    expect(trackerStats(loadTracker()).visited).toBe(0);
    const restored = importTracker(json);
    expect(trackerStats(restored)).toEqual(trackerStats(loadTracker()));
    expect(trackerStats(restored).visited).toBe(1);
    expect(trackerStats(restored).labsCompleted).toBe(1);
    expect(trackerStats(restored).selfCheckCorrect).toBe(1);
  });

  it('rejects foreign import payloads loudly', () => {
    expect(() => importTracker('{"kind":"something-else"}')).toThrow(/Not a valid/);
  });

  it('exports CSV with quoted rows', () => {
    markVisited('route:home');
    const csv = trackerToCsv(loadTracker());
    expect(csv.split('\n')[0]).toBe('"kind","id","value","timestamp"');
    expect(csv).toContain('"visited","route:home"');
  });

  it('starts from an empty tracker', () => {
    expect(trackerStats(emptyTracker())).toEqual({
      visited: 0, labsCompleted: 0, attempted: 0, selfCheckCorrect: 0, accuracy: 0,
    });
  });
});
