import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { existsSync, renameSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { defineConfig } from 'vite';

function standaloneIndexEntry(): Plugin {
  let config: ResolvedConfig | null = null;
  return {
    name: 'exam-delta-standalone-entry',
    configResolved(resolved) {
      config = resolved;
    },
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (request.url === '/' || request.url === '/index.html') {
          request.url = '/delta.html';
        }
        next();
      });
    },
    writeBundle() {
      if (!config) return;
      const outDir = resolve(config.root, config.build.outDir);
      const source = join(outDir, 'delta.html');
      const target = join(outDir, 'index.html');
      if (existsSync(source)) {
        renameSync(source, target);
      }
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  envDir: false,
  envPrefix: [],
  plugins: [react(), tailwindcss(), standaloneIndexEntry()],
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    fs: { allow: [resolve(import.meta.dirname), resolve(import.meta.dirname, '../examples/exam-delta')] },
  },
  preview: {
    host: '127.0.0.1',
    port: 4175,
    strictPort: true,
  },
  build: {
    outDir: 'dist-delta',
    emptyOutDir: true,
    rolldownOptions: {
      input: resolve(import.meta.dirname, 'delta.html'),
    },
  },
});
