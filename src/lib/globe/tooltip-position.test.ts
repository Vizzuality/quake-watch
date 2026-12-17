import { describe, expect, it } from 'vitest';

import { getPhoneLayout } from '@/lib/layout/phone';
import { getPhoneZoomButtonsBox } from '@/lib/layout/phone-detail';

import { type QuakeTooltipVariant, getTooltipPosition } from './tooltip-position';

const SIZES = { full: { width: 248, height: 180 }, compact: { width: 260, height: 56 } } as const;
const SIDE_CONTAINERS = [
  { width: 720, height: 450 },
  { width: 620, height: 465 },
  { width: 844, height: 390 },
];

function getHoverBox(
  container: { width: number; height: number },
  anchor: { x: number; y: number },
  variant: QuakeTooltipVariant = 'full',
) {
  const layout = getPhoneLayout(container.width, container.height);
  const size = SIZES[variant];
  const { x, y } = getTooltipPosition({
    anchor,
    size,
    variant,
    container,
    isPinned: false,
    isPhone: true,
    globeY: layout.globe.cy,
  });
  return { left: x, top: y, right: x + size.width, bottom: y + size.height };
}

describe.each(SIDE_CONTAINERS)(
  'hover tooltip beside the side sheet at $width×$height',
  (container) => {
    const layout = getPhoneLayout(container.width, container.height);
    const { cx, cy, radius } = layout.globe;
    const anchors = [-0.9, -0.5, 0, 0.5, 0.9].flatMap((dx) =>
      [-0.9, -0.5, 0, 0.5, 0.9].map((dy) => ({ x: cx + dx * radius, y: cy + dy * radius })),
    );

    it.each(['full', 'compact'] as const)(
      'keeps the %s card on the map and off the zoom buttons',
      (variant) => {
        const buttons = getPhoneZoomButtonsBox(layout, variant === 'compact');
        for (const anchor of anchors) {
          const box = getHoverBox(container, anchor, variant);
          expect(box.left).toBeGreaterThanOrEqual(0);
          expect(box.right).toBeLessThanOrEqual(layout.mapWidth);
          expect(box.top).toBeGreaterThanOrEqual(layout.headerBottom);
          expect(box.bottom).toBeLessThanOrEqual(container.height);
          const isOverButtons =
            box.right > buttons.left && box.top < buttons.bottom && box.bottom > buttons.top;
          expect(isOverButtons).toBe(false);
        }
      },
    );
  },
);

describe('getTooltipPosition on desktop', () => {
  it('opens to the right of the quake and flips left at the edge', () => {
    const placement = {
      size: SIZES.full,
      variant: 'full',
      container: { width: 1440, height: 900 },
      isPinned: false,
      isPhone: false,
      globeY: 450,
    } as const;

    expect(getTooltipPosition({ ...placement, anchor: { x: 700, y: 400 } })).toEqual({
      x: 726,
      y: 346,
    });
    expect(getTooltipPosition({ ...placement, anchor: { x: 1300, y: 400 } })).toEqual({
      x: 1026,
      y: 346,
    });
  });
});
