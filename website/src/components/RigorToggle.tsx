import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { RigorMode } from '../lib/md';

const KEY = 'dfx.rigor';
const RigorContext = createContext<{ mode: RigorMode; setMode: (m: RigorMode) => void }>({
  mode: 'analytical',
  setMode: () => {},
});

export function RigorProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<RigorMode>(() => {
    try {
      const stored = localStorage.getItem(KEY) as RigorMode | null;
      return stored === 'applied' || stored === 'analytical' || stored === 'deep' ? stored : 'analytical';
    } catch {
      return 'analytical';
    }
  });
  useEffect(() => {
    try { localStorage.setItem(KEY, mode); } catch { /* blocked storage */ }
  }, [mode]);
  return <RigorContext.Provider value={{ mode, setMode }}>{children}</RigorContext.Provider>;
}

export function useRigor() {
  return useContext(RigorContext);
}

const LABELS: Record<RigorMode, string> = {
  applied: 'Applied',
  analytical: 'Analytical',
  deep: 'Deep-Dive',
};

export function RigorToggle() {
  const { mode, setMode } = useRigor();
  return (
    <div className="flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900/70 p-1" role="group" aria-label="Reading depth">
      {(Object.keys(LABELS) as RigorMode[]).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => setMode(m)}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${mode === m ? 'bg-accent-deep text-white' : 'text-slate-300 hover:text-white'}`}
        >
          {LABELS[m]}
        </button>
      ))}
    </div>
  );
}
