import { parseCalendarDate, type CalendarDate } from '../dates';
import { toCsv } from '../export/csv';

/**
 * A log of injections a person actually took — nothing more. The dose is
 * kept exactly as typed, with the unit they picked; multi-dose pens print
 * their total contents rather than the dose, so the page asks for the dose
 * injected, as on the prescription or the pen's dose counter;
 * nothing is converted, suggested, scheduled or checked against anything.
 */

export const DOSE_UNITS = ['mg', 'mcg', 'units', 'mL'] as const;
export type DoseUnit = (typeof DOSE_UNITS)[number];

export const SITES = ['Abdomen, left', 'Abdomen, right', 'Thigh, left', 'Thigh, right', 'Upper arm, left', 'Upper arm, right', 'Other'] as const;

export const NAME_MAX = 40;
export const NOTE_MAX = 140;
export const MAX_ENTRIES = 3000;

export interface Injection {
  id: string;
  date: CalendarDate;
  /** `HH:MM`, or empty when not given. */
  time: string;
  medicine: string;
  /** The amount as the person typed it, normalised only to a dot decimal ("0.25"). */
  dose: string;
  unit: DoseUnit;
  site: string;
  note: string;
}

export interface WeightEntry {
  id: string;
  date: CalendarDate;
  kg: number;
}

export interface Glp1Data {
  injections: Injection[];
  weights: WeightEntry[];
}

export interface DraftInput {
  date: string;
  time: string;
  medicine: string;
  dose: string;
  unit: string;
  site: string;
  note: string;
}

export type FieldError = 'date' | 'time' | 'dose' | 'unit' | 'site';

/**
 * Checks the form. The dose must be a positive number in plain decimal
 * notation — but it is stored as the text that was typed, so "0.25" stays
 * "0.25" and is never rounded or turned into another unit.
 */
export function readDraft(input: DraftInput, id: string): { injection: Injection | null; errors: FieldError[] } {
  const errors: FieldError[] = [];
  const date = parseCalendarDate(input.date);
  if (!date) errors.push('date');
  const time = input.time.trim();
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errors.push('time');
  const dose = input.dose.trim().replace(',', '.');
  if (!/^\d{1,4}(\.\d{1,4})?$/.test(dose) || Number(dose) <= 0) errors.push('dose');
  if (!(DOSE_UNITS as readonly string[]).includes(input.unit)) errors.push('unit');
  if (input.site && !(SITES as readonly string[]).includes(input.site)) errors.push('site');
  if (errors.length) return { injection: null, errors };
  return {
    injection: {
      id, date: date!, time, dose, unit: input.unit as DoseUnit, site: input.site,
      medicine: input.medicine.trim().slice(0, NAME_MAX),
      note: input.note.trim().slice(0, NOTE_MAX),
    },
    errors,
  };
}

export function sortInjections(list: readonly Injection[]): Injection[] {
  return [...list].sort((a, b) => (`${b.date} ${b.time}` < `${a.date} ${a.time}` ? -1 : `${b.date} ${b.time}` > `${a.date} ${a.time}` ? 1 : 0));
}

export function injectionsCsv(list: readonly Injection[]): string {
  // The dose goes out as the typed text so nothing is reformatted; medicine,
  // site and note are free text and get defused against formulas.
  return toCsv(
    ['date', 'time', 'medicine', 'dose', 'unit', 'site', 'note'],
    [...sortInjections(list)].reverse().map((i) => [i.date, i.time || null, i.medicine || null, i.dose, i.unit, i.site || null, i.note || null]),
    new Set(['medicine', 'note']),
  );
}

export function isGlp1Data(value: unknown): value is Glp1Data {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<Glp1Data>;
  return Array.isArray(v.injections) && Array.isArray(v.weights)
    && v.injections.every((i) => typeof i?.id === 'string' && typeof i.dose === 'string' && (DOSE_UNITS as readonly string[]).includes(i.unit) && parseCalendarDate(i.date) !== null)
    && v.weights.every((w) => typeof w?.id === 'string' && typeof w.kg === 'number' && parseCalendarDate(w.date) !== null);
}
