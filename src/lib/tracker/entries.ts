import { type CalendarDate } from '../dates';
import { SITES, csvColumn } from '../measurements';
import { toCsv, type Cell } from '../export/csv';

/** One measuring session. Values are canonical (kg, cm); a missing site is absent, never zero. */
export interface Entry {
  id: string;
  date: CalendarDate;
  label: string;
  values: Partial<Record<string, number>>;
}

export const LABEL_MAX = 40;
/** Large enough for years of daily entries, small enough to keep the page quick. */
export const MAX_ENTRIES = 5000;

let counter = 0;
export function newId(): string {
  counter += 1;
  return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function sortEntries(entries: readonly Entry[], newestFirst: boolean): Entry[] {
  return [...entries].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1) * (newestFirst ? -1 : 1));
}

export function measuredCount(entry: Entry): number {
  return SITES.filter((s) => typeof entry.values[s.id] === 'number').length;
}

/** The universal CSV v1 columns, plus `label` last for the tracker's own note. */
export const CSV_V1 = ['date', ...SITES.map(csvColumn), 'steps', 'workouts_count', 'workout_minutes'];

export function entriesToCsv(entries: readonly Entry[]): string {
  const header = [...CSV_V1, 'label'];
  const rows: Cell[][] = sortEntries(entries, false).map((e) => [
    e.date,
    ...SITES.map((s) => e.values[s.id] ?? null),
    null, null, null,
    e.label || null,
  ]);
  return toCsv(header, rows, new Set(['label']));
}
