import { describe, expect, it } from 'vitest';
import { addDays, type CalendarDate } from '../../src/lib/dates';
import { coverage, dailyMeans, monthlyStats, trailingMean, trendChange, weightTrend, type Reading } from '../../src/lib/calculations/weight-trend';
import { KG_PER_LB } from '../../src/lib/units';

const d = (s: string) => s as CalendarDate;
const series = (start: string, values: (number | null)[]): Reading[] =>
  values.flatMap((kg, i) => (kg === null ? [] : [{ date: addDays(d(start), i), kg }]));

describe('weight trend', () => {
  it('averages 65, 66, 64 kg on three days to 65 on the third', () => {
    const line = trailingMean(dailyMeans(series('2026-03-01', [65, 66, 64])), 7);
    expect(line.map((p) => p.kg)).toEqual([null, null, 65]);
    expect(line[2]!.days).toBe(3);
  });

  it('averages several readings on one day before smoothing, and keeps the count', () => {
    const days = dailyMeans([{ date: d('2026-03-01'), kg: 64 }, { date: d('2026-03-01'), kg: 66 }, { date: d('2026-03-02'), kg: 70 }]);
    expect(days).toEqual([{ date: '2026-03-01', kg: 65, readings: 2 }, { date: '2026-03-02', kg: 70, readings: 1 }]);
  });

  it('never fills a missing day: gaps shrink the window instead of becoming zero', () => {
    const line = trailingMean(dailyMeans(series('2026-03-01', [70, null, null, null, 72, null, 74])), 7);
    expect(line[2]).toEqual({ date: '2026-03-07', kg: 72, days: 3 });
  });

  it('drops days that fall out of the calendar window, not the last N readings', () => {
    const line = trailingMean(dailyMeans(series('2026-03-01', [60, 70, 70, 70, null, null, null, 80])), 7);
    // On 8 March the window is 2–8 March: 70, 70, 70, 80.
    expect(line[line.length - 1]).toEqual({ date: '2026-03-08', kg: 72.5, days: 4 });
  });

  it('needs 7 of 14 and 15 of 30 days for the longer lines', () => {
    const days = dailyMeans(series('2026-03-01', Array.from({ length: 28 }, (_, i) => (i % 2 === 0 ? 70 : null))));
    expect(trailingMean(days, 14).some((p) => p.kg !== null)).toBe(true);
    expect(trailingMean(days, 30).every((p) => p.kg === null)).toBe(true);
  });

  it('claims a change only between windows that do not overlap', () => {
    const short = trailingMean(dailyMeans(series('2026-03-01', [70, 70, 70, 69, 69, 69])), 7);
    expect(trendChange(short)).toBeNull();
    const long = trailingMean(dailyMeans(series('2026-03-01', [70, 70, 70, 70, 70, 70, 70, 69, 69, 69, 69, 69])), 7);
    const change = trendChange(long)!;
    expect(change.from.date).toBe('2026-03-03');
    expect(change.days).toBeGreaterThanOrEqual(7);
  });

  it('gives the same line in pounds as in kilograms', () => {
    const kg = series('2026-03-01', [80, 81, 79.5, 80.2, 80.8]);
    const lb = kg.map((r) => ({ date: r.date, kg: (r.kg / KG_PER_LB) * KG_PER_LB }));
    const a = trailingMean(dailyMeans(kg), 7).map((p) => p.kg);
    const b = trailingMean(dailyMeans(lb), 7).map((p) => p.kg);
    a.forEach((v, i) => (v === null ? expect(b[i]).toBeNull() : expect(b[i]).toBeCloseTo(v, 10)));
  });

  it('reports months, coverage and the longest gap over weighed days only', () => {
    const days = dailyMeans(series('2026-01-30', [70, 72, null, null, 71]));
    expect(monthlyStats(days)).toEqual([
      { month: '2026-01', mean: 71, days: 2, min: 70, max: 72 },
      { month: '2026-02', mean: 71, days: 1, min: null, max: null },
    ]);
    expect(coverage(days)).toMatchObject({ span: 5, weighed: 3, readings: 3, longestGap: 2 });
  });

  it('handles a leap day as an ordinary calendar day', () => {
    const line = trailingMean(dailyMeans(series('2028-02-27', [70, 71, 72, 73])), 7);
    expect(line.map((p) => p.date)).toEqual(['2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01']);
    expect(line[2]!.kg).toBe(71);
  });

  it('ignores readings that are not finite numbers', () => {
    expect(weightTrend([{ date: d('2026-03-01'), kg: Number.NaN }]).days).toEqual([]);
  });
});
