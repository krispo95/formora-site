import { formatDate } from '../dates';
import { SANS, drawSignature, roundRect, type Theme } from '../export/canvas';
import { wrapLines } from '../card/progress-card';
import { PAPER, textWidth, type PaperId, type PdfItem, type PdfPage } from '../export/pdf';
import { type UnitSystem } from '../units';
import { type Analysis } from './rules';
import { render } from './templates';

/**
 * The short report a person can keep: the same sentences as on the page,
 * as an image or a one-page PDF. Nothing is added that the page did not say.
 */

export const REPORT_SIZE = { width: 1080, height: 1350 } as const;
const FOOTER = 'Computed from the numbers entered, by fixed rules. Not a medical assessment.';

function periodOf(analysis: Analysis): string {
  const all = [analysis.main, ...analysis.extra].filter((i) => i.templateId !== 'insufficient');
  if (!all.length) return '';
  const from = all.map((i) => i.period.from).sort()[0]!;
  const to = all.map((i) => i.period.to).sort().reverse()[0]!;
  return `${formatDate(from)} – ${formatDate(to)}`;
}

export function drawReport(ctx: CanvasRenderingContext2D, analysis: Analysis, units: UnitSystem, theme: Theme, signature: boolean): void {
  const { width: W, height: H } = REPORT_SIZE;
  const M = 84;
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  let y = M + 30;
  ctx.fillStyle = theme.soft;
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText('What Formora noticed', M, y);
  const period = periodOf(analysis);
  if (period) { y += 44; ctx.font = `400 30px ${SANS}`; ctx.fillText(period, M, y); }

  const main = render(analysis.main, units);
  y += 40;
  const panelTop = y;
  ctx.font = `700 50px ${SANS}`;
  const headLines = wrapLines(ctx, main.headline, W - 2 * M - 80);
  ctx.font = `400 30px ${SANS}`;
  const detailLines = main.details.flatMap((d) => wrapLines(ctx, d.replace(/\.$/, ''), W - 2 * M - 80));
  const panelH = 60 + headLines.length * 62 + 20 + detailLines.length * 44 + 30;
  ctx.fillStyle = theme.panel;
  roundRect(ctx, M, panelTop, W - 2 * M, panelH, 32);
  ctx.fill();
  y = panelTop + 80;
  ctx.fillStyle = theme.ink;
  ctx.font = `700 50px ${SANS}`;
  for (const line of headLines) { ctx.fillText(line, M + 40, y); y += 62; }
  y += 10;
  ctx.fillStyle = theme.soft;
  ctx.font = `400 30px ${SANS}`;
  for (const line of detailLines) { ctx.fillText(line, M + 40, y); y += 44; }

  y = panelTop + panelH + 70;
  ctx.fillStyle = theme.ink;
  for (const extra of analysis.extra) {
    const t = render(extra, units);
    ctx.font = `600 34px ${SANS}`;
    const lines = wrapLines(ctx, t.headline, W - 2 * M - 40);
    if (y + lines.length * 46 > H - 150) break;
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(M + 9, y - 11, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.ink;
    for (const line of lines) { ctx.fillText(line, M + 40, y); y += 46; }
    y += 24;
  }

  ctx.fillStyle = theme.soft;
  ctx.font = `400 24px ${SANS}`;
  const foot = wrapLines(ctx, FOOTER, W - 2 * M - (signature ? 200 : 0));
  let fy = H - M + 10 - (foot.length - 1) * 32;
  for (const line of foot) { ctx.fillText(line, M, fy); fy += 32; }
  if (signature) drawSignature(ctx, theme, W - M, H - M + 10);
}

/** The fonts in the PDF are WinAnsi; a few symbols get their plain-text stand-ins. */
const pdfSafe = (text: string) => text.replace(/−/g, '-').replace(/→/g, 'to').replace(/[“”]/g, '"');

function wrapPdf(text: string, size: number, width: number, bold = false): string[] {
  const words = pdfSafe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (textWidth(next, size, bold ? 'bold' : 'regular') <= width || !line) line = next;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
}

export function reportPdfPage(analysis: Analysis, units: UnitSystem, paper: PaperId): PdfPage {
  const { width, height } = PAPER[paper];
  const M = 56;
  const items: PdfItem[] = [];
  let y = M + 14;
  const text = (t: string, size: number, opts: { bold?: boolean; gray?: number; gap?: number } = {}) => {
    for (const line of wrapPdf(t, size, width - 2 * M, opts.bold)) {
      items.push({ kind: 'text', x: M, y, text: line, size, font: opts.bold ? 'bold' : 'regular', gray: opts.gray ?? 0 });
      y += size * 1.35;
    }
    y += opts.gap ?? 0;
  };
  text('What Formora noticed', 20, { bold: true, gap: 2 });
  const period = periodOf(analysis);
  if (period) text(period, 11, { gray: 0.35, gap: 14 });
  const main = render(analysis.main, units);
  text(main.headline, 15, { bold: true, gap: 4 });
  for (const d of main.details) text(d, 10.5, { gray: 0.2 });
  y += 8;
  if (analysis.main.limitations.length) {
    text('What this can’t tell you', 10.5, { bold: true });
    for (const l of analysis.main.limitations) text(`• ${l}`, 9.5, { gray: 0.3 });
    y += 10;
  }
  for (const extra of analysis.extra) {
    const t = render(extra, units);
    text(t.headline, 12, { bold: true, gap: 2 });
    for (const d of t.details) text(d, 10, { gray: 0.25 });
    y += 10;
  }
  items.push({ kind: 'line', x1: M, y1: height - M - 18, x2: width - M, y2: height - M - 18, width: 0.5, gray: 0.7 });
  items.push({ kind: 'text', x: M, y: height - M, text: pdfSafe(FOOTER), size: 9, gray: 0.4 });
  items.push({ kind: 'text', x: width - M, y: height - M, text: 'Formora', size: 9, font: 'bold', gray: 0.4, align: 'right' });
  return { width, height, items };
}
