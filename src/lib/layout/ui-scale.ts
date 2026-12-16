const BASE_FONT_PX = 16;

let cached: { width: number; height: number; scale: number } | null = null;

function getRootFontPx(): number {
  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
}

export function getUiScale(): number {
  if (typeof document === 'undefined') return 1;
  const { innerWidth: width, innerHeight: height } = window;
  if (cached?.width !== width || cached.height !== height) {
    cached = { width, height, scale: getRootFontPx() / BASE_FONT_PX };
  }
  return cached.scale;
}

export function getScaledPx(units: number): number {
  return units * getUiScale();
}

export function getRem(units: number): string {
  return `${units / BASE_FONT_PX}rem`;
}
