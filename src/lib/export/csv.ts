/**
 * CSV writing. Numbers go out as plain numbers. Free text a person typed is
 * defused against spreadsheet formula injection: a cell that starts with
 * =, +, -, @, a tab or a carriage return (after any leading spaces) is
 * prefixed with an apostrophe, which spreadsheets treat as "this is text".
 */

export type Cell = string | number | null | undefined;

const FORMULA_START = /^[\s]*[=+\-@\t\r]/;

export function defuseText(text: string): string {
  return FORMULA_START.test(text) ? `'${text}` : text;
}

function quote(text: string): string {
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function cell(value: Cell, { isUserText = false } = {}): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  return quote(isUserText ? defuseText(value) : value);
}

/**
 * Rows to a CSV document. `userTextColumns` lists the header names whose
 * values came from free typing; every other string is ours (dates, unit
 * names) and goes out untouched.
 */
export function toCsv(header: string[], rows: Cell[][], userTextColumns: ReadonlySet<string> = new Set()): string {
  const lines = [header.map((h) => cell(h)).join(',')];
  for (const row of rows) {
    lines.push(row.map((value, i) => cell(value, { isUserText: userTextColumns.has(header[i] ?? '') })).join(','));
  }
  // CRLF is what RFC 4180 specifies and what Excel expects.
  return lines.join('\r\n') + '\r\n';
}
