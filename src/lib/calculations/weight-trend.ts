import { addDays, dayNumber, type CalendarDate } from '../dates';

/**
 * The weight trend: daily readings smoothed by a trailing mean over the
 * days that were actually weighed. Nothing is interpolated — a day without
 * a reading is not in any average, and a window with too few weighed days
 * has no value at all rather than a guess.
 */

export interface Reading {
  date: CalendarDate;
  /** Kilograms. Pounds exist only at the edges. */
  kg: number;
}

export interface DailyMean {
  date: CalendarDate;
  kg: number;
  /** Readings averaged into this day. */
  readings: number;
}

export interface TrendPoint {
  date: CalendarDate;
  /** Null when the window had fewer weighed days than the minimum. */
  kg: number | null;
  /** Weighed days inside the window. */
  days: number;
}

/**
 * Window length → the fewest weighed days that still make an average. Three
 * of seven, seven of fourteen, fifteen of thirty: roughly every other day,
 * so one heavy or light morning cannot be most of the line.
 */
export const WINDOWS = { 7: 3, 14: 7, 30: 15 } as const;
export type WindowLength = keyof typeof WINDOWS;

/** Several readings on one calendar day become their mean; the count is kept. */
export function dailyMeans(readings: readonly Reading[]): DailyMean[] {
  const byDay = new Map<CalendarDate, { sum: number; n: number }>();
  for (const r of readings) {
    if (!Number.isFinite(r.kg)) continue;
    const slot = byDay.get(r.date) ?? { sum: 0, n: 0 };
    slot.sum += r.kg;
    slot.n += 1;
    byDay.set(r.date, slot);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, { sum, n }]) => ({ date, kg: sum / n, readings: n }));
}

/**
 * Trailing mean over the calendar window [d − N + 1, d], at every weighed
 * day d. Only days with a reading count, each once, whatever number of
 * readings it had.
 */
export function trailingMean(days: readonly DailyMean[], length: WindowLength): TrendPoint[] {
  const min = WINDOWS[length];
  const out: TrendPoint[] = [];
  let start = 0;
  let sum = 0;
  for (let i = 0; i < days.length; i++) {
    const today = dayNumber(days[i]!.date);
    sum += days[i]!.kg;
    while (dayNumber(days[start]!.date) < today - length + 1) {
      sum -= days[start]!.kg;
      start++;
    }
    const count = i - start + 1;
    out.push({ date: days[i]!.date, kg: count >= min ? sum / count : null, days: count });
  }
  return out;
}

export interface TrendChange {
  from: { date: CalendarDate; kg: number };
  to: { date: CalendarDate; kg: number };
  kg: number;
  days: number;
}

/**
 * The change between the first and the last valid smoothed point. Claimed
 * only when the two windows do not overlap — at least `length` days apart —
 * so the two ends are separate stretches of weighing, not the same days
 * counted twice.
 */
export function trendChange(points: readonly TrendPoint[], length: WindowLength = 7): TrendChange | null {
  const valid = points.filter((p): p is TrendPoint & { kg: number } => p.kg !== null);
  if (valid.length < 2) return null;
  const first = valid[0]!;
  const last = valid[valid.length - 1]!;
  const span = dayNumber(last.date) - dayNumber(first.date);
  if (span < length) return null;
  return { from: { date: first.date, kg: first.kg }, to: { date: last.date, kg: last.kg }, kg: last.kg - first.kg, days: span };
}

export interface MonthStats {
  /** `YYYY-MM`. */
  month: string;
  mean: number;
  days: number;
  min: number | null;
  max: number | null;
}

/** Per calendar month, over weighed days only. Min and max need two days or more. */
export function monthlyStats(days: readonly DailyMean[]): MonthStats[] {
  const groups = new Map<string, number[]>();
  for (const d of days) {
    const key = d.date.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), d.kg]);
  }
  return [...groups.entries()].map(([month, values]) => ({
    month,
    mean: values.reduce((a, b) => a + b, 0) / values.length,
    days: values.length,
    min: values.length > 1 ? Math.min(...values) : null,
    max: values.length > 1 ? Math.max(...values) : null,
  }));
}

export interface Coverage {
  first: CalendarDate;
  last: CalendarDate;
  /** Calendar days from first to last, both included. */
  span: number;
  weighed: number;
  readings: number;
  /** Longest run of calendar days with no reading, inside the span. */
  longestGap: number;
}

export function coverage(days: readonly DailyMean[]): Coverage | null {
  if (days.length === 0) return null;
  let longestGap = 0;
  for (let i = 1; i < days.length; i++) {
    longestGap = Math.max(longestGap, dayNumber(days[i]!.date) - dayNumber(days[i - 1]!.date) - 1);
  }
  const first = days[0]!.date;
  const last = days[days.length - 1]!.date;
  return {
    first,
    last,
    span: dayNumber(last) - dayNumber(first) + 1,
    weighed: days.length,
    readings: days.reduce((a, d) => a + d.readings, 0),
    longestGap,
  };
}

export interface WeightTrend {
  days: DailyMean[];
  lines: Record<WindowLength, TrendPoint[]>;
  change: TrendChange | null;
  months: MonthStats[];
  coverage: Coverage | null;
  min: DailyMean | null;
  max: DailyMean | null;
}

export function weightTrend(readings: readonly Reading[]): WeightTrend {
  const days = dailyMeans(readings);
  const lines = { 7: trailingMean(days, 7), 14: trailingMean(days, 14), 30: trailingMean(days, 30) };
  let min: DailyMean | null = null;
  let max: DailyMean | null = null;
  if (days.length > 1) {
    for (const d of days) {
      if (!min || d.kg < min.kg) min = d;
      if (!max || d.kg > max.kg) max = d;
    }
  }
  return { days, lines, change: trendChange(lines[7], 7), months: monthlyStats(days), coverage: coverage(days), min, max };
}

/** Sample readings for the demo: invented, one reading most mornings, a few skipped days. */
export function sampleReadings(): Reading[] {
  const start = '2026-09-01' as CalendarDate;
  const out: Reading[] = [];
  // A gentle drift with day-to-day noise from a fixed sequence, so the sample is the same every time.
  const noise = [0.4, -0.3, 0.1, 0.6, -0.5, 0.2, -0.1, 0.5, -0.4, 0.0, 0.3, -0.6, 0.2, 0.4, -0.2];
  for (let i = 0; i < 84; i++) {
    if (i % 9 === 4 || i % 13 === 7) continue;
    out.push({ date: addDays(start, i), kg: 71.2 - i * 0.025 + noise[i % noise.length]! });
  }
  return out;
}

