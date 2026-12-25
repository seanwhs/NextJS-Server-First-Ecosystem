#!/usr/bin/env node
// Post-build: GitHub Pages project sites serve 404.html for unknown paths, so a
// copy of the SPA entry point makes client-side deep links (e.g. /read/book/ch01)
// resolve. Run automatically after `vite build` (npm run postbuild).
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const dist = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', 'dist');
const source = path.join(dist, 'index.html');
const target = path.join(dist, '404.html');

if (!fs.existsSync(source)) {
  console.error('postbuild: dist/index.html not found — run vite build first.');
  process.exit(1);
}
fs.copyFileSync(source, target);

// Embedded-app entry with an extension that both GitHub Pages and local static
// servers (incl. `serve -s` with cleanUrls) serve verbatim: .html URLs get
// clean-URL redirects under serve, .htm does not.
const sandboxIndex = path.join(dist, 'app', 'index.html');
if (fs.existsSync(sandboxIndex)) {
  fs.copyFileSync(sandboxIndex, path.join(dist, 'app', 'sandbox.htm'));
  console.log('postbuild: copied dist/app/index.html → dist/app/sandbox.htm');
} else {
  console.warn('postbuild: website/public/app bundle missing — run the sandbox build first.');
}
console.log('postbuild: copied dist/index.html → dist/404.html');
