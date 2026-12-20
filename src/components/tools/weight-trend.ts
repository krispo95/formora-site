import { parseDecimal, toCanonical, fromCanonical, roundForDisplay, unitLabel, type UnitSystem } from '../../lib/units';
import { formatDate, parseCalendarDate, todayLocal } from '../../lib/dates';
import { PLAUSIBLE } from '../../lib/measurements';
import { weightTrend, sampleReadings, type Reading, type WindowLength } from '../../lib/calculations/weight-trend';
import { importCsv, MAX_FILE_BYTES, type DateOrder, type ImportReport } from '../../lib/tracker/import';
import { isRemembering, loadEntries } from '../../lib/tracker/storage';
import { toCsv } from '../../lib/export/csv';
import { downloadBlob } from '../../lib/export/download';
import { track, trackStartedOnce } from '../../lib/analytics/track';
import { renderTrend } from './trend-view';

const TOOL_ID = 'T06';
/** Years of several weigh-ins a day; beyond it the page would slow before the trend got better. */
const MAX_READINGS = 20_000;

interface Row extends Reading { id: number }

export function mountWeightTrend(root: HTMLElement): void {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];

  const dateInput = $<HTMLInputElement>('[data-date]');
  const weightInput = $<HTMLInputElement>('[data-weight]');
  const error = $('[data-error]');
  const status = $('[data-status]');
  const result = $('[data-result]');
  const cta = root.querySelector<HTMLElement>('[data-cta="after_result"]');
  const fromTracker = $<HTMLButtonElement>('[data-action="from-tracker"]');

  let rows: Row[] = [];
  let nextId = 1;
  let units: UnitSystem = 'metric';
  let isSample = false;
  let report: ImportReport | null = null;
  let importText = '';

  dateInput.value = todayLocal();
  if (isRemembering()) fromTracker.hidden = false;

  const lines = (): WindowLength[] => [7, ...$$<HTMLInputElement>('[data-line]').filter((c) => c.checked).map((c) => Number(c.value) as WindowLength)];

  function setRows(next: Reading[], sample = false): void {
    rows = next.slice(0, MAX_READINGS).map((r) => ({ ...r, id: nextId++ }));
    isSample = sample;
    render();
  }

  function render(): void {
    const has = rows.length > 0;
    result.hidden = !has;
    $<HTMLButtonElement>('[data-action="clear"]').disabled = !has;
    $('[data-sample-badge]').hidden = !isSample;
    if (cta) cta.hidden = !has;
    renderReadings();
    if (!has) return;
    renderTrend($('[data-trend]'), weightTrend(rows), { units, lines: lines() });
  }

  function renderReadings(): void {
    const box = $<HTMLDetailsElement>('[data-readings]');
    box.hidden = rows.length === 0;
    $('[data-readings-count]').textContent = String(rows.length);
    const body = $('[data-readings-rows]');
    body.replaceChildren();
    if (!box.open) return;
    const sorted = [...rows].sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1)).slice(0, 400);
    for (const r of sorted) {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = formatDate(r.date);
      const td = document.createElement('td');
      td.textContent = `${roundForDisplay(fromCanonical(r.kg, 'mass', units), 2)} ${unitLabel('mass', units)}`;
      const act = document.createElement('td');
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn--quiet tr-act';
      del.textContent = 'Delete';
      del.setAttribute('aria-label', `Delete the reading of ${td.textContent} on ${th.textContent}`);
      del.addEventListener('click', () => {
        rows = rows.filter((x) => x.id !== r.id);
        isSample = isSample && rows.length > 0;
        status.textContent = `Deleted the reading on ${formatDate(r.date)}.`;
        render();
      });
      act.append(del);
      tr.append(th, td, act);
      body.append(tr);
    }
    $('[data-readings-more]').hidden = rows.length <= 400;
  }

  function add(): void {
    const date = parseCalendarDate(dateInput.value);
    const raw = parseDecimal(weightInput.value);
    const kg = raw === null ? NaN : toCanonical(raw, 'mass', units);
    const ok = Number.isFinite(kg) && kg >= PLAUSIBLE.mass.min && kg <= PLAUSIBLE.mass.max;
    weightInput.setAttribute('aria-invalid', String(!ok));
    const problems = [!date && 'Pick a date.', !ok && 'Enter a weight within a plausible range for an adult.'].filter(Boolean);
    error.hidden = problems.length === 0;
    error.textContent = problems.join(' ');
    if (problems.length) return;
    trackStartedOnce(TOOL_ID);
    if (isSample) { rows = []; isSample = false; }
    rows.push({ date: date!, kg, id: nextId++ });
    weightInput.value = '';
    weightInput.focus();
    status.textContent = `Added ${roundForDisplay(raw!, 2)} ${unitLabel('mass', units)} on ${formatDate(date!)}.`;
    render();
  }

  $('[data-add-form]').addEventListener('submit', (e) => { e.preventDefault(); add(); });

  $$<HTMLButtonElement>('[data-units]').forEach((b) => b.addEventListener('click', () => {
    units = b.dataset.units as UnitSystem;
    $$('[data-units]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-unit-label]').forEach((x) => { x.textContent = unitLabel('mass', units); });
    render();
  }));
  $$<HTMLInputElement>('[data-line]').forEach((c) => c.addEventListener('change', render));
  $<HTMLDetailsElement>('[data-readings]').addEventListener('toggle', renderReadings);

  root.addEventListener('click', (e) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
    if (action === 'sample') { setRows(sampleReadings(), true); status.textContent = 'Showing invented sample weigh-ins.'; }
    if (action === 'clear') { setRows([]); status.textContent = 'All readings cleared.'; }
    if (action === 'from-tracker') void useTracker();
    if (action === 'confirm-import') confirmImport();
    if (action === 'cancel-import') closeImport();
    if (action === 'download') download();
  });

  async function useTracker(): Promise<void> {
    try {
      const entries = await loadEntries();
      const readings = entries.flatMap((e) => (typeof e.values.weight === 'number' ? [{ date: e.date, kg: e.values.weight }] : []));
      if (!readings.length) { status.textContent = 'Your tracker on this device has no weights yet.'; return; }
      setRows(readings);
      status.textContent = `Loaded ${readings.length} weights from your tracker on this device.`;
      trackStartedOnce(TOOL_ID);
    } catch {
      status.textContent = 'Could not open the tracker’s saved entries in this browser.';
    }
  }

  // ── CSV import ─────────────────────────────────────────────────────
  const importBox = $('[data-import]');
  const orderSelect = $<HTMLSelectElement>('[data-date-order-select]');

  $<HTMLInputElement>('[data-import-file]').addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    trackStartedOnce(TOOL_ID);
    if (file.size > MAX_FILE_BYTES) {
      showFatal(`That file is ${(file.size / 1e6).toFixed(1)} MB; the calculator reads CSV files up to ${MAX_FILE_BYTES / 1024 / 1024} MB.`);
      track('web_tool_error', { tool_id: TOOL_ID, error_code: 'file_too_large' });
      return;
    }
    importText = await file.text();
    orderSelect.value = '';
    readImport();
  });
  orderSelect.addEventListener('change', readImport);

  function readImport(): void {
    report = importCsv(importText, { units, dateOrder: (orderSelect.value || null) as DateOrder | null });
    if (!report.fatal && !report.columns.some((c) => c.site === 'weight')) report.fatal = 'No weight column was found. Name it weight_kg, weight_lb or "Weight (kg)".';
    importBox.hidden = false;
    if (report.fatal) { showFatal(report.fatal); return; }
    $('[data-import-fatal]').hidden = true;
    $('[data-import-body]').hidden = false;
    $<HTMLButtonElement>('[data-action="confirm-import"]').disabled = report.needsDateOrder;
    $('[data-date-order]').hidden = !report.needsDateOrder && !orderSelect.value;
    const weights = report.entries.filter((e) => typeof e.values.weight === 'number');
    const dates = new Set(weights.map((e) => e.date));
    const col = report.columns.find((c) => c.site === 'weight')!;
    const facts = [
      report.needsDateOrder ? 'Some dates could be read two ways. Choose the order below.' : `${weights.length} weights on ${dates.size} dates.`,
      `Weight read from "${col.header}" in ${col.unit === 'metric' ? 'kilograms' : 'pounds'}${col.assumedUnit ? ' (the header names no unit, so the units chosen above were used)' : ''}.`,
      weights.length > dates.size ? `${weights.length - dates.size} dates have more than one reading; they are averaged for the day.` : '',
      report.problemCount ? `${report.problemCount} problems — see below.` : '',
    ].filter(Boolean);
    const ul = $('[data-import-facts]');
    ul.replaceChildren(...facts.map((f) => Object.assign(document.createElement('li'), { textContent: f })));
    const box = $<HTMLDetailsElement>('[data-import-problems-box]');
    box.hidden = report.problems.length === 0;
    $('[data-import-problems]').replaceChildren(...report.problems.map((p) => Object.assign(document.createElement('li'), { textContent: p })));
  }

  function showFatal(text: string): void {
    importBox.hidden = false;
    $('[data-import-fatal]').hidden = false;
    $('[data-import-fatal]').textContent = text;
    $('[data-import-body]').hidden = true;
    $<HTMLButtonElement>('[data-action="confirm-import"]').disabled = true;
  }

  function closeImport(): void {
    importBox.hidden = true;
    report = null;
    importText = '';
  }

  function confirmImport(): void {
    if (!report || report.fatal || report.needsDateOrder) return;
    const imported = report.entries.flatMap((e) => (typeof e.values.weight === 'number' ? [{ date: e.date, kg: e.values.weight }] : []));
    const replace = $<HTMLInputElement>('input[name="wt-mode"][value="replace"]').checked;
    const base = replace || isSample ? [] : rows.map(({ date, kg }) => ({ date, kg }));
    setRows([...base, ...imported]);
    status.textContent = `Imported ${imported.length} weights.`;
    closeImport();
  }

  function download(): void {
    const trend = weightTrend(rows);
    const u = unitLabel('mass', units);
    const v = (kg: number | null) => (kg === null ? null : roundForDisplay(fromCanonical(kg, 'mass', units), 2));
    const csv = toCsv(
      ['date', 'readings', `day_${u}`, `avg7_${u}`, `avg14_${u}`, `avg30_${u}`, 'days_in_7_day_window'],
      trend.days.map((d, i) => [d.date, d.readings, v(d.kg), v(trend.lines[7][i]!.kg), v(trend.lines[14][i]!.kg), v(trend.lines[30][i]!.kg), trend.lines[7][i]!.days]),
    );
    downloadBlob(new Blob([csv], { type: 'text/csv' }), `weight-trend-${todayLocal()}.csv`);
    track('web_tool_exported', { tool_id: TOOL_ID, export_format: 'csv' });
  }

  render();
}
