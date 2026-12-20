import type { CalendarDate } from '../dates';
import { daysBetween } from '../dates';
import type { MeasurementSite } from '../measurements';

/** One set of readings taken on one day, in kilograms and centimetres. */
export interface Snapshot {
  date: CalendarDate | null;
  values: Record<string, number | null | undefined>;
}

export type SiteComparison =
  | {
      site: MeasurementSite;
      status: 'compared';
      earlier: number;
      later: number;
      /** later − earlier, canonical units. */
      change: number;
      /** 100 × change / earlier, or null when the baseline cannot carry a percentage. */
      percent: number | null;
    }
  | { site: MeasurementSite; status: 'insufficient'; earlier: number | null; later: number | null };

export interface Comparison {
  /** Days from the earlier set to the later one; null without both dates. */
  days: number | null;
  /** True when the "earlier" date is after the "later" one. */
  reversed: boolean;
  rows: SiteComparison[];
}

function finite(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Compares two sets site by site. Only sites measured on both days are
 * compared; nothing is added up across sites — a centimetre off the waist
 * and one on the calf are not two "lost centimetres". No direction is
 * marked good or bad: what a change means depends on the person's goal,
 * which this function does not know.
 */
export function compareSnapshots(
  earlier: Snapshot,
  later: Snapshot,
  sites: readonly MeasurementSite[],
): Comparison {
  const days = earlier.date && later.date ? daysBetween(earlier.date, later.date) : null;
  const rows = sites.map((site): SiteComparison => {
    const a = earlier.values[site.id];
    const b = later.values[site.id];
    if (!finite(a) || !finite(b)) {
      return { site, status: 'insufficient', earlier: finite(a) ? a : null, later: finite(b) ? b : null };
    }
    const change = b - a;
    return { site, status: 'compared', earlier: a, later: b, change, percent: a > 0 ? (100 * change) / a : null };
  });
  return { days, reversed: days !== null && days < 0, rows };
}
