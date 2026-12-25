import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base — the bundle must resolve under any GitHub Pages subpath
// (deployed at <base>/app/ inside the portal).
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { fs: { allow: ['..'] } },
  build: {
    outDir: '../../website/public/app',
    emptyOutDir: true,
  },
});
