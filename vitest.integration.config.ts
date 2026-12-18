import path from 'node:path';

import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import viteReact from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { configDefaults, defineConfig } from 'vitest/config';

import { paraglideOptions } from './paraglide.config.ts';

const LARGE_TEXT_TESTS = 'src/**/*.large-text.integration.test.tsx';
const contextOptions = { timezoneId: 'UTC', locale: 'en-US' };

function getLargeTextInstance(fontPx: number) {
  return {
    browser: 'chromium' as const,
    name: `chromium-font-${fontPx}`,
    include: [LARGE_TEXT_TESTS],
    viewport: { width: 1280, height: 800 },
    provider: playwright({
      contextOptions,
      launchOptions: { args: [`--blink-settings=defaultFontSize=${fontPx}`] },
    }),
  };
}

export default defineConfig({
  plugins: [paraglideVitePlugin(paraglideOptions), tailwindcss(), viteReact()],
  optimizeDeps: { exclude: ['@tanstack/react-start/server'] },
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  test: {
    include: ['src/**/*.integration.test.tsx'],
    setupFiles: ['./src/test/setup-network.ts', './src/test/setup-integration.ts'],
    unstubGlobals: true,
    testTimeout: 15_000,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({ contextOptions }),
      instances: [
        {
          browser: 'chromium',
          exclude: [...configDefaults.exclude, LARGE_TEXT_TESTS],
          viewport: { width: 1280, height: 800 },
        },
        getLargeTextInstance(20),
        getLargeTextInstance(32),
      ],
    },
  },
});
