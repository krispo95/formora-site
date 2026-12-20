import { dayNumber, type CalendarDate } from '../dates';
import { dailyMeans, type Reading } from '../calculations/weight-trend';

/**
 * Weight against the menstrual cycle, from nothing but the dates a person
 * recorded. Day 1 is a recorded first day of a period; a cycle ends the day
 * before the next recorded start. Nothing is predicted — no ovulation, no
 * fertile days, no next period — and a weigh-in before the first recorded
 * start has no cycle day at all rather than a guessed one.
 */

export interface Cycle {
  index: number;
  start: CalendarDate;
  /** Null for the last cycle, which has no recorded next start yet. */
  end: CalendarDate | null;
  /** Days from start to end, both included; null while open. */
  length: number | null;
}

export interface CyclePoint {
  date: CalendarDate;
  kg: number;
  readings: number;
  /** Index into the cycle list, or null before the first recorded start. */
  cycle: number | null;
  /** 1-based; null before the first recorded start. */
  day: number | null;
}

/** Sorted, de-duplicated starts → cycles. Two starts on the same date are one start. */
export function buildCycles(starts: readonly CalendarDate[]): Cycle[] {
  const unique = [...new Set(starts)].sort();
  return unique.map((start, index) => {
    const next = unique[index + 1];
    if (!next) return { index, start, end: null, length: null };
    const length = dayNumber(next) - dayNumber(start);
    return { index, start, end: fromNumber(dayNumber(next) - 1), length };
  });
}

function fromNumber(n: number): CalendarDate {
  return new Date(n * 86_400_000).toISOString().slice(0, 10) as CalendarDate;
}

/** day = date − last recorded start on or before it + 1. */
export function cycleDay(date: CalendarDate, cycles: readonly Cycle[]): { cycle: number; day: number } | null {
  const d = dayNumber(date);
  for (let i = cycles.length - 1; i >= 0; i--) {
    const s = dayNumber(cycles[i]!.start);
    if (s <= d) return { cycle: i, day: d - s + 1 };
  }
  return null;
}

export function placeWeights(readings: readonly Reading[], cycles: readonly Cycle[]): CyclePoint[] {
  return dailyMeans(readings).map((m) => {
    const at = cycleDay(m.date, cycles);
    return { date: m.date, kg: m.kg, readings: m.readings, cycle: at?.cycle ?? null, day: at?.day ?? null };
  });
}

/** How many weigh-ins a complete cycle needs before its own average means much. */
export const MIN_POINTS_PER_CYCLE = 5;
/** Complete cycles needed before days are compared across cycles at all. */
export const MIN_CYCLES_TO_COMPARE = 2;

export interface DayRow {
  day: number;
  /** Cycles with a weigh-in on this day. */
  cycles: number;
  /** Mean of (weigh-in − that cycle's own mean), kg; observed days only. */
  difference: number;
}

export interface CycleSummary {
  cycle: Cycle;
  points: number;
  mean: number | null;
}

export interface CycleAnalysis {
  cycles: Cycle[];
  points: CyclePoint[];
  complete: CycleSummary[];
  /** Weigh-ins before the first recorded start: shown, never given a day. */
  beforeFirstStart: number;
  /** Day-by-day comparison across complete cycles; empty when there are too few. */
  days: DayRow[];
  warnings: string[];
}

/**
 * Compares weigh-ins by cycle day across complete cycles. Each weigh-in is
 * taken relative to its own cycle's mean, so a slow change in weight over
 * months does not show up as a cycle pattern. Only days that were actually
 * weighed count; nothing is interpolated.
 */
export function analyzeCycles(readings: readonly Reading[], starts: readonly CalendarDate[], lastCycles = 6): CycleAnalysis {
  const cycles = buildCycles(starts);
  const points = placeWeights(readings, cycles);
  const warnings: string[] = [];
  const completeAll = cycles.filter((c) => c.length !== null);
  const recent = completeAll.slice(-lastCycles);
  const complete: CycleSummary[] = recent.map((cycle) => {
    const own = points.filter((p) => p.cycle === cycle.index);
    return { cycle, points: own.length, mean: own.length ? own.reduce((a, p) => a + p.kg, 0) / own.length : null };
  });
  const usable = complete.filter((c) => c.points >= MIN_POINTS_PER_CYCLE);

  if (starts.length !== new Set(starts).size) warnings.push('Some period start dates were entered twice; each date counts once.');
  if (cycles.length === 0) warnings.push('No period start dates yet, so no weigh-in has a cycle day.');
  else if (completeAll.length < MIN_CYCLES_TO_COMPARE) {
    warnings.push(`A cycle is complete when the next start is recorded. With ${completeAll.length === 0 ? 'no complete cycle' : 'one complete cycle'}, there is nothing to compare across cycles yet — the chart only shows the weigh-ins by cycle day.`);
  }
  const lengths = recent.map((c) => c.length!);
  if (lengths.length >= 2 && Math.max(...lengths) - Math.min(...lengths) > 7) {
    warnings.push(`Your recorded cycles range from ${Math.min(...lengths)} to ${Math.max(...lengths)} days. The same cycle day falls at a different point in cycles of different lengths, so compare them with care.`);
  }
  const sparse = complete.filter((c) => c.points < MIN_POINTS_PER_CYCLE).length;
  if (sparse && completeAll.length >= 1) {
    warnings.push(`${sparse} of the cycles shown ${sparse === 1 ? 'has' : 'have'} fewer than ${MIN_POINTS_PER_CYCLE} weigh-ins and ${sparse === 1 ? 'is' : 'are'} left out of the day-by-day comparison.`);
  }

  const days: DayRow[] = [];
  if (usable.length >= MIN_CYCLES_TO_COMPARE) {
    const byDay = new Map<number, number[]>();
    for (const c of usable) {
      for (const p of points.filter((x) => x.cycle === c.cycle.index)) {
        const list = byDay.get(p.day!) ?? [];
        list.push(p.kg - c.mean!);
        byDay.set(p.day!, list);
      }
    }
    for (const [day, diffs] of [...byDay.entries()].sort(([a], [b]) => a - b)) {
      days.push({ day, cycles: diffs.length, difference: diffs.reduce((a, b) => a + b, 0) / diffs.length });
    }
  } else if (completeAll.length >= MIN_CYCLES_TO_COMPARE) {
    warnings.push(`Fewer than ${MIN_CYCLES_TO_COMPARE} cycles have ${MIN_POINTS_PER_CYCLE} or more weigh-ins, so days are not compared across cycles.`);
  }

  return { cycles, points, complete, beforeFirstStart: points.filter((p) => p.cycle === null).length, days, warnings };
}
