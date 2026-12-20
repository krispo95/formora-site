import { parseCsv } from '../csv/parse';
import { parseCalendarDate, type CalendarDate } from '../dates';
import { SITES, PLAUSIBLE } from '../measurements';
import { toCanonical, type Quantity, type UnitSystem } from '../units';
import { LABEL_MAX, MAX_ENTRIES, type Entry, newId } from './entries';

/**
 * Turns a CSV file into tracker entries, with a report of everything that
 * was read, guessed, skipped or ignored — shown to the person before
 * anything replaces their history.
 */

export const MAX_FILE_BYTES = 2 * 1024 * 1024;

export type DateOrder = 'mdy' | 'dmy';

export interface ImportOptions {
  /** Units for columns whose header does not name one. */
  units: UnitSystem;
  /** How to read dates like 03/04/2026, when the file does not settle it. */
  dateOrder: DateOrder | null;
  /** Read steps and workout columns too (the analyzers do; the tracker does not). */
  activity?: boolean;
}

export interface ColumnMap {
  index: number;
  header: string;
  site: string;
  quantity: Quantity;
  unit: UnitSystem;
  /** True when the header did not name a unit and `options.units` was used. */
  assumedUnit: boolean;
}

export interface ActivityRow {
  date: CalendarDate;
  steps?: number;
  workouts?: number;
  minutes?: number;
}

export type ActivityKey = 'steps' | 'workouts' | 'minutes';

/** What a day of activity can plausibly hold, to catch a typo or a misread column. */
const ACTIVITY_BOUNDS: Record<ActivityKey, { max: number; whole: boolean; label: string }> = {
  steps: { max: 200_000, whole: true, label: 'steps' },
  workouts: { max: 20, whole: true, label: 'workouts' },
  minutes: { max: 1440, whole: false, label: 'workout minutes' },
};

export interface ImportReport {
  entries: Entry[];
  columns: ColumnMap[];
  dateColumn: string | null;
  labelColumn: string | null;
  /** Headers recognised but not used by the tracker (steps, workouts). */
  unused: string[];
  /** Steps and workouts by row, for the tools that read them; never zero-filled. */
  activity: ActivityRow[];
  /** Headers not recognised at all. */
  unknown: string[];
  /** Row-level problems, already capped for display. */
  problems: string[];
  problemCount: number;
  skippedRows: number;
  /** Set when slash dates are ambiguous and no order was chosen. */
  needsDateOrder: boolean;
  /** A reason the file cannot be imported at all. */
  fatal: string | null;
}

const ALIASES: Record<string, string> = {
  date: 'date', day: 'date', measured_on: 'date', measurement_date: 'date', timestamp: 'date', datetime: 'date',
  datum: 'date', fecha: 'date', data: 'date',
  weight: 'weight', body_weight: 'weight', bodyweight: 'weight', body_mass: 'weight', mass: 'weight',
  waist: 'waist', waist_circumference: 'waist',
  hips: 'hips', hip: 'hips', hip_circumference: 'hips',
  chest: 'chest', bust: 'chest',
  shoulders: 'shoulders', shoulder: 'shoulders',
  neck: 'neck',
  upper_arm_left: 'upper_arm_left', left_upper_arm: 'upper_arm_left', left_arm: 'upper_arm_left', arm_left: 'upper_arm_left',
  left_bicep: 'upper_arm_left', bicep_left: 'upper_arm_left', left_biceps: 'upper_arm_left', biceps_left: 'upper_arm_left',
  upper_arm_right: 'upper_arm_right', right_upper_arm: 'upper_arm_right', right_arm: 'upper_arm_right', arm_right: 'upper_arm_right',
  right_bicep: 'upper_arm_right', bicep_right: 'upper_arm_right', right_biceps: 'upper_arm_right', biceps_right: 'upper_arm_right',
  thigh_left: 'thigh_left', left_thigh: 'thigh_left', thigh_right: 'thigh_right', right_thigh: 'thigh_right',
  calf_left: 'calf_left', left_calf: 'calf_left', calf_right: 'calf_right', right_calf: 'calf_right',
  label: 'label', note: 'label', notes: 'label', comment: 'label', comments: 'label',
  steps: 'steps', step_count: 'steps', workouts_count: 'workouts', workouts: 'workouts', workout_count: 'workouts',
  workout_minutes: 'minutes', workout_duration: 'minutes', exercise_minutes: 'minutes',
};

const UNIT_WORDS: Record<string, UnitSystem> = { kg: 'metric', kgs: 'metric', cm: 'metric', lb: 'us', lbs: 'us', in: 'us', inch: 'us', inches: 'us' };

/** `Weight (kg)`, `weight_kg`, `Waist cm` → { key: 'weight', unit: 'metric' }. */
export function readHeader(raw: string): { key: string | null; unit: UnitSystem | null } {
  let text = raw.replace(/^\uFEFF/, '').trim().toLowerCase();
  // The normaliser below keeps only Latin letters, so a Russian header is matched first.
  if (text === 'дата') return { key: 'date', unit: null };
  let unit: UnitSystem | null = null;
  const paren = /\(([^)]*)\)|\[([^\]]*)\]/.exec(text);
  if (paren) {
    const word = (paren[1] ?? paren[2] ?? '').trim();
    if (UNIT_WORDS[word]) unit = UNIT_WORDS[word]!;
    text = text.replace(paren[0], ' ');
  }
  let words = text.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const suffix = /_(kg|kgs|cm|lb|lbs|in|inch|inches)$/.exec(words);
  if (suffix) { unit = UNIT_WORDS[suffix[1]!]!; words = words.slice(0, -suffix[0].length); }
  return { key: ALIASES[words] ?? null, unit };
}

/** Accepts ISO dates (and ISO date-times), Y/M/D, D.M.Y, and slash dates in the given order. */
export function readDate(raw: string, order: DateOrder | null): CalendarDate | 'ambiguous' | null {
  const text = raw.trim();
  const pad = (n: string) => n.padStart(2, '0');
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(text);
  if (m) return parseCalendarDate(`${m[1]}-${pad(m[2]!)}-${pad(m[3]!)}`);
  m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text);
  if (m) return parseCalendarDate(`${m[3]}-${pad(m[2]!)}-${pad(m[1]!)}`);
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    const resolved: DateOrder | null = a > 12 ? 'dmy' : b > 12 ? 'mdy' : order;
    if (!resolved) return 'ambiguous';
    return resolved === 'mdy' ? parseCalendarDate(`${m[3]}-${pad(m[1]!)}-${pad(m[2]!)}`) : parseCalendarDate(`${m[3]}-${pad(m[2]!)}-${pad(m[1]!)}`);
  }
  return null;
}

/** A number in either decimal style; thousands separators are not accepted. */
function readNumber(raw: string, delimiter: ',' | ';'): number | null {
  let text = raw.trim();
  if (!text) return null;
  // In a semicolon file a comma is the decimal mark; in a comma file it could only arrive quoted.
  if (delimiter === ';' || /^-?\d+,\d+$/.test(text)) text = text.replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(text)) return NaN;
  return Number(text);
}

export function importCsv(text: string, options: ImportOptions): ImportReport {
  const report: ImportReport = {
    entries: [], columns: [], dateColumn: null, labelColumn: null, unused: [], activity: [], unknown: [],
    problems: [], problemCount: 0, skippedRows: 0, needsDateOrder: false, fatal: null,
  };
  const problem = (message: string) => {
    report.problemCount++;
    if (report.problems.length < 20) report.problems.push(message);
  };

  const { delimiter, rows } = parseCsv(text);
  if (rows.length < 2) { report.fatal = 'The file has no rows under its header.'; return report; }
  if (rows.length - 1 > MAX_ENTRIES) { report.fatal = `The file has ${rows.length - 1} rows; the tracker takes up to ${MAX_ENTRIES}.`; return report; }

  const header = rows[0]!;
  let dateIndex = -1, labelIndex = -1;
  const activityColumns: { index: number; key: ActivityKey; header: string }[] = [];
  header.forEach((raw, index) => {
    const { key, unit } = readHeader(raw);
    const name = raw.trim();
    if (key === 'date' && dateIndex < 0) { dateIndex = index; report.dateColumn = name; }
    else if (key === 'label' && labelIndex < 0) { labelIndex = index; report.labelColumn = name; }
    else if (key === 'steps' || key === 'workouts' || key === 'minutes') {
      if (!activityColumns.some((c) => c.key === key)) activityColumns.push({ index, key, header: name });
      report.unused.push(name);
    }
    else if (key && !report.columns.some((c) => c.site === key)) {
      const site = SITES.find((s) => s.id === key)!;
      report.columns.push({ index, header: name, site: key, quantity: site.quantity, unit: unit ?? options.units, assumedUnit: unit === null });
    } else if (name) report.unknown.push(name);
  });
  if (dateIndex < 0) { report.fatal = 'No date column was found. Name one of the columns "date".'; return report; }
  if (report.columns.length === 0 && (!options.activity || activityColumns.length === 0)) {
    report.fatal = 'No measurement columns were recognised. Use headers like weight_kg or waist_cm.';
    return report;
  }

  rows.slice(1).forEach((row, i) => {
    const line = i + 2;
    const date = readDate(row[dateIndex] ?? '', options.dateOrder);
    if (date === 'ambiguous') { report.needsDateOrder = true; report.skippedRows++; return; }
    if (!date) { problem(`Row ${line}: "${(row[dateIndex] ?? '').slice(0, 24)}" is not a date, so the row was skipped.`); report.skippedRows++; return; }
    const values: Partial<Record<string, number>> = {};
    for (const col of report.columns) {
      const value = readNumber(row[col.index] ?? '', delimiter);
      if (value === null) continue;
      const canonical = Number.isFinite(value) ? toCanonical(value, col.quantity, col.unit) : NaN;
      const bounds = PLAUSIBLE[col.quantity];
      if (!Number.isFinite(canonical) || canonical < bounds.min || canonical > bounds.max) {
        problem(`Row ${line}, ${col.header}: "${(row[col.index] ?? '').slice(0, 24)}" is not a plausible value and was left empty.`);
        continue;
      }
      values[col.site] = canonical;
    }
    if (options.activity && activityColumns.length) {
      const day: ActivityRow = { date };
      for (const col of activityColumns) {
        const value = readNumber(row[col.index] ?? '', delimiter);
        if (value === null) continue;
        const bounds = ACTIVITY_BOUNDS[col.key];
        if (!Number.isFinite(value) || value < 0 || value > bounds.max || (bounds.whole && !Number.isInteger(value))) {
          problem(`Row ${line}, ${col.header}: "${(row[col.index] ?? '').slice(0, 24)}" is not a plausible number of ${bounds.label} and was left empty.`);
          continue;
        }
        day[col.key] = value;
      }
      if (Object.keys(day).length > 1) report.activity.push(day);
    }
    if (Object.keys(values).length === 0) { report.skippedRows++; return; }
    const label = labelIndex >= 0 ? (row[labelIndex] ?? '').trim().slice(0, LABEL_MAX) : '';
    report.entries.push({ id: newId(), date, label, values });
  });
  if (report.needsDateOrder) { report.entries = []; report.activity = []; }
  return report;
}

export type DuplicateRule = 'keep' | 'replace';

/**
 * Adds imported entries to a history. An imported entry on a date the
 * history already has either gives way to the existing one or replaces it,
 * as the person chose; nothing is averaged.
 */
export function mergeEntries(existing: readonly Entry[], imported: readonly Entry[], rule: DuplicateRule): { entries: Entry[]; added: number; replaced: number; kept: number } {
  const byDate = new Map(existing.map((e) => [e.date, e] as const));
  const out = [...existing];
  let added = 0, replaced = 0, kept = 0;
  for (const entry of imported) {
    const clash = byDate.get(entry.date);
    if (!clash) { out.push(entry); byDate.set(entry.date, entry); added++; continue; }
    if (rule === 'keep') { kept++; continue; }
    out[out.indexOf(clash)] = { ...entry, id: clash.id };
    byDate.set(entry.date, entry);
    replaced++;
  }
  return { entries: out, added, replaced, kept };
}
