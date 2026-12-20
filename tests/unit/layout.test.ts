import { describe, expect, it } from 'vitest';
import { FORMATS, clampPlacement, dragPlacement, hitPanel, keptSize, panels, placePhoto } from '../../src/lib/image/layout';

const story = FORMATS.find((f) => f.id === '1080x1920')!;
const post = FORMATS.find((f) => f.id === '1080x1350')!;

describe('before-and-after layout', () => {
  it('keeps both panels the same size and inside the safe area', () => {
    for (const format of FORMATS) {
      for (const layout of ['side', 'stacked'] as const) {
        const [a, b] = panels(format, layout);
        expect(a.w).toBeCloseTo(b.w);
        expect(a.h).toBeCloseTo(b.h);
        expect(a.y).toBeGreaterThanOrEqual(format.safeTop);
        expect(Math.max(a.y + a.h, b.y + b.h)).toBeLessThanOrEqual(format.height - format.safeBottom + 0.001);
      }
    }
  });

  it('keeps story content out of the top and bottom 250 px', () => {
    const [a, b] = panels(story, 'stacked');
    expect(a.y).toBeGreaterThanOrEqual(250);
    expect(b.y + b.h).toBeLessThanOrEqual(1920 - 250);
  });

  it('always covers the panel, at any pan', () => {
    const panel = panels(post, 'side')[0];
    for (const [w, h] of [[3000, 4000], [4000, 3000], [500, 500]] as const) {
      for (const pan of [-1, 0, 1]) {
        const r = placePhoto(w, h, panel, { zoom: 1, panX: pan, panY: pan });
        expect(r.x).toBeLessThanOrEqual(panel.x + 1e-6);
        expect(r.y).toBeLessThanOrEqual(panel.y + 1e-6);
        expect(r.x + r.w).toBeGreaterThanOrEqual(panel.x + panel.w - 1e-6);
        expect(r.y + r.h).toBeGreaterThanOrEqual(panel.y + panel.h - 1e-6);
        // Proportions untouched.
        expect(r.w / r.h).toBeCloseTo(w / h, 9);
      }
    }
  });

  it('clamps zoom and pan', () => {
    expect(clampPlacement({ zoom: 0.2, panX: 5, panY: Number.NaN })).toEqual({ zoom: 1, panX: 1, panY: 0 });
  });

  it('follows a drag and stops at the edge', () => {
    const panel = panels(post, 'side')[0];
    const moved = dragPlacement(3000, 3000, panel, { zoom: 1, panX: 0, panY: 0 }, 10_000, 0);
    expect(moved.panX).toBe(1);
  });

  it('finds the panel under a point', () => {
    const rects = panels(post, 'side');
    expect(hitPanel(rects, rects[1].x + 5, rects[1].y + 5)).toBe(1);
    expect(hitPanel(rects, 1, 1)).toBe(-1);
  });

  it('shrinks huge photos and leaves small ones', () => {
    expect(keptSize(8064, 6048)).toEqual({ width: 2600, height: 1950 });
    expect(keptSize(1200, 1600)).toEqual({ width: 1200, height: 1600 });
  });
});
