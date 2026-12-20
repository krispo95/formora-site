import { stripBlob } from './strip-metadata';

/**
 * Shared drawing for every image the tools export. The preview on screen
 * and the file are drawn by the same function at the same size, so what is
 * downloaded is what was shown.
 */

export interface Theme {
  id: string;
  name: string;
  background: string;
  ink: string;
  soft: string;
  accent: string;
  panel: string;
}

/** Drawn from the app's palette; none of them depends on the page's dark mode. */
export const THEMES: readonly Theme[] = [
  { id: 'lavender', name: 'Lavender', background: '#e9e6f4', ink: '#16141f', soft: 'rgba(22,20,31,.62)', accent: '#6b45e0', panel: 'rgba(255,255,255,.86)' },
  { id: 'night', name: 'Night', background: '#120d24', ink: '#ecebf2', soft: 'rgba(236,235,242,.66)', accent: '#a78bfa', panel: 'rgba(33,28,56,.92)' },
  { id: 'paper', name: 'Paper', background: '#f7f4ee', ink: '#1d1b17', soft: 'rgba(29,27,23,.6)', accent: '#179562', panel: '#ffffff' },
  { id: 'sage', name: 'Sage', background: '#e4efe8', ink: '#14231b', soft: 'rgba(20,35,27,.62)', accent: '#127a50', panel: 'rgba(255,255,255,.88)' },
];

export const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'ui-serif, "New York", "Iowan Old Style", Georgia, "Times New Roman", serif';

export function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');
  return { canvas, ctx };
}

/**
 * Encodes a canvas. A canvas never holds the source photo's EXIF — no GPS,
 * no camera, no original timestamp — and the little that Safari's encoder
 * adds of its own is stripped too.
 */
export async function canvasToBlob(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg', quality = 0.92): Promise<Blob> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode_failed'))), type, quality);
  });
  return stripBlob(blob);
}

/** Releases a canvas's backing memory; iOS Safari caps the total across a page. */
export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Shrinks text until it fits `maxWidth`, down to `minSize`, then cuts it
 * with an ellipsis. A long label must never run off the image.
 */
export function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, font: (size: number) => string, size: number, minSize: number): { text: string; size: number } {
  let current = size;
  ctx.font = font(current);
  while (ctx.measureText(text).width > maxWidth && current > minSize) {
    current -= 1;
    ctx.font = font(current);
  }
  if (ctx.measureText(text).width <= maxWidth) return { text, size: current };
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return { text: `${cut.trimEnd()}…`, size: current };
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** The small "Formora" mark in a corner — optional on every export. */
export function drawSignature(ctx: CanvasRenderingContext2D, theme: Theme, x: number, y: number, align: CanvasTextAlign = 'right'): void {
  ctx.save();
  ctx.font = `300 30px ${SERIF}`;
  ctx.fillStyle = theme.soft;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = '4px';
  ctx.fillText('Formora', x, y);
  ctx.restore();
}
