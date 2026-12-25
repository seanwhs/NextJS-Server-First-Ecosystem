> **Status:** Completed: part-00-introduction | **Active:** part-01-scaffold | **Next:** part-02-routing

# Part 1 — Scaffold: Create the Project and Read the Build

> **Prerequisites:** part-00 workspace green · **Build time:** ~20 minutes

**The Target.** A fresh Next.js 16 application named `devflow-events`, TypeScript-first, Tailwind v4, booting under Turbopack — plus the ability to *read* the build output rather than stare at it.

**The Concept.** `create-next-app` in Next.js 16 ships a simplified flow with the App Router, TypeScript, Tailwind, and ESLint wired by default. The scaffold encodes conventions you will rely on for nine more parts, so the real work of this part is learning to read three files: `package.json` (the toolchain contract), `next.config.ts` (framework behaviour), and the `app/` tree (routing).

**The Implementation.**

1. Scaffold (skip the boilerplate page — we rebuild the shell in Part 2):

```bash
npx create-next-app@latest devflow-events --ts --app --tailwind --eslint --src-dir=false --import-alias "@/*"
cd devflow-events
```

2. Pin the toolchain in `package.json` to the versions this series teaches against:

```json
{
  "name": "devflow-events",
  "private": true,
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build --turbopack",
    "start": "next start",
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "next": "^16.0.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "zod": "^4.0.0"
  },
  "devDependencies": {
    "typescript": "^5.9.0",
    "@types/node": "^22",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "vitest": "^3.0.0"
  }
}
```

Then `npm ci` to regenerate the lockfile against the pinned range.

3. Create `next.config.ts` — empty behaviour for now, one switch you will flip in Part 6:

```ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // cacheComponents: true,   ← Part 6 enables Cache Components
};

export default nextConfig;
```

4. Replace `app/page.tsx` with a minimal home placeholder (Part 2 rebuilds it properly):

```tsx
export default function Home() {
  return <main className="p-8"><h1 className="text-2xl font-bold">DevFlow Events</h1></main>;
}
```

5. Commit: `part-01: scaffold devflow-events on next 16`.

**The Verification.**

1. `npm run dev` prints `▲ Next.js 16 (Turbopack)` — the bundler claim is visible, not assumed.
2. `npm run typecheck` passes — the TS contract is green before any feature code.
3. `curl -s http://localhost:3000 | grep "DevFlow Events"` returns the placeholder — the server renders without a browser.
4. Edit `app/page.tsx` (change the heading) and save: the browser updates in well under a second — Turbopack Fast Refresh, the "up to 10× faster" claim, now personally verified.

> **Pitfall preview (PT-0):** if you previously created this project with an older template, check for a leftover `middleware.ts` at the root. In Next.js 16 it is deprecated and — worse — a *second* interceptor that competes with the `proxy.ts` you build in Part 2. One boundary file, always.
