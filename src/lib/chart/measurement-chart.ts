import { addDays, formatDate, type CalendarDate } from '../dates';
import { SITES, csvColumn, type MeasurementSite } from '../measurements';
import { PAPER, textWidth, type PaperId, type PdfItem, type PdfPage } from '../export/pdf';
import { unitLabel, type UnitSystem } from '../units';
import { toCsv } from '../export/csv';

/**
 * The printable measurement chart (T04): one layout, drawn both as the
 * on-screen preview and as the PDF, so the two cannot disagree.
 */
export interface ChartSpec {
  paper: PaperId;
  orientation: 'auto' | 'portrait' | 'landscape';
  units: UnitSystem;
  /** Site ids; drawn in the app's order whatever order they arrive in. */
  sites: readonly string[];
  notes: boolean;
  rows: number;
  /** Weekly dates from this day, or null for blank date cells. */
  start: CalendarDate | null;
}

export interface ChartLayout {
  pages: PdfPage[];
  orientation: 'portrait' | 'landscape';
  /** How many page-wide parts the columns were split into. */
  parts: number;
}

const MARGIN = 36;
const DATE_W = 78;
const MIN_COL = 54;
const MAX_COL = 120;
const NOTES_MIN = 110;
const HEADER_H = 36;
const MIN_ROW = 22;
const MAX_ROW = 44;
const TITLE_BLOCK = 50;
const FOOTER = 46;
/** Smallest type on the sheet; it never shrinks below this to fit. */
export const MIN_TEXT = 8.5;

export const INSTRUCTION = 'Measure in the same order every time: weight first, then the tape from the neck down. Same time of day, same tape, bare skin, and the tape snug without pressing in.';

const SHORT: Record<string, [string, string | null]> = {
  upper_arm_left: ['Upper arm', 'left'], upper_arm_right: ['Upper arm', 'right'],
  thigh_left: ['Thigh', 'left'], thigh_right: ['Thigh', 'right'],
  calf_left: ['Calf', 'left'], calf_right: ['Calf', 'right'],
};

function chosenSites(spec: ChartSpec): MeasurementSite[] {
  return SITES.filter((s) => spec.sites.includes(s.id));
}

function split<T>(items: readonly T[], parts: number): T[][] {
  const out: T[][] = [];
  const base = Math.floor(items.length / parts);
  let extra = items.length % parts;
  let at = 0;
  for (let i = 0; i < parts; i++) {
    const size = base + (extra-- > 0 ? 1 : 0);
    out.push(items.slice(at, at + size));
    at += size;
  }
  return out;
}

function fits(groups: MeasurementSite[][], width: number, notes: boolean): boolean {
  const usable = width - 2 * MARGIN - DATE_W;
  return groups.every((g, i) => g.length * MIN_COL + (notes && i === groups.length - 1 ? NOTES_MIN : 0) <= usable);
}

/** Picks the orientation and the number of parts: one portrait page if it fits, then landscape, then splits. */
function plan(spec: ChartSpec, sites: MeasurementSite[]): { orientation: 'portrait' | 'landscape'; groups: MeasurementSite[][] } {
  const paper = PAPER[spec.paper];
  const widths = { portrait: paper.width, landscape: paper.height };
  const order: ('portrait' | 'landscape')[] = spec.orientation === 'auto' ? ['portrait', 'landscape'] : [spec.orientation];
  for (const orientation of order) {
    if (fits([sites], widths[orientation], spec.notes)) return { orientation, groups: [sites] };
  }
  const orientation = spec.orientation === 'portrait' ? 'portrait' : 'landscape';
  for (let parts = 2; parts <= Math.max(2, sites.length); parts++) {
    const groups = split(sites, parts);
    if (fits(groups, widths[orientation], spec.notes)) return { orientation, groups };
  }
  return { orientation, groups: sites.map((s) => [s]) };
}

/** Wraps text into lines no wider than `width` at `size`. */
export function wrap(text: string, width: number, size: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, size) > width && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function layoutChart(spec: ChartSpec): ChartLayout {
  const sites = chosenSites(spec);
  const { orientation, groups } = plan(spec, sites);
  const paper = PAPER[spec.paper];
  const width = orientation === 'portrait' ? paper.width : paper.height;
  const height = orientation === 'portrait' ? paper.height : paper.width;
  const usable = width - 2 * MARGIN;
  const tableTop = MARGIN + TITLE_BLOCK;
  const bodyRoom = height - tableTop - HEADER_H - MARGIN - FOOTER;
  const perPage = Math.max(1, Math.min(spec.rows, Math.floor(bodyRoom / MIN_ROW)));
  const rowH = Math.min(MAX_ROW, Math.max(MIN_ROW, bodyRoom / perPage));
  const rowChunks = Math.ceil(spec.rows / perPage);
  const dates = Array.from({ length: spec.rows }, (_, i) => (spec.start ? formatDate(addDays(spec.start, i * 7)) : ''));
  const unitsLine = `Units: ${unitLabel('length', spec.units)} and ${unitLabel('mass', spec.units)}`;

  const pages: PdfPage[] = [];
  const pageTotal = groups.length * rowChunks;
  groups.forEach((group, part) => {
    const withNotes = spec.notes && part === groups.length - 1;
    const spare = usable - DATE_W - group.length * MIN_COL - (withNotes ? NOTES_MIN : 0);
    const colW = withNotes ? MIN_COL : Math.min(MAX_COL, MIN_COL + (group.length ? spare / group.length : 0));
    const notesW = withNotes ? NOTES_MIN + spare : 0;
    const tableW = DATE_W + group.length * colW + notesW;

    for (let chunk = 0; chunk < rowChunks; chunk++) {
      const items: PdfItem[] = [];
      const first = chunk * perPage;
      const count = Math.min(perPage, spec.rows - first);
      items.push({ kind: 'text', x: MARGIN, y: MARGIN + 18, text: 'Body measurement chart', size: 18, font: 'bold' });
      const subtitle = [unitsLine, groups.length > 1 ? `Part ${part + 1} of ${groups.length}` : null].filter(Boolean).join('  ·  ');
      items.push({ kind: 'text', x: MARGIN, y: MARGIN + 36, text: subtitle, size: 10, gray: 0.35 });

      // Header row.
      items.push({ kind: 'rect', x: MARGIN, y: tableTop, w: tableW, h: HEADER_H, fillGray: 0.92 });
      const headers: { x: number; w: number; top: string; sub: string | null }[] = [{ x: MARGIN, w: DATE_W, top: 'Date', sub: null }];
      group.forEach((site, i) => {
        const [label, side] = SHORT[site.id] ?? [site.label, null];
        const unit = unitLabel(site.quantity, spec.units);
        headers.push({ x: MARGIN + DATE_W + i * colW, w: colW, top: label, sub: side ? `${side} · ${unit}` : unit });
      });
      if (withNotes) headers.push({ x: MARGIN + DATE_W + group.length * colW, w: notesW, top: 'Notes', sub: null });
      for (const h of headers) {
        items.push({ kind: 'text', x: h.x + 6, y: tableTop + (h.sub ? 15 : 22), text: h.top, size: 9.5, font: 'bold' });
        if (h.sub) items.push({ kind: 'text', x: h.x + 6, y: tableTop + 28, text: h.sub, size: MIN_TEXT, gray: 0.35 });
      }

      // Body rows and rules.
      const bodyTop = tableTop + HEADER_H;
      for (let r = 0; r < count; r++) {
        const y = bodyTop + (r + 1) * rowH;
        items.push({ kind: 'line', x1: MARGIN, y1: y, x2: MARGIN + tableW, y2: y, width: 0.6, gray: 0.6 });
        const date = dates[first + r]!;
        if (date) items.push({ kind: 'text', x: MARGIN + 6, y: y - rowH / 2 + 3.5, text: date, size: 9.5 });
      }
      const bottom = bodyTop + count * rowH;
      items.push({ kind: 'line', x1: MARGIN, y1: bodyTop, x2: MARGIN + tableW, y2: bodyTop, width: 1, gray: 0 });
      for (const h of headers.slice(1)) items.push({ kind: 'line', x1: h.x, y1: tableTop, x2: h.x, y2: bottom, width: 0.5, gray: 0.6 });
      // Outer frame.
      items.push({ kind: 'line', x1: MARGIN, y1: tableTop, x2: MARGIN + tableW, y2: tableTop, width: 0.8 });
      items.push({ kind: 'line', x1: MARGIN, y1: bottom, x2: MARGIN + tableW, y2: bottom, width: 0.8 });
      items.push({ kind: 'line', x1: MARGIN, y1: tableTop, x2: MARGIN, y2: bottom, width: 0.8 });
      items.push({ kind: 'line', x1: MARGIN + tableW, y1: tableTop, x2: MARGIN + tableW, y2: bottom, width: 0.8 });

      // Footer: the instruction, the page number and a small mark.
      const footTop = height - MARGIN - FOOTER + 16;
      wrap(INSTRUCTION, usable - 90, MIN_TEXT).forEach((line, i) => {
        items.push({ kind: 'text', x: MARGIN, y: footTop + i * 12, text: line, size: MIN_TEXT, gray: 0.3 });
      });
      const pageNo = part * rowChunks + chunk + 1;
      if (pageTotal > 1) items.push({ kind: 'text', x: width - MARGIN, y: footTop, text: `Page ${pageNo} of ${pageTotal}`, size: MIN_TEXT, gray: 0.3, align: 'right' });
      items.push({ kind: 'text', x: width - MARGIN, y: footTop + 12, text: 'Formora', size: MIN_TEXT, gray: 0.45, align: 'right', font: 'bold' });
      pages.push({ width, height, items });
    }
  });
  return { pages, orientation, parts: groups.length };
}

/** A CSV with the chart's columns, in the chosen units, ready to fill in. */
export function chartCsvTemplate(spec: ChartSpec): string {
  const sites = chosenSites(spec);
  const header = ['date', ...sites.map((s) => (spec.units === 'metric' ? csvColumn(s) : `${s.id}_${s.quantity === 'mass' ? 'lb' : 'in'}`))];
  if (spec.notes) header.push('notes');
  const rows = spec.start
    ? Array.from({ length: spec.rows }, (_, i) => [addDays(spec.start!, i * 7), ...header.slice(1).map(() => null)])
    : [];
  return toCsv(header, rows);
}
