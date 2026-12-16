import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  envDir: false,
  envPrefix: [],
  server: { fs: { allow: [resolve(import.meta.dirname), resolve(import.meta.dirname, '../examples/exam-delta')] } },
  test: {
    include: ['src/exam-delta/tests/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    clearMocks: true,
    restoreMocks: true,
    unstubGlobals: true,
  },
});
