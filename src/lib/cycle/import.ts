import { parseCsv } from '../csv/parse';
import { type CalendarDate } from '../dates';
import { PLAUSIBLE } from '../measurements';
import { toCanonical, type UnitSystem } from '../units';
import { readDate, readHeader, type DateOrder } from '../tracker/import';
import { type Reading } from '../calculations/weight-trend';

/**
 * CSV for the cycle tracker: a date column, an optional weight column and
 * an optional period-start column (1 / yes / true / x on the days a period
 * started). Either column may be empty on a row.
 */

export interface CycleImport {
  readings: Reading[];
  starts: CalendarDate[];
  problems: string[];
  problemCount: number;
  needsDateOrder: boolean;
  fatal: string | null;
}

const START_HEADERS = new Set(['period_start', 'period', 'period_started', 'cycle_start', 'menstruation_start', 'menstruation', 'period_day_1']);
const TRUE = new Set(['1', 'yes', 'y', 'true', 'x', 'start']);
const FALSE = new Set(['', '0', 'no', 'n', 'false']);

export function importCycleCsv(text: string, units: UnitSystem, dateOrder: DateOrder | null): CycleImport {
  const out: CycleImport = { readings: [], starts: [], problems: [], problemCount: 0, needsDateOrder: false, fatal: null };
  const problem = (m: string) => { out.problemCount++; if (out.problems.length < 20) out.problems.push(m); };
  const { delimiter, rows } = parseCsv(text);
  if (rows.length < 2) { out.fatal = 'The file has no rows under its header.'; return out; }
  if (rows.length > 5001) { out.fatal = 'The file has more than 5,000 rows.'; return out; }
  let dateCol = -1, weightCol = -1, startCol = -1;
  let weightUnit: UnitSystem = units;
  rows[0]!.forEach((raw, i) => {
    const norm = raw.replace(/^﻿/, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const { key, unit } = readHeader(raw);
    if (key === 'date' && dateCol < 0) dateCol = i;
    else if (key === 'weight' && weightCol < 0) { weightCol = i; weightUnit = unit ?? units; }
    else if (START_HEADERS.has(norm) && startCol < 0) startCol = i;
  });
  if (dateCol < 0) { out.fatal = 'No date column was found. Name one of the columns "date".'; return out; }
  if (weightCol < 0 && startCol < 0) { out.fatal = 'No weight or period_start column was found.'; return out; }

  rows.slice(1).forEach((row, i) => {
    const line = i + 2;
    const date = readDate(row[dateCol] ?? '', dateOrder);
    if (date === 'ambiguous') { out.needsDateOrder = true; return; }
    if (!date) { problem(`Row ${line}: "${(row[dateCol] ?? '').slice(0, 24)}" is not a date, so the row was skipped.`); return; }
    if (weightCol >= 0) {
      let raw = (row[weightCol] ?? '').trim();
      if (raw) {
        if (delimiter === ';' || /^-?\d+,\d+$/.test(raw)) raw = raw.replace(',', '.');
        const kg = /^\d+(\.\d+)?$/.test(raw) ? toCanonical(Number(raw), 'mass', weightUnit) : NaN;
        if (Number.isFinite(kg) && kg >= PLAUSIBLE.mass.min && kg <= PLAUSIBLE.mass.max) out.readings.push({ date, kg });
        else problem(`Row ${line}: "${raw.slice(0, 24)}" is not a plausible weight and was left out.`);
      }
    }
    if (startCol >= 0) {
      const flag = (row[startCol] ?? '').trim().toLowerCase();
      if (TRUE.has(flag)) out.starts.push(date);
      else if (!FALSE.has(flag)) problem(`Row ${line}: "${flag.slice(0, 24)}" in the period column is not yes or no, so it was ignored.`);
    }
  });
  if (out.needsDateOrder) { out.readings = []; out.starts = []; }
  return out;
}
