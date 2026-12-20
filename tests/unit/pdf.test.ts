import { describe, expect, it } from 'vitest';
import { buildPdf, textWidth, PAPER } from '../../src/lib/export/pdf';
import { layoutChart, chartCsvTemplate, MIN_TEXT, type ChartSpec } from '../../src/lib/chart/measurement-chart';
import { SITES } from '../../src/lib/measurements';
import type { CalendarDate } from '../../src/lib/dates';

const latin1 = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join('');

/** Checks what a reader needs first: every xref offset lands on its object. */
function checkXref(bytes: Uint8Array): number {
  const text = latin1(bytes);
  const start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(text)![1]);
  expect(text.slice(start, start + 4)).toBe('xref');
  const [, count] = /xref\n0 (\d+)\n/.exec(text.slice(start))!;
  const entries = text.slice(start).split('\n').slice(3, 2 + Number(count));
  entries.forEach((line, i) => {
    const offset = Number(line.slice(0, 10));
    expect(text.slice(offset, offset + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`);
  });
  return entries.length;
}

const base: ChartSpec = { paper: 'a4', orientation: 'auto', units: 'metric', sites: ['weight', 'waist', 'hips', 'chest'], notes: true, rows: 8, start: null };

describe('buildPdf', () => {
  it('writes a well-formed file with a correct cross-reference table', () => {
    const pdf = buildPdf(layoutChart(base).pages);
    expect(latin1(pdf).startsWith('%PDF-1.4')).toBe(true);
    expect(checkXref(pdf)).toBeGreaterThan(5);
  });
  it('keeps stream lengths exact and escapes text', () => {
    const pdf = latin1(buildPdf([{ width: 100, height: 100, items: [{ kind: 'text', x: 1, y: 1, text: 'a (b) \\ c – d Ж', size: 10 }] }]));
    expect(pdf).toContain('(a \\(b\\) \\\\ c \\226 d ?)');
    const [, len, body] = /<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/.exec(pdf)!;
    expect(body!.length).toBe(Number(len));
  });
  it('embeds JPEG bytes untouched', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x10, 0xff, 0xd9]);
    const pdf = buildPdf([{ width: 10, height: 10, items: [{ kind: 'image', x: 0, y: 0, w: 10, h: 10, image: 0 }] }], [{ bytes: jpeg, width: 1, height: 1 }]);
    expect(latin1(pdf)).toContain(latin1(jpeg));
    checkXref(pdf);
  });
  it('measures Helvetica with its real widths', () => {
    // W 944 + a 556 + i 222 + s 500 + t 278 = 2500 units.
    expect(textWidth('Waist', 10)).toBeCloseTo(25, 5);
  });
});

describe('layoutChart', () => {
  const inside = (spec: ChartSpec) => {
    for (const page of layoutChart(spec).pages) {
      for (const item of page.items) {
        if (item.kind !== 'text') continue;
        expect(item.size).toBeGreaterThanOrEqual(MIN_TEXT);
        const w = textWidth(item.text, item.size, item.font);
        const left = item.align === 'right' ? item.x - w : item.x;
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left + w).toBeLessThanOrEqual(page.width);
        expect(item.y).toBeLessThanOrEqual(page.height);
      }
    }
  };
  it('fits a short chart on one portrait page', () => {
    const l = layoutChart(base);
    expect(l).toMatchObject({ orientation: 'portrait', parts: 1 });
    expect(l.pages).toHaveLength(1);
    expect(l.pages[0]!.width).toBe(PAPER.a4.width);
    inside(base);
  });
  it('turns to landscape, then splits, rather than shrinking text', () => {
    const all = { ...base, sites: SITES.map((s) => s.id) };
    const l = layoutChart(all);
    expect(l.orientation).toBe('landscape');
    expect(l.parts).toBeGreaterThan(1);
    inside(all);
    const ten = { ...base, notes: false, sites: SITES.slice(0, 10).map((s) => s.id) };
    expect(layoutChart(ten)).toMatchObject({ orientation: 'landscape', parts: 1 });
  });
  it('dates rows weekly from the start date, or leaves them blank', () => {
    const dated = layoutChart({ ...base, start: '2027-01-04' as CalendarDate, rows: 4 });
    const texts = dated.pages[0]!.items.flatMap((i) => (i.kind === 'text' ? [i.text] : []));
    expect(texts).toEqual(expect.arrayContaining(['Jan 4, 2027', 'Jan 11, 2027', 'Jan 18, 2027', 'Jan 25, 2027']));
    const blank = layoutChart(base).pages[0]!.items.flatMap((i) => (i.kind === 'text' ? [i.text] : []));
    expect(blank.some((t) => /\d{4}$/.test(t))).toBe(false);
  });
  it('makes a CSV template in the chosen units', () => {
    expect(chartCsvTemplate({ ...base, units: 'us' }).split('\r\n')[0]).toBe('date,weight_lb,waist_in,hips_in,chest_in,notes');
    const dated = chartCsvTemplate({ ...base, rows: 2, start: '2027-01-04' as CalendarDate }).trim().split('\r\n');
    expect(dated).toEqual(['date,weight_kg,waist_cm,hips_cm,chest_cm,notes', '2027-01-04,,,,,', '2027-01-11,,,,,']);
  });
});
