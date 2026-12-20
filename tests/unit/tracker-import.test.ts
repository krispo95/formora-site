import { describe, expect, it } from 'vitest';
import { parseCsv } from '../../src/lib/csv/parse';
import { importCsv, mergeEntries, readDate, readHeader } from '../../src/lib/tracker/import';
import { entriesToCsv, type Entry } from '../../src/lib/tracker/entries';
import type { CalendarDate } from '../../src/lib/dates';

const metric = { units: 'metric' as const, dateOrder: null };

describe('parseCsv', () => {
  it('handles a BOM, semicolons, quotes, doubled quotes and CRLF', () => {
    const { delimiter, rows } = parseCsv('\uFEFFa;b\r\n"x;y";"say ""hi"""\r\n\r\n1;2');
    expect(delimiter).toBe(';');
    expect(rows).toEqual([['a', 'b'], ['x;y', 'say "hi"'], ['1', '2']]);
  });
  it('keeps a newline inside quotes', () => {
    expect(parseCsv('a,b\n"one\ntwo",3').rows[1]).toEqual(['one\ntwo', '3']);
  });
});

describe('readHeader', () => {
  it.each([
    ['weight_kg', 'weight', 'metric'], ['Weight (lb)', 'weight', 'us'], ['Waist cm', 'waist', 'metric'],
    ['Left Thigh [in]', 'thigh_left', 'us'], ['waist', 'waist', null], ['Datum', 'date', null], ['дата', 'date', null],
    ['steps', 'unused', null], ['favourite colour', null, null],
  ])('%s', (raw, key, unit) => {
    expect(readHeader(raw)).toEqual({ key, unit });
  });
});

describe('readDate', () => {
  it('reads unambiguous forms and refuses to guess slashes', () => {
    expect(readDate('2026-12-01', null)).toBe('2026-12-01');
    expect(readDate('2026-12-01T08:30:00Z', null)).toBe('2026-12-01');
    expect(readDate('1.12.2026', null)).toBe('2026-12-01');
    expect(readDate('25/12/2026', null)).toBe('2026-12-25');
    expect(readDate('12/25/2026', null)).toBe('2026-12-25');
    expect(readDate('03/04/2026', null)).toBe('ambiguous');
    expect(readDate('03/04/2026', 'mdy')).toBe('2026-03-04');
    expect(readDate('03/04/2026', 'dmy')).toBe('2026-04-03');
    expect(readDate('2026-02-30', null)).toBeNull();
  });
});

describe('importCsv', () => {
  it('converts units, keeps blanks blank and reports what it skipped', () => {
    const r = importCsv('date,weight_lb,waist_cm,steps,colour\n2026-12-01,150,80,9000,red\n2026-12-08,,79.5,,\n2026-12-15,abc,,,\nnope,150,80,,\n', metric);
    expect(r.fatal).toBeNull();
    expect(r.entries).toHaveLength(2);
    expect(r.entries[0]!.values.weight).toBeCloseTo(68.0389, 3);
    expect(r.entries[1]!.values).toEqual({ waist: 79.5 });
    expect('weight' in r.entries[1]!.values).toBe(false);
    expect(r.unused).toEqual(['steps']);
    expect(r.unknown).toEqual(['colour']);
    expect(r.skippedRows).toBe(2);
    expect(r.problemCount).toBe(2);
  });
  it('reads decimal commas in semicolon files and assumes the chosen units for bare headers', () => {
    const r = importCsv('date;waist\n2026-12-01;31,5\n', { units: 'us', dateOrder: null });
    expect(r.columns[0]).toMatchObject({ site: 'waist', unit: 'us', assumedUnit: true });
    expect(r.entries[0]!.values.waist).toBeCloseTo(80.01, 2);
  });
  it('asks about ambiguous slash dates instead of guessing', () => {
    const r = importCsv('date,waist_cm\n03/04/2026,80\n', metric);
    expect(r.needsDateOrder).toBe(true);
    expect(r.entries).toHaveLength(0);
    expect(importCsv('date,waist_cm\n03/04/2026,80\n', { ...metric, dateOrder: 'dmy' }).entries[0]!.date).toBe('2026-04-03');
  });
  it('refuses files without a date or measurement column', () => {
    expect(importCsv('weight_kg\n70\n', metric).fatal).toMatch(/date/);
    expect(importCsv('date,colour\n2026-01-01,red\n', metric).fatal).toMatch(/measurement/);
  });
  it('keeps a formula-looking label as text', () => {
    const r = importCsv('date,waist_cm,note\n2026-12-01,80,=SUM(A1)\n', metric);
    expect(r.entries[0]!.label).toBe('=SUM(A1)');
    expect(entriesToCsv(r.entries)).toContain("'=SUM(A1)");
  });
});

describe('mergeEntries', () => {
  const e = (id: string, date: string, waist: number): Entry => ({ id, date: date as CalendarDate, label: '', values: { waist } });
  it('keeps or replaces clashing dates as chosen, and never averages', () => {
    const existing = [e('a', '2026-12-01', 80)];
    const imported = [e('b', '2026-12-01', 79), e('c', '2026-12-08', 78)];
    const kept = mergeEntries(existing, imported, 'keep');
    expect(kept).toMatchObject({ added: 1, kept: 1, replaced: 0 });
    expect(kept.entries.find((x) => x.date === '2026-12-01')!.values.waist).toBe(80);
    const replaced = mergeEntries(existing, imported, 'replace');
    expect(replaced).toMatchObject({ added: 1, kept: 0, replaced: 1 });
    expect(replaced.entries.find((x) => x.date === '2026-12-01')).toMatchObject({ id: 'a', values: { waist: 79 } });
  });
});
