type Box = { left: number; top: number; right: number; bottom: number };
type TextBox = { text: string; element: Element; box: Box };

const MIN_VISIBLE_PX = 2;
const LEADING_TRIM = 0.15;

function getIntersection(a: Box, b: Box): Box {
  return {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
}

function isVisibleBox({ left, top, right, bottom }: Box, minPx: number): boolean {
  return right - left > minPx && bottom - top > minPx;
}

function getClippedBox(rect: DOMRect, element: Element): Box {
  let box: Box = getIntersection(rect, {
    left: 0,
    top: 0,
    right: window.innerWidth,
    bottom: window.innerHeight,
  });
  for (let node: Element | null = element; node; node = node.parentElement) {
    const { overflowX, overflowY, clipPath } = getComputedStyle(node);
    if (overflowX === 'visible' && overflowY === 'visible' && clipPath === 'none') continue;
    box = getIntersection(box, node.getBoundingClientRect());
  }
  return box;
}

function getTextBoxes(): TextBox[] {
  const boxes: TextBox[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const element = node.parentElement;
    const text = node.textContent?.trim() ?? '';
    if (!element || text === '' || element.matches('[data-halo]')) continue;
    if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      const box = getClippedBox(rect, element);
      if (!isVisibleBox(box, MIN_VISIBLE_PX)) continue;
      const trim = rect.height * LEADING_TRIM;
      boxes.push({
        text,
        element,
        box: { ...box, top: box.top + trim, bottom: box.bottom - trim },
      });
    }
  }
  return boxes;
}

export function getTextOverlaps(): string[] {
  const boxes = getTextBoxes();
  return boxes.flatMap((a, index) =>
    boxes
      .slice(index + 1)
      .filter((b) => a.element !== b.element && isVisibleBox(getIntersection(a.box, b.box), 1))
      .map((b) => `${a.text} × ${b.text}`),
  );
}
