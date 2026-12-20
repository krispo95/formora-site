import { SITES, PLAUSIBLE } from '../../lib/measurements';
import { parseDecimal, toCanonical, type UnitSystem } from '../../lib/units';
import { addDays, parseCalendarDate, todayLocal, type CalendarDate } from '../../lib/dates';
import { importCsv, MAX_FILE_BYTES, type DateOrder, type ImportReport } from '../../lib/tracker/import';
import { isRemembering, loadEntries } from '../../lib/tracker/storage';
import { emptyData, fromEntries, hasAnyBodyData, type ProgressData } from '../../lib/noticed/data';
import { analyze, type Analysis } from '../../lib/noticed/rules';
import { drawReport, reportPdfPage, REPORT_SIZE } from '../../lib/noticed/report';
import { THEMES, makeCanvas, canvasToBlob, releaseCanvas } from '../../lib/export/canvas';
import { buildPdf, type PaperId } from '../../lib/export/pdf';
import { paintSwatches, onThemePicked } from '../../lib/export/swatches';
import { downloadBlob } from '../../lib/export/download';
import { track, trackStartedOnce } from '../../lib/analytics/track';
import { renderInsights, insightsText } from './insights-view';

const TOOL_ID = 'T07';

/** Invented sample: daily-ish weigh-ins that hold steady while the waist and hips come down; three workouts a week. */
export function sampleData(): ProgressData {
  const start = '2026-09-01' as CalendarDate;
  const data = emptyData();
  const wobble = [0.4, -0.3, 0.1, 0.5, -0.4, 0.2, -0.2, 0.3, -0.5, 0.0, 0.2];
  for (let i = 0; i < 84; i++) {
    if (i % 6 === 5) continue;
    data.weight.push({ date: addDays(start, i), kg: 68.2 + wobble[i % wobble.length]! - (i > 40 ? 0.1 : 0) });
  }
  data.sites.waist = [80, 79.4, 78.9, 78.5, 78.2, 77.6, 77.3].map((value, i) => ({ date: addDays(start, 2 + i * 13), value }));
  data.sites.hips = [101, 100.8, 100.5, 100.1, 99.9, 99.6, 99.4].map((value, i) => ({ date: addDays(start, 2 + i * 13), value }));
  data.workouts = [];
  for (let i = 0; i < 84; i++) if (i % 7 === 1 || i % 7 === 3 || i % 7 === 5) data.workouts.push({ date: addDays(start, i), count: 1, minutes: 40 + (i % 3) * 5 });
  return data;
}

export function mountProgressAnalyzer(root: HTMLElement): void {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];

  const result = $('[data-result]');
  const status = $('[data-status]');
  const cta = root.querySelector<HTMLElement>('[data-cta="after_result"]');
  const preview = $<HTMLCanvasElement>('[data-report-preview]');
  const paperSel = $<HTMLSelectElement>('[data-paper]');

  let units: UnitSystem = 'metric';
  let mode: 'pair' | 'history' = 'pair';
  let data: ProgressData | null = null;
  let analysis: Analysis | null = null;
  let isSample = false;
  let themeId = THEMES[0]!.id;
  let report: ImportReport | null = null;
  let importText = '';

  if (/^en-(US|CA)$/i.test(navigator.language)) paperSel.value = 'letter';
  if (isRemembering()) $('[data-action="from-tracker"]').hidden = false;
  $<HTMLInputElement>('[data-pair-date="a"]').value = addDays(todayLocal(), -28);
  $<HTMLInputElement>('[data-pair-date="b"]').value = todayLocal();
  paintSwatches(root);
  onThemePicked(root, (id) => { themeId = id; drawPreview(); });

  function show(next: ProgressData | null, sample = false): void {
    data = next;
    isSample = sample;
    analysis = data ? analyze(data) : null;
    result.hidden = !analysis;
    if (cta) cta.hidden = !analysis;
    $('[data-sample-badge]').hidden = !isSample;
    if (!analysis) return;
    renderInsights($('[data-insights]'), analysis, units);
    drawPreview();
    track('web_tool_completed', { tool_id: TOOL_ID });
  }

  // ── modes and units ───────────────────────────────────────────────
  $$<HTMLButtonElement>('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.mode as typeof mode;
    $$('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('[data-panel="pair"]').hidden = mode !== 'pair';
    $('[data-panel="history"]').hidden = mode !== 'history';
  }));
  $$<HTMLButtonElement>('[data-units]').forEach((b) => b.addEventListener('click', () => {
    units = b.dataset.units as UnitSystem;
    $$('[data-units]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-unit-label]').forEach((x) => { x.textContent = x.dataset.unitLabel === 'mass' ? (units === 'metric' ? 'kg' : 'lb') : (units === 'metric' ? 'cm' : 'in'); });
    if (analysis) { renderInsights($('[data-insights]'), analysis, units); drawPreview(); }
  }));

  // ── two dates ─────────────────────────────────────────────────────
  $('[data-pair-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    trackStartedOnce(TOOL_ID);
    const a = parseCalendarDate($<HTMLInputElement>('[data-pair-date="a"]').value);
    const b = parseCalendarDate($<HTMLInputElement>('[data-pair-date="b"]').value);
    const problems: string[] = [];
    if (!a || !b) problems.push('Pick both dates.');
    else if (a >= b) problems.push('The second date must be after the first.');
    const next = emptyData();
    let bad = 0, pairs = 0;
    for (const site of SITES) {
      const read = (which: 'a' | 'b') => {
        const input = $<HTMLInputElement>(`[data-pair="${site.id}-${which}"]`);
        const raw = input.value.trim();
        if (!raw) { input.removeAttribute('aria-invalid'); return null; }
        const v = parseDecimal(raw);
        const c = v === null ? NaN : toCanonical(v, site.quantity, units);
        const ok = Number.isFinite(c) && c >= PLAUSIBLE[site.quantity].min && c <= PLAUSIBLE[site.quantity].max;
        input.setAttribute('aria-invalid', String(!ok));
        if (!ok) { bad++; return null; }
        return c;
      };
      const va = read('a'), vb = read('b');
      if (va === null || vb === null || !a || !b) continue;
      pairs++;
      if (site.id === 'weight') next.weight.push({ date: a, kg: va }, { date: b, kg: vb });
      else next.sites[site.id] = [{ date: a, value: va }, { date: b, value: vb }];
    }
    if (bad) problems.push(`Check ${bad === 1 ? 'one value' : `${bad} values`}: numbers only, within a plausible range for an adult.`);
    if (!problems.length && pairs === 0) problems.push('Enter at least one measurement on both dates.');
    const error = $('[data-pair-error]');
    error.hidden = problems.length === 0;
    error.textContent = problems.join(' ');
    if (problems.length) return;
    show(next);
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ── history ───────────────────────────────────────────────────────
  root.addEventListener('click', (e) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
    if (action === 'sample') { show(sampleData(), true); status.textContent = 'Showing invented sample data.'; }
    if (action === 'from-tracker') void useTracker();
    if (action === 'confirm-import') confirmImport();
    if (action === 'cancel-import') closeImport();
    if (action === 'png') void exportPng();
    if (action === 'pdf') exportPdf();
    if (action === 'copy') void copyText();
    if (action === 'clear') { show(null); status.textContent = 'Cleared.'; }
  });

  async function useTracker(): Promise<void> {
    try {
      const entries = await loadEntries();
      if (!entries.length) { status.textContent = 'Your tracker on this device has no entries yet.'; return; }
      trackStartedOnce(TOOL_ID);
      show(fromEntries(entries).data);
      status.textContent = `Analyzed ${entries.length} entries from your tracker on this device.`;
    } catch {
      status.textContent = 'Could not open the tracker’s saved entries in this browser.';
    }
  }

  const importBox = $('[data-import]');
  const orderSelect = $<HTMLSelectElement>('[data-date-order-select]');
  $<HTMLInputElement>('[data-import-file]').addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    trackStartedOnce(TOOL_ID);
    if (file.size > MAX_FILE_BYTES) {
      fatal(`That file is ${(file.size / 1e6).toFixed(1)} MB; the analyzer reads CSV files up to ${MAX_FILE_BYTES / 1024 / 1024} MB. For an Apple Health export, use the Apple Health Data Analyzer.`);
      track('web_tool_error', { tool_id: TOOL_ID, error_code: 'file_too_large' });
      return;
    }
    importText = await file.text();
    orderSelect.value = '';
    readImport();
  });
  orderSelect.addEventListener('change', readImport);

  function readImport(): void {
    report = importCsv(importText, { units, dateOrder: (orderSelect.value || null) as DateOrder | null, activity: true });
    importBox.hidden = false;
    if (report.fatal) { fatal(report.fatal); return; }
    $('[data-import-fatal]').hidden = true;
    $('[data-import-body]').hidden = false;
    $<HTMLButtonElement>('[data-action="confirm-import"]').disabled = report.needsDateOrder;
    $('[data-date-order]').hidden = !report.needsDateOrder && !orderSelect.value;
    const facts = [
      report.needsDateOrder ? 'Some dates could be read two ways. Choose the order below.' : `${report.entries.length} rows with measurements${report.activity.length ? `, ${report.activity.length} with steps or workouts` : ''}.`,
      report.columns.length ? `Measurements: ${report.columns.map((c) => `${c.header} (${c.unit === 'metric' ? (c.quantity === 'mass' ? 'kg' : 'cm') : (c.quantity === 'mass' ? 'lb' : 'in')}${c.assumedUnit ? ', assumed' : ''})`).join(', ')}.` : '',
      report.unused.length ? `Activity: ${report.unused.join(', ')}.` : '',
      report.unknown.length ? `Not recognised, ignored: ${report.unknown.slice(0, 6).join(', ')}${report.unknown.length > 6 ? '…' : ''}.` : '',
      report.problemCount ? `${report.problemCount} problems — see below.` : '',
    ].filter(Boolean);
    $('[data-import-facts]').replaceChildren(...facts.map((f) => Object.assign(document.createElement('li'), { textContent: f })));
    $<HTMLDetailsElement>('[data-import-problems-box]').hidden = report.problems.length === 0;
    $('[data-import-problems]').replaceChildren(...report.problems.map((p) => Object.assign(document.createElement('li'), { textContent: p })));
  }
  function fatal(text: string): void {
    importBox.hidden = false;
    $('[data-import-fatal]').hidden = false;
    $('[data-import-fatal]').textContent = text;
    $('[data-import-body]').hidden = true;
    $<HTMLButtonElement>('[data-action="confirm-import"]').disabled = true;
  }
  function closeImport(): void { importBox.hidden = true; report = null; importText = ''; }
  function confirmImport(): void {
    if (!report || report.fatal || report.needsDateOrder) return;
    const built = fromEntries(report.entries, report.activity);
    closeImport();
    if (!hasAnyBodyData(built.data)) { status.textContent = 'The file had steps or workouts but no weight or measurements to analyze.'; return; }
    show(built.data);
    status.textContent = built.notes.siteDuplicates
      ? `Imported. ${built.notes.siteDuplicates} dates had a measurement twice; the later row was used.`
      : 'Imported.';
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── export ────────────────────────────────────────────────────────
  const signature = () => $<HTMLInputElement>('[data-signature]').checked;
  const theme = () => THEMES.find((t) => t.id === themeId) ?? THEMES[0]!;
  $<HTMLInputElement>('[data-signature]').addEventListener('change', drawPreview);

  function drawPreview(): void {
    if (!analysis) return;
    preview.width = REPORT_SIZE.width;
    preview.height = REPORT_SIZE.height;
    const ctx = preview.getContext('2d');
    if (ctx) drawReport(ctx, analysis, units, theme(), signature());
  }

  async function exportPng(): Promise<void> {
    if (!analysis) return;
    const { canvas, ctx } = makeCanvas(REPORT_SIZE.width, REPORT_SIZE.height);
    try {
      drawReport(ctx, analysis, units, theme(), signature());
      downloadBlob(await canvasToBlob(canvas, 'image/png'), `formora-noticed-${todayLocal()}.png`);
      track('web_tool_exported', { tool_id: TOOL_ID, export_format: 'png' });
    } catch {
      status.textContent = 'The image could not be made in this browser.';
      track('web_tool_error', { tool_id: TOOL_ID, error_code: 'export_failed' });
    } finally {
      releaseCanvas(canvas);
    }
  }

  function exportPdf(): void {
    if (!analysis) return;
    const bytes = buildPdf([reportPdfPage(analysis, units, paperSel.value as PaperId)], [], 'What Formora noticed');
    downloadBlob(new Blob([bytes], { type: 'application/pdf' }), `formora-noticed-${todayLocal()}.pdf`);
    track('web_tool_exported', { tool_id: TOOL_ID, export_format: 'pdf' });
  }

  async function copyText(): Promise<void> {
    if (!analysis) return;
    try {
      await navigator.clipboard.writeText(insightsText(analysis, units));
      status.textContent = 'Copied the text.';
    } catch {
      status.textContent = 'This browser did not allow copying. Select the text on the page instead.';
    }
  }
}
