import { describe, it, expect } from 'vitest';
import { STATIONS, initialSimState, answerQuestion, advanceStation, simSummary } from './logic';

describe('Cache Mission simulation logic (smoke + rules)', () => {
  it('exposes exactly four pipeline stations with one correct option each', () => {
    expect(STATIONS.map((s) => s.id)).toEqual(['router', 'proxy', 'rsc', 'mutation']);
    for (const s of STATIONS) {
      expect(s.question.correct).toBeGreaterThanOrEqual(0);
      expect(s.question.correct).toBeLessThan(s.question.options.length);
    }
  });

  it('scores correct answers with a streak bonus and none for misses', () => {
    let state = initialSimState();
    state = answerQuestion(state, STATIONS[0]!.question.correct);
    expect(state.score).toBe(100);
    state = advanceStation(state);
    state = answerQuestion(state, (STATIONS[1]!.question.correct + 1) % STATIONS[1]!.question.options.length);
    expect(state.score).toBe(100);
    expect(state.streak).toBe(0);
    state = advanceStation(state);
    state = answerQuestion(state, STATIONS[2]!.question.correct);
    expect(state.score).toBe(200); // streak was reset by the miss — bonus restarts
    state = advanceStation(state);
    state = answerQuestion(state, STATIONS[3]!.question.correct);
    expect(state.score).toBe(320); // 100 + 20 × streak(1)
  });

  it('finishes after the last station', () => {
    let state = initialSimState();
    for (let i = 0; i < STATIONS.length; i++) {
      state = advanceStation(answerQuestion(state, 0));
    }
    expect(state.finished).toBe(true);
    expect(simSummary(state)).toContain('Rerun the mission');
  });
});
