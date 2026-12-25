import { useEffect, useState } from 'react';
import CacheMissionScene from '../sim/CacheMissionScene';
import { STATIONS, answerQuestion, advanceStation, initialSimState, simSummary, type SimState } from '../sim/logic';
import { Button } from '../components/ui/button';
import { Card, CardTitle, Badge } from '../components/ui/card';
import { markVisited, markLab, recordAnswer } from '../lib/tracker';

export default function Simulation() {
  const [state, setState] = useState<SimState>(initialSimState);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    markVisited('route:simulation');
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
  }, []);

  const station = STATIONS[state.stationIndex];
  const answeredCorrect = state.answered && state.chosen === station.question.correct;
  const solvedCount = state.stationIndex;

  function choose(idx: number) {
    if (state.answered) return;
    const next = answerQuestion(state, idx);
    setState(next);
    const isCorrect = idx === station.question.correct;
    recordAnswer(`sim:${station.id}`, isCorrect);
    if (isCorrect) markLab(`sim-station-${station.id}`);
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold">Cache Mission</h1>
        <Badge>React Three Fiber · 4 stations</Badge>
        <span className="ml-auto font-mono text-sm text-accent">score {state.score} · streak {state.streak}</span>
      </header>
      <p className="max-w-3xl text-slate-300">
        Escort a request packet through the server-first pipeline. At each station, answer how Next.js 16
        really behaves — correct answers light the node and advance the packet. Orbit with the mouse; every
        control below is keyboard-operable, and the scene honors reduced-motion preferences.
      </p>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="h-[420px] overflow-hidden rounded-2xl border border-slate-700">
          <CacheMissionScene stationIndex={state.stationIndex} solvedCount={solvedCount} finished={state.finished} />
        </div>

        <div className="space-y-4">
          {!state.finished && (
            <Card>
              <CardTitle>
                Station {state.stationIndex + 1} of {STATIONS.length} — {station.name}
              </CardTitle>
              <p className="mt-2 text-sm text-slate-200">{station.question.prompt}</p>
              <div className="mt-3 space-y-2" role="group" aria-label="Answer choices">
                {station.question.options.map((option, idx) => {
                  const isChosen = state.chosen === idx;
                  const isCorrect = idx === station.question.correct;
                  const style = !state.answered
                    ? 'border-slate-600 hover:border-accent'
                    : isCorrect
                      ? 'border-emerald-400 bg-emerald-500/10'
                      : isChosen
                        ? 'border-rose-400 bg-rose-500/10'
                        : 'border-slate-700 opacity-60';
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={state.answered}
                      onClick={() => choose(idx)}
                      className={`block w-full rounded-lg border px-3 py-2 text-left text-sm transition ${style}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              {state.answered && (
                <div className="mt-3 space-y-2">
                  <p className={`text-sm font-semibold ${answeredCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {answeredCorrect ? '+100 · correct!' : 'Not quite — here is the mechanism:'}
                  </p>
                  <p className="text-sm text-slate-300">{station.question.teaching}</p>
                  <Button variant="accent" onClick={() => setState((s) => advanceStation(s))}>
                    Next station →
                  </Button>
                </div>
              )}
            </Card>
          )}

          {state.finished && (
            <Card>
              <CardTitle>Mission complete</CardTitle>
              <p className="mt-2 text-4xl font-extrabold text-accent">{state.score}</p>
              <p className="mt-1 text-sm text-slate-300">{simSummary(state)}</p>
              <div className="mt-4 flex gap-2">
                <Button variant="accent" onClick={() => setState(initialSimState())}>Run it again</Button>
              </div>
            </Card>
          )}

          <Card>
            <CardTitle>Why a 3D game?</CardTitle>
            <p className="mt-2 text-sm text-slate-300">
              The pipeline is spatial: a request crosses a boundary, hits a cache tier, returns a payload. Walking
              the path once in 3D makes the Chapter 6 decision tree muscle memory — the same stations, in order,
              appear as the mutation-flow figure in the main book.
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Accessibility: the full game is playable from the DOM controls (this panel) — the canvas is decorative
              visualization {reducedMotion ? 'and motion is minimized per your system preference.' : 'with orbit controls.'}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
