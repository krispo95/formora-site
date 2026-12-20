import { dayNumber, formatDate, type CalendarDate } from '../dates';
import { dailyMeans, trailingMean, type DailyMean, type TrendPoint } from '../calculations/weight-trend';
import { SITES } from '../measurements';
import { type Observation, type ProgressData } from './data';

/**
 * Formora Noticed, the web edition: a handful of plain rules over the
 * numbers a person entered. No model, no guessing — every insight carries
 * the exact points it was computed from, and a rule that lacks the data it
 * needs says what is missing instead of producing something.
 *
 * The thresholds are starting rules for "did this move", chosen to sit
 * above the error of a bathroom scale and a tape measure. They are not
 * clinical cut-offs and the page says so.
 */

/** Weight is "relatively stable" when the two smoothed points differ by no more than this share of the first. */
export const WEIGHT_STABLE_FRACTION = 0.005;
/** A tape measurement "changed" at this many centimetres or more; below it, re-measuring alone could explain it. */
export const SITE_CHANGE_CM = 1;
/** How far from a tape date a weight point may be and still be paired with it. */
export const PAIR_TOLERANCE_DAYS = 7;
/** Two points closer than this are the same stretch of time, not a change over time. */
export const MIN_SPAN_DAYS = 7;

export type TemplateId =
  | 'stable_weight_site_changed'
  | 'opposite_directions'
  | 'same_direction'
  | 'weight_changed_site_steady'
  | 'all_steady'
  | 'two_points'
  | 'weight_trend'
  | 'site_change'
  | 'workouts'
  | 'step_coverage'
  | 'insufficient';

export interface Point {
  date: CalendarDate;
  value: number;
}

/** One measured thing compared across a period: the evidence behind an insight. */
export interface MetricChange {
  /** `weight` or a site id. */
  metric: string;
  from: Point;
  to: Point;
  change: number;
  /** Observations between `from` and `to`, both included. */
  observations: number;
  /** True for a 7-day average of weight, false for single readings. */
  smoothed: boolean;
  /** Every point in the period, for the small chart. */
  series: Point[];
}

export interface Period {
  from: CalendarDate;
  to: CalendarDate;
}

export interface InsightFacts {
  metrics: MetricChange[];
  workouts?: { count: number; minutes: number | null; daysWithMinutes: number };
  steps?: { covered: number; days: number; average: number };
  needs?: string[];
}

export interface Insight {
  id: string;
  templateId: TemplateId;
  facts: InsightFacts;
  period: Period;
  limitations: string[];
  priority: number;
}

export interface Analysis {
  main: Insight;
  extra: Insight[];
}

// ── helpers ─────────────────────────────────────────────────────────────

const siteLabel = (id: string) => (id === 'weight' ? 'Weight' : SITES.find((s) => s.id === id)?.label ?? id);
const lower = (id: string) => siteLabel(id).toLowerCase();
const within = (date: CalendarDate, p: Period) => date >= p.from && date <= p.to;
const span = (a: CalendarDate, b: CalendarDate) => dayNumber(b) - dayNumber(a);

function nearest<T extends { date: CalendarDate }>(list: readonly T[], date: CalendarDate, tolerance: number): T | null {
  let best: T | null = null;
  let bestGap = Infinity;
  for (const item of list) {
    const gap = Math.abs(span(item.date, date));
    // On a tie the earlier point wins, so the same data always pairs the same way.
    if (gap <= tolerance && gap < bestGap) { best = item; bestGap = gap; }
  }
  return best;
}

interface WeightView {
  days: DailyMean[];
  smooth: (TrendPoint & { kg: number })[];
}

function weightView(data: ProgressData): WeightView {
  const days = dailyMeans(data.weight);
  const smooth = trailingMean(days, 7).filter((p): p is TrendPoint & { kg: number } => p.kg !== null);
  return { days, smooth };
}

/**
 * Weight at the two ends of a period: 7-day averages when both ends have
 * one and the windows do not overlap, otherwise the nearest single days.
 */
function weightChange(view: WeightView, from: CalendarDate, to: CalendarDate): MetricChange | null {
  const a = nearest(view.smooth, from, PAIR_TOLERANCE_DAYS);
  const b = nearest(view.smooth, to, PAIR_TOLERANCE_DAYS);
  if (a && b && span(a.date, b.date) >= MIN_SPAN_DAYS) {
    const period = { from: a.date, to: b.date };
    return {
      metric: 'weight', smoothed: true,
      from: { date: a.date, value: a.kg }, to: { date: b.date, value: b.kg }, change: b.kg - a.kg,
      observations: view.days.filter((d) => within(d.date, period)).length,
      series: view.smooth.filter((p) => within(p.date, period)).map((p) => ({ date: p.date, value: p.kg })),
    };
  }
  const da = nearest(view.days, from, 3);
  const db = nearest(view.days, to, 3);
  if (!da || !db || da === db) return null;
  const period = { from: da.date, to: db.date };
  return {
    metric: 'weight', smoothed: false,
    from: { date: da.date, value: da.kg }, to: { date: db.date, value: db.kg }, change: db.kg - da.kg,
    observations: view.days.filter((d) => within(d.date, period)).length,
    series: view.days.filter((d) => within(d.date, period)).map((d) => ({ date: d.date, value: d.kg })),
  };
}

function siteChange(site: string, list: readonly Observation[]): MetricChange | null {
  if (list.length < 2) return null;
  const first = list[0]!;
  const last = list[list.length - 1]!;
  return {
    metric: site, smoothed: false,
    from: { date: first.date, value: first.value }, to: { date: last.date, value: last.value },
    change: last.value - first.value, observations: list.length,
    series: list.map((o) => ({ date: o.date, value: o.value })),
  };
}

const weightStable = (w: MetricChange) => Math.abs(w.change) <= Math.abs(w.from.value) * WEIGHT_STABLE_FRACTION;
const siteMoved = (s: MetricChange) => Math.abs(s.change) >= SITE_CHANGE_CM - 1e-9;

const LIMIT_CAUSE = 'This compares numbers only. It cannot tell fat, muscle, water or a different way of measuring apart, so it says nothing about why.';
const LIMIT_THRESHOLDS = `"Stable" means the two 7-day weight averages differ by ${WEIGHT_STABLE_FRACTION * 100}% or less; a tape measurement "changed" at ${SITE_CHANGE_CM} cm (0.4 in) or more. These are starting rules for reading home measurements, not clinical thresholds.`;
const LIMIT_TWO_POINTS = 'Two dates show a difference, not a trend: a single weigh-in can be a kilo or so off the usual for reasons that pass by the next day.';

function insight(templateId: TemplateId, facts: InsightFacts, limitations: string[]): Insight {
  const dates = facts.metrics.flatMap((m) => [m.from.date, m.to.date]).sort();
  const period = { from: dates[0]!, to: dates[dates.length - 1]! };
  const linked = Math.min(facts.metrics.length, 3);
  const evidence = Math.min(10, facts.metrics.reduce((a, m) => a + m.observations, 0) / 2);
  const smoothed = facts.metrics.some((m) => m.smoothed) ? 10 : 0;
  // Ranked by how much evidence stands behind it and how many measures it links —
  // never by how big the change is.
  const base: Record<TemplateId, number> = {
    stable_weight_site_changed: 40, opposite_directions: 40, same_direction: 35, weight_changed_site_steady: 35,
    all_steady: 30, weight_trend: 25, site_change: 20, two_points: 15, workouts: 8, step_coverage: 6, insufficient: 0,
  };
  const priority = base[templateId] + linked * 10 + evidence + smoothed;
  const id = `${templateId}:${facts.metrics.map((m) => m.metric).join('+')}:${period.from}:${period.to}`;
  return { id, templateId, facts, period, limitations, priority };
}

// ── the rules ───────────────────────────────────────────────────────────

export function analyze(data: ProgressData): Analysis {
  const view = weightView(data);
  const found: Insight[] = [];
  const needs: string[] = [];
  const siteIds = SITES.map((s) => s.id).filter((id) => id !== 'weight' && (data.sites[id]?.length ?? 0) > 0);
  const pairedSites = new Set<string>();

  // Weight paired with each tape site, over the dates the site was measured.
  const pairs = new Map<TemplateId, { weight: MetricChange; sites: MetricChange[] }>();
  const rawPairs: MetricChange[] = [];
  let rawWeight: MetricChange | null = null;
  for (const id of siteIds) {
    const list = data.sites[id]!;
    if (view.days.length === 0) break;
    const first = view.days[0]!.date;
    const last = view.days[view.days.length - 1]!.date;
    const inside = list.filter((o) => span(first, o.date) >= -PAIR_TOLERANCE_DAYS && span(o.date, last) >= -PAIR_TOLERANCE_DAYS);
    if (inside.length < 2) {
      if (list.length >= 2) {
        needs.push(`Your ${lower(id)} measurements (${formatDate(list[0]!.date)} to ${formatDate(list[list.length - 1]!.date)}) and your weigh-ins (${formatDate(first)} to ${formatDate(last)}) barely overlap, so the two can't be compared over the same days.`);
      }
      continue;
    }
    const site = siteChange(id, inside)!;
    if (span(site.from.date, site.to.date) < MIN_SPAN_DAYS) continue;
    const weight = weightChange(view, site.from.date, site.to.date);
    if (!weight) {
      needs.push(`There are no weigh-ins within a few days of your first and last ${lower(id)} measurements, so the two can't be lined up.`);
      continue;
    }
    pairedSites.add(id);
    if (!weight.smoothed) { rawPairs.push(site); rawWeight ??= weight; continue; }
    const template: TemplateId = weightStable(weight)
      ? (siteMoved(site) ? 'stable_weight_site_changed' : 'all_steady')
      : siteMoved(site)
        ? (Math.sign(site.change) === Math.sign(weight.change) ? 'same_direction' : 'opposite_directions')
        : 'weight_changed_site_steady';
    const group = pairs.get(template);
    if (group) group.sites.push(site);
    else pairs.set(template, { weight, sites: [site] });
  }
  for (const [template, group] of pairs) {
    found.push(insight(template, { metrics: [group.weight, ...group.sites] }, [LIMIT_THRESHOLDS, LIMIT_CAUSE]));
  }
  if (rawWeight && rawPairs.length) {
    found.push(insight('two_points', { metrics: [rawWeight, ...rawPairs] }, [
      LIMIT_TWO_POINTS,
      'For a comparison that evens out day-to-day swings, weigh on at least 3 of the 7 days around each tape date.',
      LIMIT_CAUSE,
    ]));
  }

  // Weight on its own, when no pairing already speaks for it.
  if (pairs.size === 0 && !rawWeight) {
    if (view.smooth.length >= 2) {
      const w = weightChange(view, view.smooth[0]!.date, view.smooth[view.smooth.length - 1]!.date);
      if (w?.smoothed) found.push(insight('weight_trend', { metrics: [w] }, ['A 7-day average needs at least 3 weighed days in its window; days without a reading are left out, not filled in.', LIMIT_CAUSE]));
      else if (w) found.push(insight('two_points', { metrics: [w] }, [LIMIT_TWO_POINTS]));
    } else if (view.days.length >= 2) {
      const w = weightChange(view, view.days[0]!.date, view.days[view.days.length - 1]!.date);
      if (w) found.push(insight('two_points', { metrics: [w] }, [LIMIT_TWO_POINTS, 'For a trend, weigh on at least 3 days in a week, at the start and again a week or more later.']));
    } else if (view.days.length === 1) {
      needs.push('One weigh-in is a starting point, not a change: add another date.');
    }
  }

  // Tape sites that could not be paired with weight.
  const lone = siteIds.filter((id) => !pairedSites.has(id)).map((id) => siteChange(id, data.sites[id]!)).filter((m): m is MetricChange => m !== null && span(m.from.date, m.to.date) > 0);
  if (lone.length) found.push(insight(lone.length === 1 && lone[0]!.observations === 2 ? 'two_points' : 'site_change', { metrics: lone }, lone.every((m) => m.observations === 2) ? [LIMIT_TWO_POINTS.replace('a single weigh-in can be a kilo or so off', 'a single tape reading can be a centimetre or so off'), LIMIT_CAUSE] : [LIMIT_CAUSE]));
  for (const id of siteIds) {
    if ((data.sites[id]?.length ?? 0) === 1 && !pairedSites.has(id)) needs.push(`One ${lower(id)} measurement is a starting point: add another date to see a change.`);
  }

  // Activity, only over the period the body numbers cover and only if any was given.
  const body = found.filter((i) => i.facts.metrics.length > 0);
  const period = body.length
    ? { from: body.map((i) => i.period.from).sort()[0]!, to: body.map((i) => i.period.to).sort().reverse()[0]! }
    : null;
  if (period && data.workouts) {
    const inPeriod = data.workouts.filter((w) => within(w.date, period) && w.count > 0);
    const count = inPeriod.reduce((a, w) => a + w.count, 0);
    if (count > 0) {
      const withMinutes = inPeriod.filter((w) => w.minutes !== null);
      const minutes = withMinutes.length ? withMinutes.reduce((a, w) => a + (w.minutes ?? 0), 0) : null;
      found.push({ ...insight('workouts', { metrics: [], workouts: { count, minutes, daysWithMinutes: withMinutes.length } }, ['Counts what was logged. Workouts that were never recorded are not in it.']), period });
    }
  }
  if (period && data.steps) {
    const days = span(period.from, period.to) + 1;
    const logged = data.steps.filter((s) => within(s.date, period));
    if (logged.length) {
      const average = logged.reduce((a, s) => a + s.value, 0) / logged.length;
      found.push({ ...insight('step_coverage', { metrics: [], steps: { covered: logged.length, days, average } }, ['The average is over the days with a step count; days without one are left out, not counted as zero.']), period });
    }
  }

  found.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  const main = found.find((i) => i.facts.metrics.length > 0);
  if (!main) {
    if (needs.length === 0) needs.push('Enter at least two dates with the same measurement — weight, waist or any other area.');
    const today = (data.weight[0]?.date ?? Object.values(data.sites).find((l) => l?.length)?.[0]?.date ?? '1970-01-01') as CalendarDate;
    return {
      main: { id: 'insufficient', templateId: 'insufficient', facts: { metrics: [], needs }, period: { from: today, to: today }, limitations: [], priority: 0 },
      extra: [],
    };
  }
  const extra = found.filter((i) => i !== main).slice(0, 3);
  if (needs.length) main.limitations = [...main.limitations, ...needs];
  return { main, extra };
}
