import { formatDate } from '../dates';
import { formatChange } from '../format';
import { SITES } from '../measurements';
import { fromCanonical, roundForDisplay, unitLabel, type UnitSystem } from '../units';
import { WEIGHT_STABLE_FRACTION, type Insight, type MetricChange } from './rules';

/**
 * The words for each insight. Rules produce facts; only this file turns
 * them into English, so another language is another copy of this file.
 * Changes are written with a sign ("−2 cm", "+2 cm") so a loss and a gain
 * read the same way.
 */

export interface Rendered {
  headline: string;
  details: string[];
}

const quantityOf = (metric: string) => (metric === 'weight' ? 'mass' : 'length') as 'mass' | 'length';
export const metricLabel = (metric: string) => (metric === 'weight' ? 'Weight' : SITES.find((s) => s.id === metric)?.label ?? metric);
const lower = (metric: string) => metricLabel(metric).toLowerCase();

export function valueText(metric: string, value: number, units: UnitSystem): string {
  const q = quantityOf(metric);
  return `${roundForDisplay(fromCanonical(value, q, units))} ${unitLabel(q, units)}`;
}

export function changeText(metric: string, change: number, units: UnitSystem): string {
  const q = quantityOf(metric);
  return `${formatChange(fromCanonical(change, q, units))} ${unitLabel(q, units)}`;
}

/** "waist", "waist and hips", "waist, hips and chest". */
function list(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function direction(change: number): string {
  return change < 0 ? 'down' : 'up';
}

/** One line per measure: what it was, what it became, over which dates. */
export function evidenceLine(m: MetricChange, units: UnitSystem): string {
  const what = m.metric === 'weight' && m.smoothed ? '7-day average weight' : metricLabel(m.metric);
  return `${what}: ${valueText(m.metric, m.from.value, units)} on ${formatDate(m.from.date)} → ${valueText(m.metric, m.to.value, units)} on ${formatDate(m.to.date)} (${changeText(m.metric, m.change, units)}).`;
}

export function render(insight: Insight, units: UnitSystem): Rendered {
  const { facts, period } = insight;
  const metrics = facts.metrics;
  const weight = metrics.find((m) => m.metric === 'weight');
  const sites = metrics.filter((m) => m.metric !== 'weight');
  const siteNames = list(sites.map((m) => lower(m.metric)));
  const plural = sites.length > 1 ? 'measurements' : 'measurement';
  const details = metrics.map((m) => evidenceLine(m, units));
  const from = formatDate(period.from);
  const to = formatDate(period.to);

  switch (insight.templateId) {
    case 'stable_weight_site_changed':
      return { headline: `Your recorded weight was relatively stable while your ${siteNames} ${plural} changed.`, details };
    case 'opposite_directions':
      return { headline: `Your ${siteNames} ${plural} and your weight moved in different directions.`, details };
    case 'same_direction':
      return { headline: `Your weight and your ${siteNames} ${plural} both went ${direction(weight!.change)}.`, details };
    case 'weight_changed_site_steady':
      return { headline: `Your 7-day average weight went ${direction(weight!.change)} by ${changeText('weight', Math.abs(weight!.change), units).replace('+', '')}, while your ${siteNames} stayed within ${units === 'metric' ? '1 cm' : '0.4 in'}.`, details };
    case 'all_steady':
      return { headline: `Your weight and your ${siteNames} ${plural} both held steady.`, details };
    case 'weight_trend':
      if (Math.abs(weight!.change) <= Math.abs(weight!.from.value) * WEIGHT_STABLE_FRACTION) {
        return { headline: `Your 7-day average weight held steady between ${formatDate(weight!.from.date)} and ${formatDate(weight!.to.date)}: ${valueText('weight', weight!.from.value, units)} at the start, ${valueText('weight', weight!.to.value, units)} at the end.`, details };
      }
      return { headline: `Your 7-day average weight changed by ${changeText('weight', weight!.change, units)} between ${formatDate(weight!.from.date)} and ${formatDate(weight!.to.date)}.`, details };
    case 'two_points': {
      // "your weight changed by −1.2 kg and your waist by −2 cm"
      const parts = metrics.map((m, i) => `your ${lower(m.metric)}${i === 0 ? ' changed' : ''} by ${changeText(m.metric, m.change, units)}`);
      return { headline: `Between ${from} and ${to}, ${list(parts)}.`, details };
    }
    case 'site_change': {
      const parts = sites.map((m) => `${lower(m.metric)} ${changeText(m.metric, m.change, units)}`);
      return { headline: `Between ${from} and ${to}, your ${plural} changed: ${list(parts)}.`, details };
    }
    case 'workouts': {
      const w = facts.workouts!;
      const minutes = w.minutes !== null ? ` Where a duration was logged (${w.daysWithMinutes} ${w.daysWithMinutes === 1 ? 'day' : 'days'}), it adds up to ${Math.round(w.minutes)} minutes.` : '';
      return { headline: `You recorded ${w.count} ${w.count === 1 ? 'workout' : 'workouts'} over this period.`, details: [`${from} to ${to}.${minutes}`] };
    }
    case 'step_coverage': {
      const s = facts.steps!;
      return {
        headline: `Your step logs cover ${s.covered} of ${s.days} days in this period.`,
        details: [`On those days you logged ${Math.round(s.average).toLocaleString('en-US')} steps on average (${from} to ${to}).`],
      };
    }
    case 'insufficient':
      return { headline: 'There isn’t enough to compare yet.', details: facts.needs ?? [] };
  }
}
