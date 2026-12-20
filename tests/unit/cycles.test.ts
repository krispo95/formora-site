import { describe, expect, it } from 'vitest';
import { addDays, type CalendarDate } from '../../src/lib/dates';
import { analyzeCycles, buildCycles, cycleDay } from '../../src/lib/cycle/cycles';

const d = (s: string) => s as CalendarDate;

describe('cycle days', () => {
  it('counts the recorded start as day 1 and ends a cycle the day before the next start', () => {
    const cycles = buildCycles([d('2026-03-01'), d('2026-03-29')]);
    expect(cycles[0]).toEqual({ index: 0, start: '2026-03-01', end: '2026-03-28', length: 28 });
    expect(cycles[1]!.end).toBeNull();
    expect(cycleDay(d('2026-03-01'), cycles)).toEqual({ cycle: 0, day: 1 });
    expect(cycleDay(d('2026-03-28'), cycles)).toEqual({ cycle: 0, day: 28 });
    expect(cycleDay(d('2026-03-29'), cycles)).toEqual({ cycle: 1, day: 1 });
  });

  it('gives no cycle day before the first recorded start', () => {
    const cycles = buildCycles([d('2026-03-10')]);
    expect(cycleDay(d('2026-03-09'), cycles)).toBeNull();
    const a = analyzeCycles([{ date: d('2026-03-05'), kg: 70 }], [d('2026-03-10')]);
    expect(a.beforeFirstStart).toBe(1);
    expect(a.points[0]!.day).toBeNull();
  });

  it('treats a start entered twice as one', () => {
    const a = analyzeCycles([], [d('2026-03-01'), d('2026-03-01'), d('2026-03-30')]);
    expect(a.cycles).toHaveLength(2);
    expect(a.warnings.join(' ')).toMatch(/entered twice/);
  });

  it('only shows, never compares, with fewer than two complete cycles', () => {
    const w = Array.from({ length: 28 }, (_, i) => ({ date: addDays(d('2026-03-01'), i), kg: 70 }));
    const a = analyzeCycles(w, [d('2026-03-01'), d('2026-03-29')]);
    expect(a.days).toEqual([]);
    expect(a.warnings.join(' ')).toMatch(/one complete cycle/);
  });

  it('compares observed days relative to each cycle’s own mean, without interpolation', () => {
    // Two 28-day cycles; days 25–28 read 1 kg above the rest; the second cycle sits 2 kg higher overall.
    const starts = [d('2026-01-01'), d('2026-01-29'), d('2026-02-26')];
    const w = [];
    for (let c = 0; c < 2; c++) {
      for (let day = 1; day <= 28; day += 3) w.push({ date: addDays(starts[c]!, day - 1), kg: 70 + c * 2 + (day >= 25 ? 1 : 0) });
    }
    const a = analyzeCycles(w, starts);
    expect(a.days.every((r) => r.cycles === 2)).toBe(true);
    const late = a.days.find((r) => r.day === 25)!;
    const early = a.days.find((r) => r.day === 1)!;
    expect(late.difference - early.difference).toBeCloseTo(1, 10);
    // Day 2 was never weighed: it is absent, not filled in.
    expect(a.days.some((r) => r.day === 2)).toBe(false);
  });

  it('warns when cycle lengths differ a lot', () => {
    const a = analyzeCycles([], [d('2026-01-01'), d('2026-01-25'), d('2026-03-08')]);
    expect(a.warnings.join(' ')).toMatch(/range from 24 to 42 days/);
  });

  it('leaves sparse cycles out of the comparison and says so', () => {
    const starts = [d('2026-01-01'), d('2026-01-29'), d('2026-02-26')];
    const a = analyzeCycles([{ date: d('2026-01-03'), kg: 70 }], starts);
    expect(a.days).toEqual([]);
    expect(a.warnings.join(' ')).toMatch(/fewer than 5 weigh-ins/);
  });
});
