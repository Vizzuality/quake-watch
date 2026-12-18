import path from 'node:path';

import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { defineConfig } from 'vitest/config';

import { paraglideOptions } from './paraglide.config.ts';

export default defineConfig({
  plugins: [paraglideVitePlugin(paraglideOptions)],
  define: { __PUBLIC_SITE_URL__: JSON.stringify('') },
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
    setupFiles: ['./src/test/setup-network.ts'],
    unstubGlobals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov'],
      reportsDirectory: 'coverage',
      include: ['src/lib/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/test/**'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
