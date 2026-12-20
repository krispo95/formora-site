import { type CalendarDate } from '../dates';
import { type Reading } from '../calculations/weight-trend';
import { type Entry } from '../tracker/entries';
import { type ActivityRow } from '../tracker/import';

/**
 * Everything the analyzers read, in canonical units. Steps and workouts are
 * `null` when the person gave none at all — which is different from an empty
 * list, and very different from zero.
 */
export interface Observation {
  date: CalendarDate;
  value: number;
}

export interface WorkoutDay {
  date: CalendarDate;
  count: number;
  /** Null when the source gave a count but no duration. */
  minutes: number | null;
}

export interface ProgressData {
  /** Kilograms; several readings on one day are allowed and averaged later. */
  weight: Reading[];
  /** Centimetres, by site id (`waist`, `hips`, …), one value per date. */
  sites: Partial<Record<string, Observation[]>>;
  /** Steps per day, from one source. */
  steps: Observation[] | null;
  workouts: WorkoutDay[] | null;
}

export function emptyData(): ProgressData {
  return { weight: [], sites: {}, steps: null, workouts: null };
}

export interface BuildNotes {
  /** Dates where a site had more than one value; the later row was used. */
  siteDuplicates: number;
}

/**
 * Tracker entries (or CSV rows) to analyzer data. Weight keeps every reading;
 * a body site keeps one value per date — the later one — because averaging
 * two tape readings hides that one of them was probably taken differently.
 */
export function fromEntries(entries: readonly Entry[], activity: readonly ActivityRow[] = []): { data: ProgressData; notes: BuildNotes } {
  const data = emptyData();
  let siteDuplicates = 0;
  const sites = new Map<string, Map<CalendarDate, number>>();
  for (const entry of entries) {
    for (const [site, value] of Object.entries(entry.values)) {
      if (typeof value !== 'number') continue;
      if (site === 'weight') { data.weight.push({ date: entry.date, kg: value }); continue; }
      const byDate = sites.get(site) ?? new Map<CalendarDate, number>();
      if (byDate.has(entry.date)) siteDuplicates++;
      byDate.set(entry.date, value);
      sites.set(site, byDate);
    }
  }
  for (const [site, byDate] of sites) {
    data.sites[site] = [...byDate.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, value]) => ({ date, value }));
  }

  const steps = new Map<CalendarDate, number>();
  const workouts = new Map<CalendarDate, WorkoutDay>();
  let sawWorkoutColumn = false;
  for (const row of activity) {
    if (row.steps !== undefined) steps.set(row.date, row.steps);
    if (row.workouts !== undefined || row.minutes !== undefined) {
      sawWorkoutColumn = true;
      // Minutes without a count mean at least one workout that day.
      const count = row.workouts ?? (row.minutes !== undefined && row.minutes > 0 ? 1 : 0);
      workouts.set(row.date, { date: row.date, count, minutes: row.minutes ?? null });
    }
  }
  if (steps.size) data.steps = [...steps.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, value]) => ({ date, value }));
  if (sawWorkoutColumn) data.workouts = [...workouts.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  return { data, notes: { siteDuplicates } };
}

export function hasAnyBodyData(data: ProgressData): boolean {
  return data.weight.length > 0 || Object.values(data.sites).some((list) => (list?.length ?? 0) > 0);
}
