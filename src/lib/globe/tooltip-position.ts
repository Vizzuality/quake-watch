import { type PhoneLayout, getPhoneLayout } from '@/lib/layout/phone';
import { getPhoneZoomButtonsBox } from '@/lib/layout/phone-detail';

export type QuakeTooltipVariant = 'full' | 'compact';
export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
type Band = { top: number; bottom: number };

type TooltipPlacement = {
  anchor: Point;
  size: Size;
  variant: QuakeTooltipVariant;
  container: Size;
  isPinned: boolean;
  isPhone: boolean;
  globeY: number;
};

const ANCHOR_GAP_PX = 26;
const EDGE_PX = 16;
const RISE_PX: Record<QuakeTooltipVariant, number> = { full: 54, compact: 26 };
const CARD = {
  edgePx: 12,
  chromeGapPx: 8,
  pointGapPx: 12,
  belowPx: 22,
  abovePx: 214,
} as const;

function getClampedToEdges(value: number, size: number, containerSize: number): number {
  return Math.max(EDGE_PX, Math.min(value, containerSize - EDGE_PX - size));
}

function getDesktopHoverPosition({ anchor, size, variant, container }: TooltipPlacement): Point {
  const right = anchor.x + ANCHOR_GAP_PX;
  const fitsRight = right + size.width <= container.width - EDGE_PX;
  const left = fitsRight ? right : anchor.x - ANCHOR_GAP_PX - size.width;
  return {
    x: getClampedToEdges(left, size.width, container.width),
    y: getClampedToEdges(anchor.y - RISE_PX[variant], size.height, container.height),
  };
}

function getPhoneBand(layout: PhoneLayout, isDetail: boolean, { width, height }: Size): Band {
  const mapBottom = isDetail ? layout.detailMapBottom : layout.homeMapBottom;
  const top = layout.headerBottom + CARD.chromeGapPx;
  const bottom = mapBottom - CARD.chromeGapPx;
  const buttons = getPhoneZoomButtonsBox(layout, isDetail);
  const fitsBeside = CARD.edgePx + width <= buttons.left - CARD.chromeGapPx;
  const belowButtons = buttons.bottom + CARD.chromeGapPx;
  if (fitsBeside || belowButtons + height > bottom) return { top, bottom };
  return { top: belowButtons, bottom };
}

function getPhoneRightLimit(
  layout: PhoneLayout,
  isDetail: boolean,
  top: number,
  { width, height }: Size,
): number {
  const mapLimit = layout.mapWidth - CARD.edgePx;
  const buttons = getPhoneZoomButtonsBox(layout, isDetail);
  const isBesideButtons =
    top < buttons.bottom + CARD.chromeGapPx && top + height > buttons.top - CARD.chromeGapPx;
  const buttonsLimit = buttons.left - CARD.chromeGapPx;
  if (!isBesideButtons || buttonsLimit < CARD.edgePx + width) return mapLimit;
  return Math.min(mapLimit, buttonsLimit);
}

function getPhoneSidePosition(
  { anchor, size, variant }: TooltipPlacement,
  layout: PhoneLayout,
): Point | null {
  const isDetail = variant === 'compact';
  const band = getPhoneBand(layout, isDetail, size);
  const y = Math.max(band.top, Math.min(anchor.y - RISE_PX[variant], band.bottom - size.height));
  const rightLimit = getPhoneRightLimit(layout, isDetail, y, size);
  const right = anchor.x + ANCHOR_GAP_PX;
  if (right + size.width <= rightLimit) return { x: right, y };
  const left = Math.min(anchor.x - ANCHOR_GAP_PX, rightLimit) - size.width;
  return left >= CARD.edgePx ? { x: left, y } : null;
}

function getBelowTop(y: number, height: number, band: Band): number | null {
  const top = Math.min(Math.max(y + CARD.belowPx, band.top), band.bottom - height);
  return top >= y + CARD.pointGapPx ? top : null;
}

function getAboveTop(y: number, height: number, band: Band): number | null {
  const preferred = Math.min(y - CARD.abovePx, y - CARD.pointGapPx - height);
  const top = Math.max(preferred, band.top);
  return top + height <= y - CARD.pointGapPx ? top : null;
}

function getFallbackTop(y: number, height: number, band: Band): number {
  return band.bottom - y >= y - band.top ? band.bottom - height : band.top;
}

function getCardTop(y: number, height: number, globeY: number, band: Band): number {
  const below = getBelowTop(y, height, band);
  const above = getAboveTop(y, height, band);
  const [first, second] = y < globeY ? [below, above] : [above, below];
  return first ?? second ?? getFallbackTop(y, height, band);
}

function getCardLeft(x: number, width: number, rightLimit: number): number {
  return Math.max(CARD.edgePx, Math.min(x - width / 2, rightLimit - width));
}

function getCardPosition(
  { anchor, size, variant, container, globeY }: TooltipPlacement,
  layout: PhoneLayout | null,
): Point {
  if (!layout) {
    const band = { top: CARD.edgePx, bottom: container.height - CARD.edgePx };
    return {
      x: getCardLeft(anchor.x, size.width, container.width - CARD.edgePx),
      y: getCardTop(anchor.y, size.height, globeY, band),
    };
  }
  const isDetail = variant === 'compact';
  const y = getCardTop(anchor.y, size.height, globeY, getPhoneBand(layout, isDetail, size));
  const rightLimit = getPhoneRightLimit(layout, isDetail, y, size);
  return { x: getCardLeft(anchor.x, size.width, rightLimit), y };
}

export function getTooltipPosition(placement: TooltipPlacement): Point {
  const { container, isPinned, isPhone } = placement;
  const layout = isPhone ? getPhoneLayout(container.width, container.height) : null;
  if (isPinned) return getCardPosition(placement, layout);
  if (!layout) return getDesktopHoverPosition(placement);
  return getPhoneSidePosition(placement, layout) ?? getCardPosition(placement, layout);
}
