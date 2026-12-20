import { parseCalendarDate, type CalendarDate } from '../dates';
import { KG_PER_LB, CM_PER_IN } from '../units';
import { type TagView } from './xml-scan';

/**
 * What the analyzer keeps from an Apple Health export: five kinds of data,
 * reduced on the spot to a date, a number and the name of the app or device
 * that recorded it. Every other record is counted and dropped without its
 * attributes being read — no heart rate, no location, no date of birth.
 */

export class NotHealthError extends Error {
  readonly code = 'not_health';
  constructor() {
    super('This XML file is not an Apple Health export: it does not start with <HealthData>.');
  }
}

export const KINDS = {
  HKQuantityTypeIdentifierBodyMass: 'weight',
  HKQuantityTypeIdentifierWaistCircumference: 'waist',
  HKQuantityTypeIdentifierBodyFatPercentage: 'bodyFat',
  HKQuantityTypeIdentifierStepCount: 'steps',
} as const;
export type Kind = (typeof KINDS)[keyof typeof KINDS] | 'workouts';
export const ALL_KINDS: readonly Kind[] = ['weight', 'waist', 'bodyFat', 'steps', 'workouts'];

/** More accepted records than this and the export is not one person's body data. */
export const MAX_RECORDS = 5_000_000;
/** Kept one by one (everything but steps, which are summed per day as they arrive). */
export const MAX_KEPT = 300_000;

const MASS: Record<string, number> = { kg: 1, g: 0.001, lb: KG_PER_LB, st: 6.35029318 };
const LENGTH: Record<string, number> = { cm: 1, mm: 0.1, m: 100, in: CM_PER_IN, ft: 30.48 };
const PLAUSIBLE = { weight: [20, 400], waist: [30, 300], steps: [0, 100_000] } as const;

export type SkipReason = 'bad_date' | 'bad_value' | 'unit' | 'duplicate' | 'implausible';

export interface KindSummary {
  accepted: number;
  skipped: Record<SkipReason, number>;
  units: Record<string, number>;
  sources: Record<string, number>;
  first: CalendarDate | null;
  last: CalendarDate | null;
}

export interface Sample {
  date: CalendarDate;
  value: number;
  source: string;
}

export interface WorkoutRecord {
  date: CalendarDate;
  type: string;
  minutes: number | null;
  source: string;
}

export interface HealthResult {
  summary: Record<Kind, KindSummary>;
  weight: Sample[];
  waist: Sample[];
  /** Percent (0–100), or empty when the file's values could not be read unambiguously. */
  bodyFat: Sample[];
  bodyFatNote: string | null;
  /** Steps summed per day, separately for each source. */
  steps: { source: string; days: [CalendarDate, number][] }[];
  workouts: WorkoutRecord[];
  /** Records of every other type, counted and not read. */
  otherRecords: number;
  /** Elements that are not records or workouts (the profile, activity rings, clinical records…), not read. */
  otherElements: number;
  readBytes: number;
}

function emptySummary(): KindSummary {
  // Null-prototype maps: a source named "__proto__" or "constructor" is just a name.
  return {
    accepted: 0, skipped: { bad_date: 0, bad_value: 0, unit: 0, duplicate: 0, implausible: 0 },
    units: Object.create(null) as Record<string, number>, sources: Object.create(null) as Record<string, number>, first: null, last: null,
  };
}

/**
 * `2026-03-01 07:12:44 +0100` → `2026-03-01`. The day is the one written in
 * the record, in the time zone it was recorded in: a weigh-in at 7:00 in
 * Tokyo stays on its Tokyo date wherever the person is now.
 */
export function recordDay(raw: string | null): CalendarDate | null {
  if (!raw) return null;
  const m = /^(\d{4}-\d{2}-\d{2})[ T]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?\s?(?:[+-]\d{2}:?\d{2}|Z)?$/.exec(raw.trim());
  return m ? parseCalendarDate(m[1]!) : null;
}

/** 53 bits of FNV-1a, for remembering millions of step records without keeping their text. */
function hash(text: string): number {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x5bd1e995) >>> 0;
  }
  return a * 2 ** 21 + (b & 0x1fffff);
}

/**
 * A set of 53-bit hashes in one Float64Array, open addressing. A plain Set
 * of numbers costs several times as much per entry, and an export can hold
 * a million step records that all need checking for exact duplicates.
 */
export class HashSet {
  private table = new Float64Array(1 << 16);
  private count = 0;

  has(h: number): boolean {
    const key = h + 1;
    const mask = this.table.length - 1;
    let i = (key % 4294967296) & mask;
    for (;;) {
      const at = this.table[i]!;
      if (at === 0) return false;
      if (at === key) return true;
      i = (i + 1) & mask;
    }
  }

  /** Adds `h`; false if it was already there. */
  add(h: number): boolean {
    const key = h + 1; // 0 marks an empty slot
    if ((this.count + 1) * 2 > this.table.length) this.grow();
    const mask = this.table.length - 1;
    let i = (key % 4294967296) & mask;
    for (;;) {
      const at = this.table[i]!;
      if (at === 0) { this.table[i] = key; this.count++; return true; }
      if (at === key) return false;
      i = (i + 1) & mask;
    }
  }

  private grow(): void {
    const old = this.table;
    this.table = new Float64Array(old.length * 2);
    this.count = 0;
    for (const key of old) if (key !== 0) this.add(key - 1);
  }
}

/**
 * Strings read out of the file are slices of a large chunk of it, and a
 * JavaScript engine may keep the whole chunk alive for as long as any slice
 * survives — a few thousand kept weigh-ins were holding hundreds of
 * megabytes. Everything kept goes through here: copied once into a string
 * of its own, then shared, since sources, units and dates repeat.
 */
class Interner {
  private map = new Map<string, string>();
  get(s: string): string {
    let kept = this.map.get(s);
    if (kept === undefined) {
      kept = (' ' + s).slice(1);
      this.map.set(kept, kept);
    }
    return kept;
  }
}

export class HealthCollector {
  readonly summary: Record<Kind, KindSummary> = { weight: emptySummary(), waist: emptySummary(), bodyFat: emptySummary(), steps: emptySummary(), workouts: emptySummary() };
  private weight: Sample[] = [];
  private waist: Sample[] = [];
  private bodyFatRaw: Sample[] = [];
  private steps = new Map<string, Map<CalendarDate, number>>();
  private workouts: WorkoutRecord[] = [];
  private seen = new HashSet();
  private seenSteps = new HashSet();
  private strings = new Interner();
  private accepted = 0;
  otherRecords = 0;
  otherElements = 0;

  constructor(private readonly wanted: ReadonlySet<Kind> = new Set(ALL_KINDS)) {}

  private sawRoot = false;

  /** For the scanner: every start tag in the file. */
  tag = (tag: TagView): void => {
    if (!this.sawRoot) {
      this.sawRoot = true;
      if (!tag.is('HealthData')) throw new NotHealthError();
      return;
    }
    if (tag.is('Record')) this.record(tag);
    else if (tag.is('Workout')) this.workout(tag);
    else if (!tag.is('MetadataEntry') && !tag.is('ExportDate') && !tag.is('WorkoutStatistics') && !tag.is('WorkoutEvent')) this.otherElements++;
  };

  private note(kind: Kind, s: KindSummary, date: CalendarDate, unit: string, source: string): void {
    date = this.strings.get(date) as CalendarDate;
    unit = this.strings.get(unit);
    source = this.strings.get(source);
    s.accepted++;
    s.units[unit] = (s.units[unit] ?? 0) + 1;
    s.sources[source] = (s.sources[source] ?? 0) + 1;
    if (!s.first || date < s.first) s.first = date;
    if (!s.last || date > s.last) s.last = date;
    this.accepted++;
    if (this.accepted > MAX_RECORDS) throw new RangeError(`More than ${MAX_RECORDS.toLocaleString('en-US')} records of the chosen kinds.`);
    if (kind !== 'steps' && this.weight.length + this.waist.length + this.bodyFatRaw.length + this.workouts.length > MAX_KEPT) {
      throw new RangeError(`More than ${MAX_KEPT.toLocaleString('en-US')} weight, waist, body fat and workout records.`);
    }
  }

  private record(tag: TagView): void {
    const type = tag.attr('type=');
    const kind = type && Object.hasOwn(KINDS, type) ? (KINDS as Record<string, Kind>)[type] : undefined;
    if (!kind || !this.wanted.has(kind)) { this.otherRecords++; return; }
    const s = this.summary[kind];
    const start = tag.attr('startDate=');
    const date = recordDay(start);
    if (!date) { s.skipped.bad_date++; return; }
    const unit = tag.attr('unit=') ?? '';
    const raw = tag.attr('value=');
    const value = raw !== null && /^-?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(raw.trim()) ? Number(raw) : NaN;
    if (!Number.isFinite(value)) { s.skipped.bad_value++; return; }
    const source = tag.attr('sourceName=') ?? 'Unknown source';
    const key = `${type}|${source}|${start}|${tag.attr('endDate=')}|${raw}|${unit}`;

    if (kind === 'steps') {
      if (unit !== 'count') { s.skipped.unit++; return; }
      if (value < PLAUSIBLE.steps[0] || value > PLAUSIBLE.steps[1]) { s.skipped.implausible++; return; }
      if (!this.seenSteps.add(hash(key))) { s.skipped.duplicate++; return; }
      this.note(kind, s, date, unit, source);
      const kept = this.strings.get(source);
      const days = this.steps.get(kept) ?? new Map<CalendarDate, number>();
      const day = this.strings.get(date) as CalendarDate;
      days.set(day, (days.get(day) ?? 0) + value);
      this.steps.set(kept, days);
      return;
    }

    const h = hash(key);
    if (this.seen.has(h)) { s.skipped.duplicate++; return; }
    if (kind === 'weight' || kind === 'waist') {
      const table = kind === 'weight' ? MASS : LENGTH;
      const factor = Object.hasOwn(table, unit) ? table[unit] : undefined;
      if (factor === undefined) { s.skipped.unit++; return; }
      const canonical = value * factor;
      const [lo, hi] = PLAUSIBLE[kind];
      if (canonical < lo || canonical > hi) { s.skipped.implausible++; return; }
      this.seen.add(h);
      this.note(kind, s, date, unit, source);
      (kind === 'weight' ? this.weight : this.waist).push({ date: this.strings.get(date) as CalendarDate, value: canonical, source: this.strings.get(source) });
      return;
    }
    // Body fat: kept raw, read once the whole file has been seen.
    if (unit !== '%') { s.skipped.unit++; return; }
    if (value <= 0 || value > 100) { s.skipped.implausible++; return; }
    this.seen.add(h);
    this.note(kind, s, date, unit, source);
    this.bodyFatRaw.push({ date: this.strings.get(date) as CalendarDate, value, source: this.strings.get(source) });
  }

  private workout(tag: TagView): void {
    if (!this.wanted.has('workouts')) { this.otherElements++; return; }
    const s = this.summary.workouts;
    const start = tag.attr('startDate=');
    const date = recordDay(start);
    if (!date) { s.skipped.bad_date++; return; }
    const source = tag.attr('sourceName=') ?? 'Unknown source';
    const rawType = tag.attr('workoutActivityType=') ?? '';
    const duration = tag.attr('duration=');
    const unit = tag.attr('durationUnit=') ?? '';
    const key = `W|${rawType}|${source}|${start}|${tag.attr('endDate=')}|${duration}|${unit}`;
    const h = hash(key);
    if (this.seen.has(h)) { s.skipped.duplicate++; return; }
    let minutes: number | null = null;
    if (duration !== null) {
      const v = Number(duration);
      const factor = unit === 'min' ? 1 : unit === 's' ? 1 / 60 : unit === 'hr' || unit === 'h' ? 60 : null;
      if (Number.isFinite(v) && v >= 0 && factor !== null && v * factor <= 24 * 60) minutes = v * factor;
    }
    this.seen.add(h);
    this.note('workouts', s, date, unit || 'none', source);
    this.workouts.push({ date: this.strings.get(date) as CalendarDate, type: this.strings.get(workoutName(rawType)), minutes, source: this.strings.get(source) });
  }

  result(readBytes: number): HealthResult {
    const { samples, note } = readBodyFat(this.bodyFatRaw);
    return {
      summary: this.summary,
      weight: this.weight,
      waist: this.waist,
      bodyFat: samples,
      bodyFatNote: note,
      steps: [...this.steps.entries()].map(([source, days]) => ({ source, days: [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1)) })),
      workouts: this.workouts,
      otherRecords: this.otherRecords,
      otherElements: this.otherElements,
      readBytes,
    };
  }
}

/**
 * HealthKit stores body fat as a fraction and the export writes it with a
 * "%" unit, so 23 % appears as 0.23 — but files edited or written by other
 * tools may hold 23. Read as a fraction only when every value is at most 1,
 * as a percentage only when every value is above 1; a mix is not guessed at.
 */
export function readBodyFat(raw: readonly Sample[]): { samples: Sample[]; note: string | null } {
  if (raw.length === 0) return { samples: [], note: null };
  const fractions = raw.every((s) => s.value <= 1);
  const percents = raw.every((s) => s.value > 1);
  if (fractions) return { samples: raw.map((s) => ({ ...s, value: s.value * 100 })).filter((s) => s.value >= 1 && s.value <= 75), note: null };
  if (percents) return { samples: raw.filter((s) => s.value <= 75), note: null };
  return { samples: [], note: 'Body fat values in this file mix fractions (like 0.23) and percentages (like 23), so they were left out rather than guessed.' };
}

/** `HKWorkoutActivityTypeTraditionalStrengthTraining` → `Traditional strength training`. */
export function workoutName(raw: string): string {
  const stem = raw.replace(/^HKWorkoutActivityType/, '');
  if (!stem) return 'Workout';
  const words = stem.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
