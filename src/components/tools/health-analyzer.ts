import { todayLocal, type CalendarDate } from '../../lib/dates';
import { type UnitSystem } from '../../lib/units';
import { weightTrend } from '../../lib/calculations/weight-trend';
import { importCsv } from '../../lib/tracker/import';
import { emptyData, fromEntries, hasAnyBodyData, type ProgressData } from '../../lib/noticed/data';
import { analyze } from '../../lib/noticed/rules';
import { type HealthResult, type Kind, type KindSummary } from '../../lib/health/collect';
import { sniff, MAX_XML_BYTES, MAX_ZIP_BYTES } from '../../lib/health/read';
import type { WorkerReply, WorkerRequest } from '../../lib/health/worker';
import { toCsv } from '../../lib/export/csv';
import { downloadBlob } from '../../lib/export/download';
import { track, trackStartedOnce } from '../../lib/analytics/track';
import { renderTrend } from './trend-view';
import { renderInsights } from './insights-view';

const TOOL_ID = 'T08';
const LABELS: Record<Kind, string> = { weight: 'Weight', waist: 'Waist', bodyFat: 'Body fat', steps: 'Steps', workouts: 'Workouts' };
const CSV_MAX = 2 * 1024 * 1024;

/** "Jan 2020": short enough for a phone-width table. */
function monthYear(date: CalendarDate): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
};

/** Daily values from the reduced export, for the analysis and the cleaned CSV. */
export function toDaily(result: HealthResult, kinds: ReadonlySet<Kind>, stepSource: string | null): ProgressData & { bodyFat: Map<CalendarDate, number> } {
  const data = { ...emptyData(), bodyFat: new Map<CalendarDate, number>() };
  if (kinds.has('weight')) data.weight = result.weight.map((s) => ({ date: s.date, kg: s.value }));
  if (kinds.has('waist')) {
    // One waist value per day: the last one recorded that day.
    const byDay = new Map<CalendarDate, number>();
    for (const s of result.waist) byDay.set(s.date, s.value);
    data.sites.waist = [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, value]) => ({ date, value }));
  }
  if (kinds.has('bodyFat')) {
    const sums = new Map<CalendarDate, { s: number; n: number }>();
    for (const r of result.bodyFat) { const x = sums.get(r.date) ?? { s: 0, n: 0 }; x.s += r.value; x.n++; sums.set(r.date, x); }
    for (const [d, { s, n }] of sums) data.bodyFat.set(d, s / n);
  }
  if (kinds.has('steps') && stepSource !== null) {
    const source = result.steps.find((s) => s.source === stepSource);
    if (source) data.steps = source.days.map(([date, value]) => ({ date, value }));
  }
  if (kinds.has('workouts')) {
    const byDay = new Map<CalendarDate, { count: number; minutes: number | null }>();
    for (const w of result.workouts) {
      const x = byDay.get(w.date) ?? { count: 0, minutes: null };
      x.count++;
      if (w.minutes !== null) x.minutes = (x.minutes ?? 0) + w.minutes;
      byDay.set(w.date, x);
    }
    data.workouts = [...byDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, x]) => ({ date, ...x }));
  }
  return data;
}

export function dailyCsv(daily: ReturnType<typeof toDaily>): string {
  const weights = new Map<CalendarDate, { s: number; n: number }>();
  for (const r of daily.weight) { const x = weights.get(r.date) ?? { s: 0, n: 0 }; x.s += r.kg; x.n++; weights.set(r.date, x); }
  const waist = new Map((daily.sites.waist ?? []).map((o) => [o.date, o.value] as const));
  const steps = new Map((daily.steps ?? []).map((o) => [o.date, o.value] as const));
  const workouts = new Map((daily.workouts ?? []).map((w) => [w.date, w] as const));
  const dates = [...new Set([...weights.keys(), ...waist.keys(), ...daily.bodyFat.keys(), ...steps.keys(), ...workouts.keys()])].sort();
  const r2 = (v: number | undefined) => (v === undefined ? null : Math.round(v * 100) / 100);
  return toCsv(
    ['date', 'weight_kg', 'waist_cm', 'body_fat_pct', 'steps', 'workouts_count', 'workout_minutes'],
    dates.map((d) => {
      const w = weights.get(d);
      const wo = workouts.get(d);
      return [d, w ? r2(w.s / w.n) : null, r2(waist.get(d)), r2(daily.bodyFat.get(d)), steps.get(d) ?? null, wo?.count ?? null, wo?.minutes === null || wo === undefined ? null : r2(wo.minutes)];
    }),
  );
}

export function mountHealthAnalyzer(root: HTMLElement): void {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];

  const status = $('[data-status]');
  const error = $('[data-error]');
  const progressBox = $('[data-progress]');
  const bar = $<HTMLProgressElement>('[data-progress-bar]');
  const pct = $('[data-progress-text]');
  const previewBox = $('[data-preview]');
  const result = $('[data-result]');
  const cta = root.querySelector<HTMLElement>('[data-cta="after_result"]');

  let worker: Worker | null = null;
  let health: HealthResult | null = null;
  let csvData: ProgressData | null = null;
  let units: UnitSystem = 'metric';

  function reset(keepStatus = false): void {
    worker?.terminate();
    worker = null;
    health = null;
    csvData = null;
    progressBox.hidden = true;
    previewBox.hidden = true;
    result.hidden = true;
    error.hidden = true;
    if (cta) cta.hidden = true;
    if (!keepStatus) status.textContent = '';
  }

  function fail(message: string, code: 'file_type_unsupported' | 'file_too_large' | 'invalid_input'): void {
    reset(true);
    error.hidden = false;
    error.textContent = message;
    track('web_tool_error', { tool_id: TOOL_ID, error_code: code });
  }

  $<HTMLInputElement>('[data-file]').addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    reset();
    trackStartedOnce(TOOL_ID);
    const kind = await sniff(file);
    if (kind === null) { fail('This file is not a ZIP, XML or CSV file. Use the ZIP the Health app makes, the XML inside it, or a CSV.', 'file_type_unsupported'); return; }
    if (kind === 'csv') { await readCsv(file); return; }
    if (kind === 'zip' && file.size > MAX_ZIP_BYTES) { fail(`This ZIP is ${Math.round(file.size / 1024 / 1024)} MB; the analyzer reads exports up to ${Math.round(MAX_ZIP_BYTES / 1024 / 1024)} MB. Exports with years of Apple Watch data get large quickly. See "If your export is too large" below.`, 'file_too_large'); return; }
    if (kind === 'xml' && file.size > MAX_XML_BYTES) { fail(`This file is ${Math.round(file.size / 1024 / 1024)} MB; the analyzer reads up to ${Math.round(MAX_XML_BYTES / 1024 / 1024)} MB of XML. See "If your export is too large" below.`, 'file_too_large'); return; }

    progressBox.hidden = false;
    bar.value = 0;
    pct.textContent = '0%';
    status.textContent = 'Reading the export in this browser…';
    worker = new Worker(new URL('../../lib/health/worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      const reply = event.data;
      if (reply.type === 'progress') { bar.value = reply.fraction; pct.textContent = `${Math.round(reply.fraction * 100)}%`; return; }
      worker?.terminate();
      worker = null;
      progressBox.hidden = true;
      if (reply.type === 'error') {
        fail(reply.message, reply.code === 'too_large' ? 'file_too_large' : 'invalid_input');
        return;
      }
      health = reply.result;
      status.textContent = `Read ${(reply.result.readBytes / 1e6).toFixed(1)} MB of Health data.`;
      renderPreview();
    };
    worker.onerror = () => fail('The browser could not read this file.', 'invalid_input');
    worker.postMessage({ file, kind } satisfies WorkerRequest);
  });

  async function readCsv(file: File): Promise<void> {
    if (file.size > CSV_MAX) { fail(`That CSV is ${(file.size / 1e6).toFixed(1)} MB; CSV files are read up to ${CSV_MAX / 1024 / 1024} MB.`, 'file_too_large'); return; }
    const report = importCsv(await file.text(), { units, dateOrder: null, activity: true });
    if (report.fatal) { fail(report.fatal, 'invalid_input'); return; }
    if (report.needsDateOrder) { fail('Some dates in this CSV could be read as day/month or month/day. Use year-month-day dates (2026-03-04), or open the file in the Body Progress Analyzer, which lets you choose.', 'invalid_input'); return; }
    const built = fromEntries(report.entries, report.activity);
    if (!hasAnyBodyData(built.data)) { fail('The CSV has no weight or measurements to analyze.', 'invalid_input'); return; }
    csvData = built.data;
    status.textContent = `Read ${report.entries.length} rows${report.problemCount ? `; ${report.problemCount} values were not plausible and were left out` : ''}.`;
    showResults(csvData);
  }

  $('[data-action="cancel"]').addEventListener('click', () => { reset(); status.textContent = 'Stopped. Nothing was kept.'; });

  // ── preview ───────────────────────────────────────────────────────
  function renderPreview(): void {
    if (!health) return;
    previewBox.hidden = false;
    const body = $('[data-preview-rows]');
    body.replaceChildren();
    const kinds: Kind[] = ['weight', 'waist', 'bodyFat', 'steps', 'workouts'];
    for (const kind of kinds) {
      const s: KindSummary = health.summary[kind];
      const tr = h('tr');
      const th = h('th');
      th.scope = 'row';
      const sources = Object.keys(s.sources).length;
      th.append(LABELS[kind]);
      if (s.accepted) {
        const period = s.first && s.last ? `${monthYear(s.first)} – ${monthYear(s.last)}` : '';
        th.append(h('span', 'ha-sub', [period, Object.keys(s.units).join(', '), `${sources} ${sources === 1 ? 'source' : 'sources'}`].filter(Boolean).join(' · ')));
      }
      const skipped = Object.values(s.skipped).reduce((a, b) => a + b, 0);
      const why: Record<string, string> = { bad_date: 'without a readable date', bad_value: 'without a number', unit: 'in an unknown unit', duplicate: 'exact duplicate', implausible: 'implausible' };
      const reasons = Object.entries(s.skipped).filter(([, n]) => n > 0).map(([r, n]) => `${n} ${why[r]}${r === 'duplicate' && n !== 1 ? 's' : ''}`);
      const kept = h('td', undefined, s.accepted.toLocaleString('en-US'));
      if (skipped) kept.append(' ', h('span', 'ha-sub', `(${skipped.toLocaleString('en-US')} skipped: ${reasons.join(', ')})`));
      tr.append(th, kept);
      body.append(tr);
      const box = $<HTMLInputElement>(`[data-kind="${kind}"]`);
      box.disabled = s.accepted === 0 || (kind === 'bodyFat' && health.bodyFat.length === 0);
      box.checked = !box.disabled;
    }
    const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
    $('[data-not-read]').textContent = `Not included: ${plural(health.otherRecords, 'record', 'records')} of other kinds (heart rate, sleep, energy and the rest) and ${plural(health.otherElements, 'other entry', 'other entries')} (your profile, activity rings, routes, clinical records). They were skipped while the file was read and are not kept.`;
    const note = $('[data-bodyfat-note]');
    note.hidden = !health.bodyFatNote;
    note.textContent = health.bodyFatNote ?? '';

    // Steps: one source at a time — the browser cannot merge overlapping sources the way the Health app does.
    const stepBox = $('[data-step-sources]');
    stepBox.replaceChildren();
    const sources = [...health.steps].sort((a, b) => b.days.length - a.days.length);
    $('[data-steps-choice]').hidden = sources.length === 0;
    sources.forEach((s, i) => {
      const label = h('label', 'check');
      const radio = h('input');
      radio.type = 'radio';
      radio.name = 'ha-step-source';
      radio.value = s.source;
      radio.checked = i === 0;
      label.append(radio, document.createTextNode(` ${s.source} — ${s.days.length.toLocaleString('en-US')} days`));
      stepBox.append(label);
    });
    $('[data-steps-warning]').hidden = sources.length < 2;
    previewBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function selection(): { kinds: Set<Kind>; source: string | null } {
    const kinds = new Set($$<HTMLInputElement>('[data-kind]').filter((b) => b.checked && !b.disabled).map((b) => b.dataset.kind as Kind));
    const source = root.querySelector<HTMLInputElement>('input[name="ha-step-source"]:checked')?.value ?? null;
    return { kinds, source };
  }

  function showResults(data: ProgressData): void {
    result.hidden = false;
    if (cta) cta.hidden = false;
    const trendBox = $('[data-trend]');
    const hasWeight = data.weight.length > 0;
    $('[data-trend-section]').hidden = !hasWeight;
    if (hasWeight) renderTrend(trendBox, weightTrend(data.weight), { units, lines: [7] });
    renderInsights($('[data-insights]'), analyze(data), units);
    $<HTMLButtonElement>('[data-action="download"]').hidden = health === null;
    track('web_tool_completed', { tool_id: TOOL_ID });
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  root.addEventListener('click', (e) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
    if (action === 'analyze' && health) {
      const { kinds, source } = selection();
      if (kinds.size === 0) { status.textContent = 'Tick at least one kind of data.'; return; }
      // What was not chosen is dropped now, not kept around.
      if (!kinds.has('weight')) health.weight = [];
      if (!kinds.has('waist')) health.waist = [];
      if (!kinds.has('bodyFat')) health.bodyFat = [];
      if (!kinds.has('workouts')) health.workouts = [];
      health.steps = kinds.has('steps') ? health.steps.filter((s) => s.source === source) : [];
      const daily = toDaily(health, kinds, source);
      if (!hasAnyBodyData(daily) && !daily.steps && !daily.workouts) { status.textContent = 'Nothing left to analyze.'; return; }
      showResults(daily);
    }
    if (action === 'download' && health) {
      const { kinds, source } = selection();
      downloadBlob(new Blob([dailyCsv(toDaily(health, kinds, source))], { type: 'text/csv' }), `health-daily-${todayLocal()}.csv`);
      track('web_tool_exported', { tool_id: TOOL_ID, export_format: 'csv' });
    }
    if (action === 'clear') { reset(); status.textContent = 'Cleared. Nothing is kept.'; }
  });

  $$<HTMLButtonElement>('[data-units]').forEach((b) => b.addEventListener('click', () => {
    units = b.dataset.units as UnitSystem;
    $$('[data-units]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (!result.hidden) {
      if (csvData) showResults(csvData);
      else if (health) { const { kinds, source } = selection(); showResults(toDaily(health, kinds, source)); }
    }
  }));
}
