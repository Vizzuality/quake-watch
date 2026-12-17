import '@/styles.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import EarthquakePanel from '@/containers/earthquake-panel/earthquake-panel';
import { Header } from '@/containers/header/header';
import { HomeSheet } from '@/containers/home-sheet/home-sheet';
import { Timeline } from '@/containers/timeline/timeline';
import { EARTHQUAKE_SEARCH_ROUTE } from '@/lib/earthquakes/search-schema';
import { PHONE_QUERY, isPhoneViewport } from '@/lib/layout/phone';
import { CRUST_CELL_COUNT, getCrustLayersBuffer } from '@/lib/section/crust-layers';
import { getSlabGridsBuffer } from '@/lib/section/slab-depth';
import { TERRARIUM_TILE_URL, TILE_SIZE } from '@/lib/section/terrarium';
import { getEmscFeature, getFeatureCollection } from '@/test/fixtures/earthquakes';
import { getTextOverlaps } from '@/test/get-text-overlaps';
import { setViewport } from '@/test/set-viewport';
import { stubFetch } from '@/test/stub-fetch';

const QUAKE = 'emsc:20261029_0000123';
const CRUST_BYTES = getCrustLayersBuffer(
  Array.from({ length: CRUST_CELL_COUNT }, () => ({
    sedimentsKm: 1,
    upperKm: 6,
    middleKm: 6,
    lowerKm: 7,
  })),
);
const SLAB_BYTES = getSlabGridsBuffer([
  { west: 0, south: 0, step: 1, columns: 2, rows: 2, depthsKm: [10, 60, 10, 60] },
]);
const VIEWPORTS = [
  [390, 844, 20],
  [844, 390, 20],
  [1024, 768, 26.4],
  [1440, 900, 32],
] as const;

const BROWSER_FONT_SIZES = [20, 32];

function getBrowserFontPx(): number | undefined {
  return BROWSER_FONT_SIZES.find(
    (px) => window.matchMedia(`(width: ${window.innerWidth / px}rem)`).matches,
  );
}

async function renderHome(initialEntry: string) {
  const tile = new OffscreenCanvas(TILE_SIZE, TILE_SIZE);
  const context = tile.getContext('2d');
  if (!context) throw new Error('No canvas');
  context.fillStyle = 'rgb(120 48 0)';
  context.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  const tileBlob = await tile.convertToBlob({ type: 'image/png' });
  const routedFetch = stubFetch([
    {
      match: (url) => url.href.startsWith(TERRARIUM_TILE_URL),
      respond: () => new Response(tileBlob),
    },
    { match: (url) => url.pathname.includes('crust1'), respond: () => new Response(CRUST_BYTES) },
    { match: (url) => url.pathname.includes('slab2'), respond: () => new Response(SLAB_BYTES) },
    {
      match: () => true,
      respond: () =>
        Response.json(
          getFeatureCollection([
            getEmscFeature({
              id: '20261029_0000123',
              time: '2026-10-29T21:48:00.000Z',
              mag: 6.2,
              depth: 143,
              lat: -15.5,
              lon: 167.5,
              region: 'WESTERN INDIAN-ANTARCTIC RIDGE',
            }),
            getEmscFeature({ id: 'near', mag: 4.3, depth: 40, lat: -15.6, lon: 167 }),
          ]),
        ),
    },
  ]);
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    routedFetch(typeof input === 'string' ? new URL(input, location.href) : input, init),
  );
  const rootRoute = createRootRoute({ component: Outlet });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    ...EARTHQUAKE_SEARCH_ROUTE,
    component: () => {
      const { quake } = indexRoute.useSearch();
      return (
        <>
          <Header />
          <main className="relative min-h-dvh overflow-hidden">
            <Timeline />
            <HomeSheet />
            {quake && <EarthquakePanel quake={quake} />}
          </main>
        </>
      );
    },
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });
  await router.load();
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe.each(VIEWPORTS)('a larger browser font size at %ix%i', (width, height, maxFontPx) => {
  afterEach(async () => {
    vi.useRealTimers();
    await setViewport(1280, 800);
  });

  it('scales the root font, capped to what the screen fits', async () => {
    await setViewport(width, height);
    const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const browserFontPx = getBrowserFontPx() ?? 0;
    expect(root).toBeCloseTo(Math.min(browserFontPx, maxFontPx), 1);
  });

  it('agrees on the phone breakpoint in CSS and JS', async () => {
    await setViewport(width, height);
    expect(isPhoneViewport(width, height)).toBe(window.matchMedia(PHONE_QUERY).matches);
  });

  it.each([
    ['home', '/', 'summary-count'],
    ['detail', `/?quake=${QUAKE}`, 'depth-scale'],
    ['section', `/?quake=${QUAKE}&view=section`, 'section-figure'],
  ])('keeps the %s text apart and inside the screen', async (_view, entry, testId) => {
    await setViewport(width, height);
    const screen = await renderHome(entry);
    await expect.element(screen.getByTestId(testId).first()).toBeInTheDocument();
    await document.fonts.ready;

    await expect.poll(getTextOverlaps).toEqual([]);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
  });

  it.each([0, 6, 12, 18])('keeps the ring labels off other text at %i:05 UTC', async (hour) => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 11, 18, hour, 5) });
    await setViewport(width, height);
    const screen = await renderHome('/');
    await expect.element(screen.getByTestId('time-ring-labels')).toBeInTheDocument();
    await document.fonts.ready;

    await expect.poll(getTextOverlaps).toEqual([]);
  });
});
