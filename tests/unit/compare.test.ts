import { describe, expect, it } from 'vitest';
import { compareSnapshots } from '../../src/lib/calculations/compare';
import { SITES } from '../../src/lib/measurements';
import { formatChange, formatPercent } from '../../src/lib/format';
import { fromCanonical, toCanonical } from '../../src/lib/units';
import type { CalendarDate } from '../../src/lib/dates';

const date = (s: string) => s as CalendarDate;

describe('measurement comparison', () => {
  it('80 → 77 cm is −3 cm and −3.75%', () => {
    const c = compareSnapshots(
      { date: date('2026-09-01'), values: { waist: 80 } },
      { date: date('2026-11-24'), values: { waist: 77 } },
      SITES,
    );
    const waist = c.rows.find((r) => r.site.id === 'waist')!;
    expect(waist.status).toBe('compared');
    if (waist.status !== 'compared') return;
    expect(waist.change).toBe(-3);
    expect(waist.percent).toBe(-3.75);
    expect(formatChange(waist.change)).toBe('−3');
    expect(formatPercent(waist.percent!)).toBe('−3.75%');
    expect(c.days).toBe(84);
  });

  it('marks a site measured on one date only as insufficient, never zero', () => {
    const c = compareSnapshots({ date: null, values: { hips: 100 } }, { date: null, values: {} }, SITES);
    const hips = c.rows.find((r) => r.site.id === 'hips')!;
    expect(hips).toMatchObject({ status: 'insufficient', earlier: 100, later: null });
    expect(c.days).toBeNull();
  });

  it('gives the same result whatever units the values were typed in', () => {
    const metric = compareSnapshots({ date: null, values: { waist: 80 } }, { date: null, values: { waist: 77 } }, SITES);
    const us = compareSnapshots(
      { date: null, values: { waist: toCanonical(fromCanonical(80, 'length', 'us'), 'length', 'us') } },
      { date: null, values: { waist: toCanonical(fromCanonical(77, 'length', 'us'), 'length', 'us') } },
      SITES,
    );
    const a = metric.rows.find((r) => r.site.id === 'waist')!;
    const b = us.rows.find((r) => r.site.id === 'waist')!;
    if (a.status !== 'compared' || b.status !== 'compared') throw new Error('not compared');
    expect(b.change).toBeCloseTo(a.change, 10);
    expect(b.percent!).toBeCloseTo(a.percent!, 10);
  });

  it('has no percentage for a zero or negative baseline', () => {
    const c = compareSnapshots({ date: null, values: { waist: 0 } }, { date: null, values: { waist: 5 } }, SITES);
    const waist = c.rows.find((r) => r.site.id === 'waist')!;
    expect(waist.status === 'compared' && waist.percent).toBe(null);
  });

  it('notices reversed dates', () => {
    const c = compareSnapshots({ date: date('2026-11-24'), values: {} }, { date: date('2026-09-01'), values: {} }, SITES);
    expect(c.reversed).toBe(true);
  });

  it('never sums sites', () => {
    const c = compareSnapshots({ date: null, values: { waist: 80, hips: 100 } }, { date: null, values: { waist: 78, hips: 99 } }, SITES);
    expect(Object.keys(c)).toEqual(['days', 'reversed', 'rows']);
  });

  it('writes zero without a sign', () => {
    expect(formatChange(0)).toBe('0');
    expect(formatChange(0.04)).toBe('0');
    expect(formatChange(1.5)).toBe('+1.5');
  });
});
