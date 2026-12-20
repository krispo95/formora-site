import { describe, expect, it } from 'vitest';
import { cell, defuseText, toCsv } from '../../src/lib/export/csv';

describe('csv', () => {
  it('defuses formulas in free text, including after spaces', () => {
    for (const t of ['=SUM(A1)', '+1', '-1', '@cmd', '\tx', '\rx', '  =1']) {
      expect(defuseText(t).startsWith("'")).toBe(true);
    }
    expect(defuseText('Waist 80 cm')).toBe('Waist 80 cm');
  });

  it('writes numbers as numbers, including negatives', () => {
    expect(cell(-3)).toBe('-3');
    expect(cell(72.5)).toBe('72.5');
    expect(cell(null)).toBe('');
    expect(cell(Number.NaN)).toBe('');
  });

  it('quotes commas, quotes and newlines', () => {
    expect(cell('a,b', { isUserText: true })).toBe('"a,b"');
    expect(cell('say "hi"', { isUserText: true })).toBe('"say ""hi"""');
  });

  it('only defuses the columns marked as typed text', () => {
    const csv = toCsv(['date', 'note'], [['2026-01-01', '=HYPERLINK("x")']], new Set(['note']));
    expect(csv).toBe('date,note\r\n2026-01-01,"\'=HYPERLINK(""x"")"\r\n');
  });
});
