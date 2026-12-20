/**
 * Reads CSV the way spreadsheets write it: optional UTF-8 BOM, comma or
 * semicolon (European Excel writes semicolons when the decimal mark is a
 * comma), quoted fields with doubled quotes, and CRLF or LF line ends.
 * It only splits text into cells — nothing is evaluated, so a cell that
 * looks like a formula stays a string.
 */

export interface ParsedCsv {
  delimiter: ',' | ';';
  rows: string[][];
}

/** Picks the delimiter from the header line, outside quotes. */
function detectDelimiter(text: string): ',' | ';' {
  let commas = 0, semicolons = 0, quoted = false;
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && ch === ',') commas++;
    else if (!quoted && ch === ';') semicolons++;
    else if (!quoted && (ch === '\n' || ch === '\r')) break;
  }
  return semicolons > commas ? ';' : ',';
}

export function parseCsv(input: string): ParsedCsv {
  const text = input.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === '') {
      quoted = true;
    } else if (ch === delimiter) {
      row.push(cell); cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      rows.push(row); row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length > 0) { row.push(cell); rows.push(row); }
  return { delimiter, rows: rows.filter((r) => r.some((c) => c.trim() !== '')) };
}
