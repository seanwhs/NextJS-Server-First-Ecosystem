// Pure simulation logic for the 3D Cache Mission — deliberately framework-free
// so it is unit-testable (sim smoke test) and reusable outside the canvas.
export type Station = {
  id: string;
  name: string;
  position: [number, number, number];
  color: string;
  question: {
    prompt: string;
    options: string[];
    correct: number;
    teaching: string;
  };
};

export const STATIONS: Station[] = [
  {
    id: 'router',
    name: 'Router & Prefetch',
    position: [-6, 0, 0],
    color: '#37dcf2',
    question: {
      prompt: 'A link to /events/some-event is prefetched. Next.js 16 downloads the shared layout…',
      options: ['once for all 50 event links', 'once per link, 50 times', 'never — layouts always re-render'],
      correct: 0,
      teaching: 'Layout deduplication: 50 links sharing a layout download it once, and incremental prefetching fetches only what is missing.',
    },
  },
  {
    id: 'proxy',
    name: 'proxy.ts Boundary',
    position: [-2, 0, 2],
    color: '#ffb86b',
    question: {
      prompt: 'A session-less request hits /organizer. Who decides what happens?',
      options: ['the client component that hides the button', 'proxy.ts — redirect to /sign-in before any route renders', 'the database, via a row-level check only'],
      correct: 1,
      teaching: 'Coarse gatekeeping lives at the network boundary (Node.js runtime); fine-grained row-level authorization still runs inside every action.',
    },
  },
  {
    id: 'rsc',
    name: 'Server Components',
    position: [2, 0, -2],
    color: '#93e0cf',
    question: {
      prompt: 'listPublishedEvents carries \u2018use cache\u2019 + cacheLife(\u2018minutes\u2019). Second request…',
      options: ['re-runs the query per request', 'serves the cached entry until the \u2018minutes\u2019 profile expires or a tag invalidates it', 'errors — caching is not allowed on queries'],
      correct: 1,
      teaching: 'Uncached is the default; \u2018use cache\u2019 opts a function in, with the compiler generating the key from its arguments.',
    },
  },
  {
    id: 'mutation',
    name: 'Mutation & Surgery',
    position: [6, 0, 0],
    color: '#c4b5fd',
    question: {
      prompt: 'registerForEvent just wrote a registration. The user must see their new seat count NOW. Which API?',
      options: ['revalidateTag(\u2018events\u2019, \u2018max\u2019)', 'updateTag(\u2018events\u2019) — read-your-writes in the same request', 'refresh() — refetches uncached reads'],
      correct: 1,
      teaching: 'updateTag is the Actions-only read-your-writes surgery; revalidateTag trades staleness tolerance; refresh() only re-runs uncached reads.',
    },
  },
];

export type SimState = {
  stationIndex: number;
  score: number;
  streak: number;
  answered: boolean;
  chosen: number | null;
  finished: boolean;
};

export function initialSimState(): SimState {
  return { stationIndex: 0, score: 0, streak: 0, answered: false, chosen: null, finished: false };
}

export function answerQuestion(state: SimState, choice: number): SimState {
  const station = STATIONS[state.stationIndex];
  const correct = choice === station.question.correct;
  return {
    ...state,
    answered: true,
    chosen: choice,
    score: state.score + (correct ? 100 + state.streak * 20 : 0),
    streak: correct ? state.streak + 1 : 0,
  };
}

export function advanceStation(state: SimState): SimState {
  const next = state.stationIndex + 1;
  return { ...state, stationIndex: next, answered: false, chosen: null, finished: next >= STATIONS.length };
}

export function simSummary(state: SimState): string {
  const max = STATIONS.length * 100;
  const pct = Math.round((state.score / max) * 100);
  if (pct === 100) return 'Perfect run — every layer served the right answer. Ship it.';
  if (pct >= 60) return 'Solid run — review the teaching lines for the stations you missed.';
  return 'Rerun the mission: the caching model is muscle memory the cohort exam expects.';
}
