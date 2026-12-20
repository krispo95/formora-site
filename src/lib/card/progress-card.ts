import { formatDate, formatSpan, daysBetween, type CalendarDate } from '../dates';
import { formatChange } from '../format';
import { THEMES, SANS, SERIF, drawSignature, fitText, roundRect, type Theme } from '../export/canvas';
import type { Format } from '../image/layout';
import { fromCanonical, roundForDisplay, unitLabel, type Quantity, type UnitSystem } from '../units';

/**
 * The progress card (T15): a picture of numbers the person typed in, and
 * nothing else. Every figure on it is either typed or the difference of two
 * typed values — no estimates, no calories, no praise.
 */

export type CardMetric =
  | { kind: 'change'; label: string; quantity: Quantity; start: number; end: number }
  | { kind: 'count'; label: string; value: number; caption: string };

export interface CardData {
  title: string;
  from: CalendarDate | null;
  to: CalendarDate | null;
  units: UnitSystem;
  /** Already filtered to what the person chose to show. */
  metrics: readonly CardMetric[];
  note: string;
  isSample: boolean;
}

export interface CardStyle {
  format: Format;
  themeId: string;
  signature: boolean;
}

export const TITLE_MAX = 40;
export const NOTE_MAX = 140;
export const MAX_METRICS = 6;

const SIDE = 64;

/**
 * Wraps text to lines no wider than `width` in the current font. A single
 * word wider than the line is broken by characters, so nothing runs off.
 */
export function wrapLines(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  const pushWord = (word: string) => {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= width) { line = next; return; }
    if (line) lines.push(line);
    line = '';
    if (ctx.measureText(word).width <= width) { line = word; return; }
    let piece = '';
    for (const ch of word) {
      if (ctx.measureText(piece + ch).width > width && piece) { lines.push(piece); piece = ch; } else piece += ch;
    }
    line = piece;
  };
  for (const word of text.trim().split(/\s+/).filter(Boolean)) pushWord(word);
  if (line) lines.push(line);
  return lines;
}

/**
 * The largest size from `size` down to `min` at which `text` wraps into at
 * most `maxLines`; at `min` it takes however many lines it needs, so text is
 * never cut — the input limits keep that within the card.
 */
export function fitBlock(ctx: CanvasRenderingContext2D, text: string, width: number, font: (s: number) => string, size: number, min: number, maxLines: number): { lines: string[]; size: number } {
  for (let s = size; s >= min; s -= 2) {
    ctx.font = font(s);
    const lines = wrapLines(ctx, text, width);
    if (lines.length <= maxLines) return { lines, size: s };
  }
  ctx.font = font(min);
  return { lines: wrapLines(ctx, text, width), size: min };
}

function metricText(m: CardMetric, units: UnitSystem): { big: string; small: string } {
  if (m.kind === 'count') return { big: m.value.toLocaleString('en-US'), small: m.caption };
  const unit = unitLabel(m.quantity, units);
  const a = roundForDisplay(fromCanonical(m.start, m.quantity, units));
  const b = roundForDisplay(fromCanonical(m.end, m.quantity, units));
  return { big: `${formatChange(fromCanonical(m.end - m.start, m.quantity, units))} ${unit}`, small: `${a} → ${b} ${unit}` };
}

export function drawProgressCard(ctx: CanvasRenderingContext2D, data: CardData, style: CardStyle): void {
  const theme: Theme = THEMES.find((t) => t.id === style.themeId) ?? THEMES[0]!;
  const { width, height, safeTop, safeBottom } = style.format;
  const inner = width - 2 * SIDE;
  ctx.save();
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // Title, up to two lines, then the period.
  let y = safeTop + 40;
  const title = fitBlock(ctx, data.title || 'My progress', inner, (s) => `400 ${s}px ${SERIF}`, 76, 48, 2);
  ctx.fillStyle = theme.ink;
  ctx.font = `400 ${title.size}px ${SERIF}`;
  for (const line of title.lines) { y += title.size * 1.08; ctx.fillText(line, SIDE, y); }
  const period = data.from && data.to
    ? `${formatDate(data.from)} – ${formatDate(data.to)} · ${formatSpan(daysBetween(data.from, data.to) + 1)}`
    : data.from ? `From ${formatDate(data.from)}` : data.to ? `Until ${formatDate(data.to)}` : null;
  if (period) {
    y += 52;
    ctx.font = `500 32px ${SANS}`;
    ctx.fillStyle = theme.soft;
    ctx.fillText(period, SIDE, y);
  }
  if (data.isSample) {
    y += 44;
    ctx.font = `700 26px ${SANS}`;
    ctx.fillStyle = theme.accent;
    ctx.fillText('SAMPLE NUMBERS', SIDE, y);
  }

  // The note sits at the bottom, above the mark; the tiles share what is left.
  const footer = height - safeBottom;
  let noteTop = footer;
  let note: { lines: string[]; size: number } | null = null;
  if (data.note.trim()) {
    note = fitBlock(ctx, data.note, inner, (s) => `italic 400 ${s}px ${SERIF}`, 44, 28, 3);
    noteTop = footer - note.lines.length * note.size * 1.25 - 24;
  }

  const metrics = data.metrics.slice(0, MAX_METRICS);
  const gap = 20;
  const top = y + 48;
  const room = noteTop - top - 24;
  if (metrics.length > 0 && room > 0) {
    // Two columns read best; when that leaves the tiles too short for three
    // lines of text (a square card with a long note), a third column buys height.
    const tileHeight = (cols: number) => {
      const rows = Math.ceil(metrics.length / cols);
      return Math.min(240, (room - gap * (rows - 1)) / rows);
    };
    let cols = metrics.length === 1 ? 1 : 2;
    if (cols === 2 && metrics.length > 4 && tileHeight(2) < 170) cols = 3;
    const tileH = tileHeight(cols);
    const tileW = (inner - gap * (cols - 1)) / cols;
    const k = Math.max(0.55, Math.min(1, tileH / 220));
    const pad = Math.round(30 * k);
    metrics.forEach((m, i) => {
      const x = SIDE + (i % cols) * (tileW + gap);
      const ty = top + Math.floor(i / cols) * (tileH + gap);
      ctx.fillStyle = theme.panel;
      roundRect(ctx, x, ty, tileW, tileH, 32);
      ctx.fill();
      const { big, small } = metricText(m, data.units);
      const textW = tileW - 2 * pad;
      const label = fitText(ctx, m.label, textW, (s) => `600 ${s}px ${SANS}`, Math.round(28 * k), 14);
      const bigFit = fitText(ctx, big, textW, (s) => `600 ${s}px ${SANS}`, Math.round(62 * k), 24);
      const smallFit = fitText(ctx, small, textW, (s) => `500 ${s}px ${SANS}`, Math.round(25 * k), 13);
      // Label on top, the before → after line at the bottom, the change centred between them.
      const labelBase = ty + pad + label.size * 0.8;
      const smallBase = ty + tileH - pad;
      const bigBase = (labelBase + smallBase - smallFit.size) / 2 + bigFit.size * 0.36;
      ctx.fillStyle = theme.soft;
      ctx.font = `600 ${label.size}px ${SANS}`;
      ctx.fillText(label.text, x + pad, labelBase);
      ctx.fillStyle = theme.ink;
      ctx.font = `600 ${bigFit.size}px ${SANS}`;
      ctx.fillText(bigFit.text, x + pad, bigBase);
      ctx.fillStyle = theme.soft;
      ctx.font = `500 ${smallFit.size}px ${SANS}`;
      ctx.fillText(smallFit.text, x + pad, smallBase);
    });
  }

  if (note) {
    ctx.fillStyle = theme.ink;
    ctx.font = `italic 400 ${note.size}px ${SERIF}`;
    note.lines.forEach((line, i) => ctx.fillText(line, SIDE, noteTop + 24 + (i + 0.85) * note!.size * 1.25));
  }
  if (style.signature) drawSignature(ctx, theme, width - SIDE, height - safeBottom + 56);
  ctx.restore();
}
