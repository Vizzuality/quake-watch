import path from 'node:path';

import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

import { paraglideOptions } from './paraglide.config.ts';

export default defineConfig({
  server: { port: 3000 },
  define: { __PUBLIC_SITE_URL__: JSON.stringify(process.env.PUBLIC_SITE_URL ?? '') },
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  optimizeDeps: { exclude: ['@resvg/resvg-js'] },
  build: {
    modulePreload: {
      // WebKit caches a failed <link rel=modulepreload> across reloads: https://bugs.webkit.org/show_bug.cgi?id=270357
      resolveDependencies: (url, deps) => deps.filter((dep) => dep !== url),
    },
  },
  plugins: [
    paraglideVitePlugin(paraglideOptions),
    tailwindcss(),
    tanstackStart(),
    nitro({
      compatibilityDate: '2026-10-08',
      preset: process.env.NITRO_PRESET,
      compressPublicAssets: { gzip: true, brotli: true },
    }),
    // react's vite plugin must come after start's vite plugin
    viteReact(),
  ],
});
