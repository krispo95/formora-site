import { describe, expect, it } from 'vitest';
import { cardSize } from '../../src/lib/export/comparison-card';

describe('cardSize', () => {
  it('keeps a 4:5 frame while the rows fit in it', () => {
    for (const rows of [0, 1, 4, 8, 10]) expect(cardSize(rows)).toEqual({ width: 1080, height: 1350 });
  });
  it('grows instead of squeezing rows when all twelve sites are on it', () => {
    expect(cardSize(12).height).toBeGreaterThan(1350);
  });
});
