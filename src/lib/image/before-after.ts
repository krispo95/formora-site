import { THEMES, SANS, drawSignature, fitText, type Theme } from '../export/canvas';
import { panels, placePhoto, type Format, type Layout, type Placement, type Rect } from './layout';

export interface PhotoSlot {
  image: CanvasImageSource & { width: number; height: number } | null;
  placement: Placement;
  /** Main caption: "Before", a date, or the person's own words. Empty for none. */
  label: string;
  /** Optional second line, e.g. "Waist 80 cm". */
  note: string;
}

export interface Composition {
  format: Format;
  layout: Layout;
  themeId: string;
  signature: boolean;
  slots: [PhotoSlot, PhotoSlot];
}

export function themeOf(id: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]!;
}

function clipRounded(ctx: CanvasRenderingContext2D, r: Rect, radius: number): void {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, radius);
  ctx.clip();
}

function drawEmpty(ctx: CanvasRenderingContext2D, theme: Theme, r: Rect, index: number): void {
  ctx.fillStyle = theme.panel;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = theme.soft;
  ctx.font = `500 32px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(index === 0 ? 'First photo' : 'Second photo', r.x + r.w / 2, r.y + r.h / 2);
}

function drawCaption(ctx: CanvasRenderingContext2D, slot: PhotoSlot, r: Rect): void {
  const label = slot.label.trim();
  const note = slot.note.trim();
  if (!label && !note) return;
  const pad = 18;
  const maxW = r.w - 2 * pad - 28;
  const big = label ? fitText(ctx, label, maxW, (s) => `600 ${s}px ${SANS}`, 38, 22) : null;
  const small = note ? fitText(ctx, note, maxW, (s) => `500 ${s}px ${SANS}`, 28, 18) : null;
  ctx.font = big ? `600 ${big.size}px ${SANS}` : '';
  const wBig = big ? ctx.measureText(big.text).width : 0;
  ctx.font = small ? `500 ${small.size}px ${SANS}` : '';
  const wSmall = small ? ctx.measureText(small.text).width : 0;
  const boxW = Math.max(wBig, wSmall) + 28;
  const boxH = (big ? big.size + 10 : 0) + (small ? small.size + 10 : 0) + 18;
  const x = r.x + pad;
  const y = r.y + r.h - pad - boxH;
  // A dark, translucent plate: readable over any photo, light or dark.
  ctx.fillStyle = 'rgba(16, 12, 30, .58)';
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  let ty = y + 12;
  if (big) {
    ctx.font = `600 ${big.size}px ${SANS}`;
    ctx.fillText(big.text, x + 14, ty);
    ty += big.size + 10;
  }
  if (small) {
    ctx.font = `500 ${small.size}px ${SANS}`;
    ctx.fillStyle = 'rgba(255,255,255,.86)';
    ctx.fillText(small.text, x + 14, ty);
  }
}

/** Draws the whole image. The preview and the export both come from here. */
export function drawComposition(ctx: CanvasRenderingContext2D, c: Composition): void {
  const theme = themeOf(c.themeId);
  const { width, height } = c.format;
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, width, height);
  const rects = panels(c.format, c.layout);
  rects.forEach((r, i) => {
    const slot = c.slots[i]!;
    ctx.save();
    clipRounded(ctx, r, 28);
    if (slot.image) {
      const d = placePhoto(slot.image.width, slot.image.height, r, slot.placement);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(slot.image, d.x, d.y, d.w, d.h);
    } else {
      drawEmpty(ctx, theme, r, i);
    }
    ctx.restore();
    ctx.save();
    drawCaption(ctx, slot, r);
    ctx.restore();
  });
  if (c.signature) {
    drawSignature(ctx, theme, width - 52, height - c.format.safeBottom + 44);
  }
  ctx.restore();
}

/** One photo alone, full frame — for the on-screen slider, never exported. */
export function drawSingle(ctx: CanvasRenderingContext2D, slot: PhotoSlot, width: number, height: number, themeId: string): void {
  const theme = themeOf(themeId);
  const r = { x: 0, y: 0, w: width, h: height };
  ctx.clearRect(0, 0, width, height);
  if (slot.image) {
    const d = placePhoto(slot.image.width, slot.image.height, r, slot.placement);
    ctx.drawImage(slot.image, d.x, d.y, d.w, d.h);
  } else {
    ctx.fillStyle = theme.panel;
    ctx.fillRect(0, 0, width, height);
  }
  drawCaption(ctx, slot, r);
}

/**
 * Abstract placeholder photos for "Use sample data": soft gradients and a
 * plainly written "Sample" — no body, no person, nobody's real photo.
 */
export function makeSamplePhoto(index: 0 | 1): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 900, 1200);
  g.addColorStop(0, index === 0 ? '#c9b8f5' : '#b9e2cf');
  g.addColorStop(1, index === 0 ? '#f3d1e4' : '#cfd9f7');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 900, 1200);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath();
  ctx.ellipse(450, 520, 230, 330, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(22,20,31,.55)';
  ctx.font = `600 64px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('Sample photo', 450, 1000);
  ctx.font = `500 44px ${SANS}`;
  ctx.fillText(index === 0 ? 'A' : 'B', 450, 1070);
  return canvas;
}
