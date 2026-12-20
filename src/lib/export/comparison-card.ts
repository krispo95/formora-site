import type { Comparison, SiteComparison } from '../calculations/compare';
import { formatDate, formatSpan, type CalendarDate } from '../dates';
import { formatChange, formatPercent } from '../format';
import { fromCanonical, roundForDisplay, unitLabel, type UnitSystem } from '../units';
import { THEMES, SANS, SERIF, makeCanvas, canvasToBlob, drawSignature, fitText, releaseCanvas, roundRect } from './canvas';

export interface CardOptions {
  units: UnitSystem;
  earlier: CalendarDate | null;
  later: CalendarDate | null;
  isSample: boolean;
  themeId: string;
  /** Site ids left off the image. Unknown ids are ignored. */
  hidden: ReadonlySet<string>;
  showDates: boolean;
  showValues: boolean;
  showPercent: boolean;
  signature: boolean;
}

type Compared = Extract<SiteComparison, { status: 'compared' }>;

const WIDTH = 1080;
const TOP = 300;
const MIN_HEIGHT = 1350;
/** Room under the panel for the mark, and inside it for padding. */
const FOOT = 200;
const PAD = 40;

/**
 * A few rows are spread over the 4:5 frame instead of leaving its lower half
 * empty; many rows keep the compact height and the card grows instead.
 */
function rowHeight(rowCount: number): number {
  const fill = (MIN_HEIGHT - TOP - PAD - FOOT) / Math.max(1, rowCount);
  return Math.round(Math.min(130, Math.max(74, fill)));
}

export function cardRows(comparison: Comparison, options: Pick<CardOptions, 'hidden'>): Compared[] {
  return comparison.rows.filter((r): r is Compared => r.status === 'compared' && !options.hidden.has(r.site.id));
}

/** Grows with the number of rows, never shorter than a 4:5 post. */
export function cardSize(rowCount: number): { width: number; height: number } {
  return { width: WIDTH, height: Math.max(MIN_HEIGHT, TOP + PAD + rowCount * rowHeight(rowCount) + FOOT) };
}

/**
 * Draws the card onto a canvas already sized with `cardSize`. The on-screen
 * preview and the download both come from here, so they cannot drift apart.
 */
export function drawComparisonCard(ctx: CanvasRenderingContext2D, comparison: Comparison, options: CardOptions): void {
  const theme = THEMES.find((t) => t.id === options.themeId) ?? THEMES[0]!;
  const rows = cardRows(comparison, options);
  const { width, height } = cardSize(rows.length);
  const rowH = rowHeight(rows.length);
  // Taller rows get slightly larger type so the card does not look sparse.
  const k = Math.min(1.2, rowH / 74);
  const px = (n: number) => Math.round(n * k);

  ctx.save();
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = theme.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 64px ${SERIF}`;
  ctx.fillText('Measurement changes', 72, 150);

  const span = subtitle(comparison, options);
  if (span) {
    ctx.fillStyle = theme.soft;
    const fitted = fitText(ctx, span, width - 144, (s) => `500 ${s}px ${SANS}`, 32, 22);
    ctx.font = `500 ${fitted.size}px ${SANS}`;
    ctx.fillText(fitted.text, 72, 206);
  }
  if (options.isSample) {
    ctx.fillStyle = theme.accent;
    ctx.font = `700 26px ${SANS}`;
    ctx.fillText('SAMPLE DATA', 72, 250);
  }

  ctx.fillStyle = theme.panel;
  roundRect(ctx, 48, TOP, width - 96, rows.length * rowH + PAD, 36);
  ctx.fill();

  rows.forEach((row, i) => {
    const y = TOP + PAD / 2 + i * rowH + rowH / 2 + px(12);
    const unit = unitLabel(row.site.quantity, options.units);

    ctx.textAlign = 'left';
    ctx.fillStyle = theme.ink;
    const label = fitText(ctx, row.site.label, options.showValues ? 360 : 560, (s) => `500 ${s}px ${SANS}`, px(34), 24);
    ctx.font = `500 ${label.size}px ${SANS}`;
    ctx.fillText(label.text, 88, y);

    ctx.textAlign = 'right';
    if (options.showValues) {
      ctx.font = `400 ${px(30)}px ${SANS}`;
      ctx.fillStyle = theme.soft;
      const a = roundForDisplay(fromCanonical(row.earlier, row.site.quantity, options.units));
      const b = roundForDisplay(fromCanonical(row.later, row.site.quantity, options.units));
      ctx.fillText(`${a} → ${b} ${unit}`, 760, y);
    }

    const withPercent = options.showPercent && row.percent !== null;
    ctx.fillStyle = theme.ink;
    ctx.font = `600 ${px(32)}px ${SANS}`;
    ctx.fillText(`${formatChange(fromCanonical(row.change, row.site.quantity, options.units))} ${unit}`, 990, withPercent ? y - px(8) : y);
    if (withPercent) {
      ctx.font = `500 ${px(26)}px ${SANS}`;
      ctx.fillStyle = theme.soft;
      ctx.fillText(formatPercent(row.percent!), 990, y + px(26));
    }

    if (i < rows.length - 1) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = theme.ink;
      ctx.fillRect(88, TOP + PAD / 2 + (i + 1) * rowH, width - 176, 2);
      ctx.restore();
    }
  });

  if (options.signature) drawSignature(ctx, theme, width - 72, height - 64);
  ctx.restore();
}

function subtitle(comparison: Comparison, options: CardOptions): string | null {
  const days = comparison.days;
  if (options.showDates && options.earlier && options.later && days !== null) {
    return `${formatDate(options.earlier)} → ${formatDate(options.later)} · ${formatSpan(days)}`;
  }
  // Without dates the length of the period is still worth saying, and gives nothing away.
  return days !== null ? `Over ${formatSpan(days)}` : null;
}

export async function renderComparisonCard(comparison: Comparison, options: CardOptions): Promise<Blob> {
  const { width, height } = cardSize(cardRows(comparison, options).length);
  const { canvas, ctx } = makeCanvas(width, height);
  try {
    drawComparisonCard(ctx, comparison, options);
    return await canvasToBlob(canvas, 'image/png');
  } finally {
    releaseCanvas(canvas);
  }
}
