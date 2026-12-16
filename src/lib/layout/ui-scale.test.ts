import { describe, expect, it } from 'vitest';

import { getRem, getScaledPx, getUiScale } from './ui-scale';

describe('ui scale', () => {
  it('is 1 without a document, so server output matches the 16 px design', () => {
    expect(getUiScale()).toBe(1);
    expect(getScaledPx(34)).toBe(34);
  });

  it('writes design pixels as rem', () => {
    expect(getRem(36)).toBe('2.25rem');
  });
});
