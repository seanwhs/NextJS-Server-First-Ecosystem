// Diagram renderer — FOSS pipeline (Playwright + CSS). Generates PNG figures for the
// book, workbook and slide deck. Run: NODE_PATH=/usr/local/lib/node_modules node render_diagrams.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT = '/home/z/my-project/repo/website/public/content/assets';
fs.mkdirSync(OUT, { recursive: true });

const BASE_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background:#F8FAFC; font-family:'DejaVu Sans','Noto Sans',Arial,sans-serif; color:#1F2937; }
  .canvas { background:#F8FAFC; padding:30px 34px; }
  .title { font-size:30px; font-weight:700; color:#0F172A; margin-bottom:6px; }
  .subtitle { font-size:19px; color:#475569; margin-bottom:22px; }
  .phase { border:2px solid #7C93B5; border-radius:12px; padding:18px 22px 20px; margin:0 0 0 0; }
  .phase-head { display:flex; align-items:baseline; gap:14px; margin-bottom:12px; }
  .phase-num { font-size:15px; font-weight:700; color:#FFFFFF; background:#64748B; border-radius:8px; padding:3px 12px; letter-spacing:1px; }
  .phase-title { font-size:24px; font-weight:700; color:#1E293B; }
  .phase-note { font-size:17px; color:#64748B; margin-left:auto; text-align:right; }
  .nodes { display:flex; gap:14px; flex-wrap:wrap; }
  .node { flex:1 1 0; background:#FFFFFF; border:2px solid #94A3B8; border-radius:10px; padding:12px 14px; min-width:170px; }
  .node.accent { border-color:#2563EB; }
  .node h4 { font-size:19px; font-weight:700; color:#0F172A; margin-bottom:6px; }
  .node p { font-size:16px; line-height:1.45; color:#475569; }
  .node code { font-family:'DejaVu Sans Mono',monospace; font-size:15px; color:#1D4ED8; background:#EFF6FF; padding:1px 5px; border-radius:4px; }
  .arrow { width:0; height:0; margin:10px auto; border-left:16px solid transparent; border-right:16px solid transparent; border-top:18px solid #64748B; }
  .arrow-label { text-align:center; font-size:15px; color:#64748B; margin:-6px 0 8px; }
  .caption { margin-top:20px; font-size:16px; color:#64748B; border-top:1px solid #CBD5E1; padding-top:10px; }
  .chip { display:inline-block; font-size:16px; font-weight:600; color:#334155; background:#E2E8F0; border-radius:999px; padding:4px 14px; margin-right:8px; }
`;

const wrap = (body, width) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${BASE_CSS}</style></head><body><div class="canvas" style="width:${width}px">${body}</div></body></html>`;

const DIAGRAMS = [
  {
    name: 'd1-render-spectrum', width: 1180,
    html: `
      <div class="title">The Rendering Spectrum: a Dial, Not a Switch</div>
      <div class="subtitle">Every route in DevFlow Events lands somewhere between "precomputed once" and "computed for you, right now"</div>
      <div style="display:flex; gap:16px; align-items:stretch;">
        <div class="node" style="border-color:#0F766E;"><h4>Static</h4><p>Rendered at build time, served from CDN cache. The cheapest request is the one the server never executes.</p></div>
        <div class="node" style="border-color:#2563EB;"><h4>Partial Prerender</h4><p>A static shell streams instantly; dynamic holes inside <code>&lt;Suspense&gt;</code> fill in per request. Default with Cache Components.</p></div>
        <div class="node" style="border-color:#B45309;"><h4>Dynamic</h4><p>Rendered on every request. Freshness has a price; use it when output truly depends on the request.</p></div>
        <div class="node" style="border-color:#7C3AED;"><h4>Client-rendered island</h4><p>Interactive subtree ships JavaScript and hydrates. Cost lives in the browser; keep islands small.</p></div>
      </div>
      <div style="margin-top:22px; height:10px; border-radius:6px; background:linear-gradient(90deg,#0F766E,#2563EB 40%,#B45309 70%,#7C3AED);"></div>
      <div style="display:flex; justify-content:space-between; font-size:16px; color:#475569; margin-top:6px;">
        <span>More precomputation &middot; lower marginal cost</span><span>More per-request work &middot; more browser JavaScript</span>
      </div>
      <div class="caption">Figure &mdash; illustrative model of where Next.js 16 rendering strategies sit. Cost statements are qualitative, not benchmarks.</div>`
  },
  {
    name: 'd2-request-lifecycle', width: 1150,
    html: `
      <div class="title">One Request Through a Server-First App</div>
      <div class="subtitle">DevFlow Events, from tap to interactive &mdash; the four phases every request crosses</div>
      <div class="phase" style="background:#EDF2F8;">
        <div class="phase-head"><span class="phase-num">PHASE 1</span><span class="phase-title">Browser</span><span class="phase-note">navigation or prefetch hit</span></div>
        <div class="nodes">
          <div class="node"><h4>Router cache</h4><p>Prefetched RSC payload may answer instantly; layout dedup keeps transfers small.</p></div>
          <div class="node"><h4>Request</h4><p>Cache miss goes to the network: <code>GET /events/devops-days-2026</code>.</p></div>
        </div>
      </div>
      <div class="arrow"></div><div class="arrow-label">misses the cache &rarr; crosses the network boundary</div>
      <div class="phase" style="background:#E4EBF4;">
        <div class="phase-head"><span class="phase-num">PHASE 2</span><span class="phase-title">Network boundary &mdash; proxy.ts</span><span class="phase-note">Node.js runtime, one file</span></div>
        <div class="nodes">
          <div class="node"><h4>Gatekeeping</h4><p>Auth checks, redirects, rewrites. Hidden UI is not authorization &mdash; the boundary decides.</p></div>
          <div class="node"><h4>Headers &amp; policy</h4><p>Security headers, request logging, feature routing.</p></div>
        </div>
      </div>
      <div class="arrow"></div><div class="arrow-label">allowed &rarr; enters the render tree</div>
      <div class="phase" style="background:#DBE5F0;">
        <div class="phase-head"><span class="phase-num">PHASE 3</span><span class="phase-title">Server render &mdash; React Server Components</span><span class="phase-note">direct data access, no self-API</span></div>
        <div class="nodes">
          <div class="node"><h4>Layout tree</h4><p>Root layout merges segment layouts; unchanged shells are reused, not re-rendered.</p></div>
          <div class="node accent"><h4>Data + cache</h4><p>Repository query; <code>use cache</code> entries hit Cache Components; misses compute and store.</p></div>
          <div class="node"><h4>Suspense split</h4><p>Static shell resolves fast; slow holes stream inside boundaries.</p></div>
        </div>
      </div>
      <div class="arrow"></div><div class="arrow-label">shell first, holes later</div>
      <div class="phase" style="background:#D2DEEB;">
        <div class="phase-head"><span class="phase-num">PHASE 4</span><span class="phase-title">Delivery &amp; hydration</span><span class="phase-note">the browser earns each byte</span></div>
        <div class="nodes">
          <div class="node"><h4>Streamed HTML + RSC payload</h4><p>Shell paints immediately; streamed slots fill as they resolve.</p></div>
          <div class="node"><h4>Selective hydration</h4><p>Only islands marked <code>'use client'</code> download JS and attach event handlers.</p></div>
        </div>
      </div>
      <div class="caption">Figure &mdash; the server-first pipeline. Phase 3 is where the application lives; the browser hydrates only what it truly owns.</div>`
  },
  {
    name: 'd3-route-tree', width: 1180,
    html: `
      <div class="title">DevFlow Events: Route Tree and URL Map</div>
      <div class="subtitle">Folders are routes; layout files are architectural boundaries</div>
      <div style="display:flex; gap:20px;">
        <div style="flex:1.1; background:#FFFFFF; border:2px solid #94A3B8; border-radius:12px; padding:16px 20px;">
          <div style="font-size:15px;font-weight:700;color:#FFFFFF;background:#64748B;display:inline-block;border-radius:6px;padding:2px 10px;margin-bottom:12px;">app/</div>
          <div style="font-family:'DejaVu Sans Mono',monospace; font-size:17px; line-height:1.75; color:#334155;">
            <div><span style="color:#B45309;">layout.tsx</span> <span style="color:#64748B;">&mdash; root shell: header, footer, fonts</span></div>
            <div><span style="color:#B45309;">page.tsx</span> <span style="color:#64748B;">&mdash; /</span> &nbsp;home &middot; featured events</div>
            <div><span style="color:#1D4ED8;">events/</span></div>
            <div style="padding-left:26px;"><span style="color:#B45309;">page.tsx</span> <span style="color:#64748B;">&mdash; /events</span> &nbsp;catalog + filters</div>
            <div style="padding-left:26px;"><span style="color:#B45309;">loading.tsx</span> <span style="color:#64748B;">&mdash; segment skeleton</span></div>
            <div style="padding-left:26px;"><span style="color:#1D4ED8;">[slug]/</span></div>
            <div style="padding-left:52px;"><span style="color:#B45309;">page.tsx</span> <span style="color:#64748B;">&mdash; /events/:slug</span> &nbsp;detail</div>
            <div style="padding-left:52px;"><span style="color:#B45309;">error.tsx</span> &nbsp;<span style="color:#64748B;">not-found.tsx</span></div>
            <div style="padding-left:52px;"><span style="color:#7C3AED;">RegistrationForm.tsx</span> <span style="color:#64748B;">&mdash; 'use client' island</span></div>
            <div><span style="color:#1D4ED8;">organizer/</span></div>
            <div style="padding-left:26px;"><span style="color:#B45309;">layout.tsx</span> + <span style="color:#B45309;">page.tsx</span> <span style="color:#64748B;">&mdash; /organizer console</span></div>
            <div><span style="color:#1D4ED8;">api/events/</span></div>
            <div style="padding-left:26px;"><span style="color:#B45309;">route.ts</span> <span style="color:#64748B;">&mdash; REST read endpoint</span></div>
          </div>
        </div>
        <div style="flex:1; display:flex; flex-direction:column; gap:14px;">
          <div class="node" style="flex:0 0 auto;"><h4>proxy.ts</h4><p>Lives beside <code>app/</code>. Runs on the Node.js runtime before any route: auth gate for <code>/organizer</code>, security headers.</p></div>
          <div class="node" style="flex:0 0 auto;"><h4>Dynamic segment</h4><p><code>events/[slug]/page.tsx</code> &mdash; <code>await params</code>; one file serves every event URL.</p></div>
          <div class="node" style="flex:0 0 auto;"><h4>Structural states</h4><p><code>loading.tsx</code>, <code>error.tsx</code>, <code>not-found.tsx</code> are files, not props &mdash; resilience is part of the tree.</p></div>
        </div>
      </div>
      <div class="caption">Figure &mdash; DevFlow Events routing map (App Router, Next.js 16). Every URL above is served by exactly one file.</div>`
  },
  {
    name: 'd4-app-architecture', width: 1150,
    html: `
      <div class="title">DevFlow Events: Server-First Architecture</div>
      <div class="subtitle">Four layers, one dependency direction &mdash; UI depends on actions, actions depend on the domain, the domain owns the data</div>
      <div class="phase" style="background:#EDF2F8;">
        <div class="phase-head"><span class="phase-num">LAYER 1</span><span class="phase-title">UI &mdash; React tree</span><span class="phase-note">mostly Server Components</span></div>
        <div class="nodes">
          <div class="node"><h4>Server Components</h4><p>Pages, cards, lists. Read the repository directly &mdash; no fetch of their own API.</p></div>
          <div class="node" style="border-color:#7C3AED;"><h4>Client islands</h4><p><code>'use client'</code>: <code>Filters.tsx</code>, <code>RegistrationForm.tsx</code>. Only islands ship JavaScript.</p></div>
        </div>
      </div>
      <div class="arrow"></div>
      <div class="phase" style="background:#E4EBF4;">
        <div class="phase-head"><span class="phase-num">LAYER 2</span><span class="phase-title">Boundary &mdash; actions and handlers</span><span class="phase-note">the only write path</span></div>
        <div class="nodes">
          <div class="node accent"><h4>Server Actions</h4><p><code>app/actions.ts</code> &mdash; <code>'use server'</code>; <code>registerForEvent()</code>, <code>createEvent()</code>.</p></div>
          <div class="node"><h4>Route Handlers</h4><p><code>app/api/events/route.ts</code> &mdash; read-only JSON for integrations.</p></div>
        </div>
      </div>
      <div class="arrow"></div>
      <div class="phase" style="background:#DBE5F0;">
        <div class="phase-head"><span class="phase-num">LAYER 3</span><span class="phase-title">Domain &mdash; lib/events</span><span class="phase-note">framework-free and fully testable</span></div>
        <div class="nodes">
          <div class="node"><h4>Zod schemas</h4><p><code>EventSchema</code>, <code>RegistrationSchema</code> &mdash; one validation authority.</p></div>
          <div class="node"><h4>Repository interface</h4><p><code>EventsRepo</code>: <code>listPublished()</code>, <code>getBySlug()</code>, <code>register()</code>&hellip;</p></div>
        </div>
      </div>
      <div class="arrow"></div>
      <div class="phase" style="background:#D2DEEB;">
        <div class="phase-head"><span class="phase-num">LAYER 4</span><span class="phase-title">Data &mdash; swappable repositories</span><span class="phase-note">same interface, two engines</span></div>
        <div class="nodes">
          <div class="node"><h4>MemoryRepo</h4><p>Seeded in-memory store. Default for tests, demos, and the client-side sandbox.</p></div>
          <div class="node"><h4>PostgresRepo</h4><p>Selected by <code>DATABASE_URL</code>. Production engine behind the identical interface.</p></div>
        </div>
      </div>
      <div class="caption">Figure &mdash; the arrow only points downward. No component talks to a database, and no action renders UI.</div>`
  },
  {
    name: 'd5-cache-tiers', width: 1180,
    html: `
      <div class="title">Cache Components: The Mental Model</div>
      <div class="subtitle">Uncached code runs per request by default; caching is an explicit opt-in with keys, lifetimes, and tags</div>
      <div style="display:flex; gap:18px;">
        <div class="node" style="flex:1; border-color:#B45309;">
          <h4>Uncached &mdash; the default</h4>
          <p>Any code without <code>'use cache'</code> executes at request time. Reads <code>await params</code>, cookies, headers &mdash; fully dynamic, zero staleness surprises.</p>
        </div>
        <div class="node" style="flex:1.4; border-color:#2563EB;">
          <h4>Cached entry &mdash; <code>'use cache'</code></h4>
          <p><b>Key</b> &mdash; the compiler generates it from arguments and closure values.<br>
             <b>Lifetime</b> &mdash; <code>cacheLife('hours')</code> sets stale / revalidate / expire behaviour.<br>
             <b>Tags</b> &mdash; <code>cacheTag('events')</code> marks the entry for targeted invalidation.</p>
        </div>
      </div>
      <div class="arrow"></div><div class="arrow-label">a mutation lands &mdash; choose the right surgery</div>
      <div style="display:flex; gap:16px;">
        <div class="node" style="border-color:#0F766E;"><h4>updateTag('events')</h4><p>Server Actions only. Read-your-writes: expire and refetch inside the same request, so the user sees their change immediately.</p></div>
        <div class="node" style="border-color:#2563EB;"><h4>revalidateTag('events', 'max')</h4><p>Serve the stale copy instantly, refresh in the background. Good for tolerating eventual consistency.</p></div>
        <div class="node" style="border-color:#7C3AED;"><h4>refresh()</h4><p>Server Actions only. Refetches <i>uncached</i> data only; cached shells stay fast.</p></div>
      </div>
      <div class="caption">Figure &mdash; Cache Components in Next.js 16: <code>cacheComponents: true</code> enables the model; <code>use cache</code>, <code>cacheLife()</code>, and <code>cacheTag()</code> come from <code>next/cache</code>.</div>`
  },
  {
    name: 'd6-mutation-flow', width: 1050,
    html: `
      <div class="title">The Mutation Path: Form to Fresh UI</div>
      <div class="subtitle">One write path, validated once, with cache surgery at the end</div>
      <div class="phase" style="background:#EDF2F8;">
        <div class="phase-head"><span class="phase-num">STEP 1</span><span class="phase-title">Form</span><span class="phase-note">web-native first</span></div>
        <div class="nodes"><div class="node"><h4>&lt;form action={registerForEvent}&gt;</h4><p>Works before hydration &mdash; progressive enhancement, not an add-on.</p></div></div>
      </div>
      <div class="arrow"></div>
      <div class="phase" style="background:#E4EBF4;">
        <div class="phase-head"><span class="phase-num">STEP 2</span><span class="phase-title">Server Action &mdash; 'use server'</span><span class="phase-note">never a security boundary</span></div>
        <div class="nodes">
          <div class="node accent"><h4>Zod parse</h4><p><code>RegistrationSchema.safeParse()</code> &mdash; invalid input returns field errors via <code>useActionState</code>.</p></div>
          <div class="node"><h4>Authorization</h4><p>Re-check role and capacity on the server. The client never decides.</p></div>
        </div>
      </div>
      <div class="arrow"></div>
      <div class="phase" style="background:#DBE5F0;">
        <div class="phase-head"><span class="phase-num">STEP 3</span><span class="phase-title">Repository write</span><span class="phase-note">transaction + idempotency</span></div>
        <div class="nodes"><div class="node"><h4>repo.register(eventId, attendee)</h4><p>Guarded write: capacity checked inside the transaction; duplicate registrations are idempotent.</p></div></div>
      </div>
      <div class="arrow"></div>
      <div class="phase" style="background:#D2DEEB;">
        <div class="phase-head"><span class="phase-num">STEP 4</span><span class="phase-title">Cache surgery &amp; UI outcome</span><span class="phase-note">the mutation owns its invalidation</span></div>
        <div class="nodes">
          <div class="node" style="border-color:#0F766E;"><h4>updateTag('events')</h4><p>Read-your-writes refresh of tagged entries.</p></div>
          <div class="node"><h4>redirect() / success state</h4><p>Navigate to the confirmation or render the inline result.</p></div>
        </div>
      </div>
      <div class="caption">Figure &mdash; the pitfall this path prevents: writing to the database and forgetting the cache (Pitfall Trap PT-3).</div>`
  },
  {
    name: 'd7-state-classification', width: 1180,
    html: `
      <div class="title">Four Kinds of State &mdash; Who Owns the Truth?</div>
      <div class="subtitle">Classify state first; the storage mechanism follows from ownership</div>
      <div style="display:flex; gap:16px; flex-wrap:wrap;">
        <div class="node" style="flex:1 1 44%; border-color:#2563EB;"><h4>1 &middot; Server state</h4><p><b>Truth:</b> the database. <b>Example:</b> events, registrations.<br><b>Rule:</b> read it in a Server Component; never mirror it into <code>useState</code>.</p></div>
        <div class="node" style="flex:1 1 44%; border-color:#0F766E;"><h4>2 &middot; URL state</h4><p><b>Truth:</b> the address bar. <b>Example:</b> <code>?category=workshop&amp;city=Singapore</code>.<br><b>Rule:</b> filters, tabs, pagination. Shareable, restorable, server-readable.</p></div>
        <div class="node" style="flex:1 1 44%; border-color:#7C3AED;"><h4>3 &middot; Local UI state</h4><p><b>Truth:</b> this component, right now. <b>Example:</b> open accordion, focused input.<br><b>Rule:</b> <code>useState</code> is fine &mdash; inside the smallest island.</p></div>
        <div class="node" style="flex:1 1 44%; border-color:#B45309;"><h4>4 &middot; Persistent client state</h4><p><b>Truth:</b> this device only. <b>Example:</b> theme, draft text, the portal's mastery tracker.<br><b>Rule:</b> <code>localStorage</code> / IndexedDB; exportable, never authoritative.</p></div>
      </div>
      <div class="caption">Figure &mdash; the misclassification bug is the most common state bug: putting server truth (1) into component memory (3) and wondering why two tabs disagree.</div>`
  },
  {
    name: 'd8-deploy-topology', width: 1180,
    html: `
      <div class="title">Two Deployments, One Repository</div>
      <div class="subtitle">The learning portal ships static to GitHub Pages; the reference app ships as a Node service</div>
      <div style="display:flex; gap:20px;">
        <div class="phase" style="flex:1; background:#EDF2F8;">
          <div class="phase-head"><span class="phase-num">A</span><span class="phase-title">Learning portal &mdash; static</span></div>
          <div class="nodes" style="flex-direction:column;">
            <div class="node"><h4>git push &rarr; GitHub Actions</h4><p><code>npm ci</code>, build with <code>VITE_BASE=/&lt;repo&gt;/</code>, copy <code>dist/index.html</code> to <code>404.html</code>.</p></div>
            <div class="node"><h4>GitHub Pages</h4><p>Static CDN. The <code>/app</code> sandbox bundle runs 100% client-side; content, bank and downloads ship as files.</p></div>
          </div>
        </div>
        <div class="phase" style="flex:1; background:#DBE5F0;">
          <div class="phase-head"><span class="phase-num">B</span><span class="phase-title">DevFlow Events &mdash; server</span></div>
          <div class="nodes" style="flex-direction:column;">
            <div class="node"><h4>next build (Turbopack)</h4><p>CI runs typecheck, tests, then builds the Next.js 16 application.</p></div>
            <div class="node"><h4>Node runtime + Postgres</h4><p>Container or managed platform; <code>proxy.ts</code> guards the boundary; <code>DATABASE_URL</code> selects PostgresRepo.</p></div>
          </div>
        </div>
      </div>
      <div class="caption">Figure &mdash; deployment topology. The embedded <code>/app</code> view on Pages is the sandbox adapter of the same DevFlow Events domain, not a separate product.</div>`
  },
];

const browser = await chromium.launch();
for (const d of DIAGRAMS) {
  const page = await browser.newPage({ viewport: { width: d.width, height: 900 }, deviceScaleFactor: 2 });
  await page.setContent(wrap(d.html, d.width), { waitUntil: 'networkidle' });
  const h = await page.evaluate(() => document.body.scrollHeight);
  await page.setViewportSize({ width: d.width, height: h + 10 });
  await page.screenshot({ path: path.join(OUT, `${d.name}.png`), clip: { x: 0, y: 0, width: d.width, height: h + 4 } });
  const kb = (fs.statSync(path.join(OUT, `${d.name}.png`)).size / 1024).toFixed(0);
  console.log(`${d.name}.png  ${d.width}x${h + 4}  ${kb}KB`);
  await page.close();
}
await browser.close();
console.log('diagrams done');
