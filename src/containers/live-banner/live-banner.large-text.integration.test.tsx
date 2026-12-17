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

import { LiveBanner } from '@/containers/live-banner/live-banner';
import { EARTHQUAKE_SEARCH_ROUTE } from '@/lib/earthquakes/search-schema';
import { isPhoneViewport } from '@/lib/layout/phone';
import { m } from '@/paraglide/messages';
import { overwriteGetLocale } from '@/paraglide/runtime';
import { getEmscFeature, getFeatureCollection } from '@/test/fixtures/earthquakes';
import { getTextOverlaps } from '@/test/get-text-overlaps';
import { setViewport } from '@/test/set-viewport';
import { stubFetch } from '@/test/stub-fetch';

const PLACE = 'Kamchatka Peninsula, Russia';
const CASES = (['en', 'es', 'pt'] as const).flatMap((locale) =>
  [
    [390, 844],
    [844, 390],
    [1024, 768],
  ].map(([width, height]) => ({ locale, width, height })),
);

async function renderArrival() {
  const features = [getEmscFeature({ id: 'old', mag: 5.5, depth: 10 })];
  stubFetch([
    { match: () => true, respond: () => Response.json(getFeatureCollection([...features])) },
  ]);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const rootRoute = createRootRoute({ component: Outlet });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    ...EARTHQUAKE_SEARCH_ROUTE,
    component: () => (
      <main className="relative h-dvh overflow-hidden">
        <LiveBanner />
      </main>
    ),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await router.load();
  const screen = await render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  await expect.poll(() => queryClient.getQueryCache().getAll()[0]?.state.status).toBe('success');
  features.push(getEmscFeature({ id: 'new', mag: 5.7, depth: 112, region: PLACE.toUpperCase() }));
  await queryClient.refetchQueries();
  return screen;
}

describe('live banner at a larger browser font size', () => {
  afterEach(async () => {
    overwriteGetLocale(() => 'en');
    vi.restoreAllMocks();
    await setViewport(1280, 800);
  });

  it.for(CASES)(
    'shows the whole arrival in $locale at $width×$height',
    async ({ locale, width, height }, { skip }) => {
      overwriteGetLocale(() => locale);
      await setViewport(width, height);
      skip(!isPhoneViewport(width, height), 'the banner only shows on the phone layout');
      const screen = await renderArrival();
      const place = screen.getByText(PLACE, { exact: true });
      await expect.element(place).toBeVisible();
      await document.fonts.ready;

      const element = place.element();
      const column = element.parentElement as HTMLElement;
      expect(element.scrollHeight).toBeLessThanOrEqual(element.clientHeight);
      expect(column.scrollWidth).toBeLessThanOrEqual(column.clientWidth);
      expect(getTextOverlaps()).toEqual([]);
      const flyTo = screen.getByRole('button', { name: m.live_banner_fly_to() });
      const { right } = flyTo.element().getBoundingClientRect();
      expect(right).toBeLessThanOrEqual(width);
    },
  );
});
