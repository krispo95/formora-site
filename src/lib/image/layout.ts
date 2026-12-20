/**
 * Geometry of the before-and-after image: where each photo panel sits on
 * the canvas, and where a photo lands inside its panel. Pure numbers, no
 * DOM, so it can be tested and so the preview and the export cannot
 * disagree.
 */

export type Layout = 'side' | 'stacked';

export interface Format {
  id: string;
  label: string;
  width: number;
  height: number;
  /**
   * Space kept clear at the top and bottom. Stories and Reels draw the
   * account name and the reply bar over roughly the top and bottom 250 px
   * of a 1080×1920 frame, so labels and the mark stay out of it.
   */
  safeTop: number;
  safeBottom: number;
}

export const FORMATS: readonly Format[] = [
  { id: '1080x1350', label: 'Portrait post 4:5 (1080×1350)', width: 1080, height: 1350, safeTop: 56, safeBottom: 96 },
  { id: '1080x1080', label: 'Square post 1:1 (1080×1080)', width: 1080, height: 1080, safeTop: 56, safeBottom: 96 },
  { id: '1080x1920', label: 'Story 9:16 (1080×1920)', width: 1080, height: 1920, safeTop: 250, safeBottom: 320 },
];

export interface Rect { x: number; y: number; w: number; h: number }

export const SIDE_MARGIN = 48;
export const GAP = 16;

/** The two photo panels, first (before) then second (after). */
export function panels(format: Format, layout: Layout): [Rect, Rect] {
  const x = SIDE_MARGIN;
  const y = format.safeTop;
  const w = format.width - 2 * SIDE_MARGIN;
  const h = format.height - format.safeTop - format.safeBottom;
  if (layout === 'side') {
    const pw = (w - GAP) / 2;
    return [{ x, y, w: pw, h }, { x: x + pw + GAP, y, w: pw, h }];
  }
  const ph = (h - GAP) / 2;
  return [{ x, y, w, h: ph }, { x, y: y + ph + GAP, w, h: ph }];
}

/**
 * How a photo is placed in a panel.
 * - `zoom` 1 fills the panel exactly ("cover"); larger zooms in.
 * - `panX`/`panY` run from −1 to 1: how far the photo is shifted towards
 *   one edge of the room it has to move, 0 being centred.
 */
export interface Placement { zoom: number; panX: number; panY: number }

export const DEFAULT_PLACEMENT: Placement = { zoom: 1, panX: 0, panY: 0 };
export const MAX_ZOOM = 3;

export function clampPlacement(p: Placement): Placement {
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0));
  return { zoom: clamp(p.zoom, 1, MAX_ZOOM), panX: clamp(p.panX, -1, 1), panY: clamp(p.panY, -1, 1) };
}

/**
 * The rectangle to draw the photo into. The photo always covers the whole
 * panel — panning can show any part of it but never an empty edge — and
 * its proportions are never changed.
 */
export function placePhoto(imageW: number, imageH: number, panel: Rect, placement: Placement): Rect {
  const p = clampPlacement(placement);
  const cover = Math.max(panel.w / imageW, panel.h / imageH);
  const w = imageW * cover * p.zoom;
  const h = imageH * cover * p.zoom;
  const roomX = (w - panel.w) / 2;
  const roomY = (h - panel.h) / 2;
  return {
    x: panel.x + (panel.w - w) / 2 + p.panX * roomX,
    y: panel.y + (panel.h - h) / 2 + p.panY * roomY,
    w,
    h,
  };
}

/**
 * Turns a drag of (dx, dy) canvas pixels into a new placement: the photo
 * follows the finger, stopping at its edges.
 */
export function dragPlacement(imageW: number, imageH: number, panel: Rect, placement: Placement, dx: number, dy: number): Placement {
  const p = clampPlacement(placement);
  const cover = Math.max(panel.w / imageW, panel.h / imageH);
  const roomX = (imageW * cover * p.zoom - panel.w) / 2;
  const roomY = (imageH * cover * p.zoom - panel.h) / 2;
  return clampPlacement({
    zoom: p.zoom,
    panX: roomX > 0 ? p.panX + dx / roomX : 0,
    panY: roomY > 0 ? p.panY + dy / roomY : 0,
  });
}

/** Which panel a canvas point falls in, if any. */
export function hitPanel(rects: readonly Rect[], x: number, y: number): number {
  return rects.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}

/**
 * The largest size a decoded photo is kept at. Twice the widest panel at
 * the deepest zoom is more detail than any export can show; a 48-megapixel
 * original kept whole would take ~190 MB of memory, which iOS Safari does
 * not have to give.
 */
export const MAX_KEPT_SIDE = 2600;

export function keptSize(width: number, height: number, maxSide = MAX_KEPT_SIDE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxSide) return { width, height };
  const k = maxSide / longest;
  return { width: Math.round(width * k), height: Math.round(height * k) };
}
