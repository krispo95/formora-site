import { parseDecimal, toCanonical, fromCanonical, roundForDisplay, unitLabel, type UnitSystem } from '../../lib/units';
import { addDays, dayNumber, formatDate, parseCalendarDate, todayLocal, type CalendarDate } from '../../lib/dates';
import { PLAUSIBLE } from '../../lib/measurements';
import { type Reading } from '../../lib/calculations/weight-trend';
import { analyzeCycles, type CycleAnalysis } from '../../lib/cycle/cycles';
import { importCycleCsv, type CycleImport } from '../../lib/cycle/import';
import { type DateOrder } from '../../lib/tracker/import';
import { toCsv } from '../../lib/export/csv';
import { downloadBlob } from '../../lib/export/download';

/**
 * The cycle tracker page. Deliberately silent: no analytics call at all,
 * because even "someone used the period tool" says something about a
 * person's health (see SILENT_TOOLS).
 */

const SVG = 'http://www.w3.org/2000/svg';
const MAX_ITEMS = 10_000;

/** Invented sample: four cycles of 27–30 days, weigh-ins most mornings, a little higher in the last days of each cycle. */
export function sample(): { readings: Reading[]; starts: CalendarDate[] } {
  const lengths = [28, 30, 27, 29];
  const starts: CalendarDate[] = [];
  const readings: Reading[] = [];
  let at = '2026-07-01' as CalendarDate;
  const wobble = [0.3, -0.2, 0.1, -0.3, 0.2, 0, -0.1];
  lengths.forEach((len, c) => {
    starts.push(at);
    for (let day = 1; day <= len; day++) {
      if ((day + c) % 4 === 0) continue;
      const late = day > len - 5 ? 0.6 : 0;
      readings.push({ date: addDays(at, day - 1), kg: 64.5 + wobble[(day + c) % 7]! + late - c * 0.1 });
    }
    at = addDays(at, len);
  });
  starts.push(at);
  return { readings, starts };
}

export function mountCycleTracker(root: HTMLElement): void {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const status = $('[data-status]');
  const result = $('[data-result]');

  let readings: (Reading & { id: number })[] = [];
  let starts: { date: CalendarDate; id: number }[] = [];
  let nextId = 1;
  let units: UnitSystem = 'metric';
  let isSample = false;
  let pending: CycleImport | null = null;
  let importText = '';

  $<HTMLInputElement>('[data-weight-date]').value = todayLocal();
  $<HTMLInputElement>('[data-start-date]').value = todayLocal();

  const kgText = (kg: number, d = 1) => `${roundForDisplay(fromCanonical(kg, 'mass', units), d)} ${unitLabel('mass', units)}`;

  function set(next: { readings: Reading[]; starts: CalendarDate[] }, sampleData = false): void {
    readings = next.readings.slice(0, MAX_ITEMS).map((r) => ({ ...r, id: nextId++ }));
    starts = next.starts.slice(0, MAX_ITEMS).map((date) => ({ date, id: nextId++ }));
    isSample = sampleData;
    render();
  }

  function render(): void {
    const has = readings.length > 0 || starts.length > 0;
    result.hidden = !has;
    $<HTMLButtonElement>('[data-action="clear"]').disabled = !has;
    $('[data-sample-badge]').hidden = !isSample;
    renderLists();
    if (!has) return;
    const range = $<HTMLSelectElement>('[data-range]').value;
    const show = Number($<HTMLSelectElement>('[data-cycles]').value);
    const cutoff = range === 'all' ? null : addDays(todayLocal(), -Number(range));
    const r = cutoff ? readings.filter((x) => x.date >= cutoff) : readings;
    const s = cutoff ? starts.filter((x) => x.date >= cutoff) : starts;
    const a = analyzeCycles(r, s.map((x) => x.date), show);
    renderWarnings(a);
    renderOverlay(a);
    renderTimeline(a);
    renderTables(a);
  }

  function renderWarnings(a: CycleAnalysis): void {
    const ul = $('[data-warnings]');
    ul.replaceChildren(...a.warnings.map((w) => Object.assign(document.createElement('li'), { textContent: w })));
    ul.hidden = a.warnings.length === 0;
  }

  function svgBox(container: HTMLElement, aspect: number): { svg: SVGSVGElement; W: number; H: number; el: (n: string, a: Record<string, string | number>, t?: string) => SVGElement } {
    const W = Math.round(Math.min(720, Math.max(320, container.clientWidth || 640)));
    const H = Math.round(W * aspect) + 40;
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('role', 'img');
    const el = (name: string, attrs: Record<string, string | number>, text?: string) => {
      const e = document.createElementNS(SVG, name);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
      if (text !== undefined) e.textContent = text;
      svg.append(e);
      return e;
    };
    container.replaceChildren(svg);
    return { svg, W, H, el };
  }

  function yScale(values: number[], T: number, bottom: number) {
    let lo = Math.min(...values), hi = Math.max(...values);
    const pad = Math.max((hi - lo) * 0.1, 0.5);
    lo -= pad; hi += pad;
    return { lo, hi, y: (v: number) => T + (1 - (v - lo) / (hi - lo)) * (bottom - T) };
  }

  /** Each complete cycle as its own line, weigh-ins at their cycle day; gaps stay gaps. */
  function renderOverlay(a: CycleAnalysis): void {
    const box = $('[data-overlay]');
    const legend = $('[data-overlay-legend]');
    const shown = a.complete.filter((c) => c.points > 0);
    $('[data-overlay-section]').hidden = shown.length === 0;
    if (!shown.length) return;
    const pts = a.points.filter((p) => shown.some((c) => c.cycle.index === p.cycle));
    const maxDay = Math.max(...shown.map((c) => c.cycle.length!));
    const { svg, W, H, el } = svgBox(box, 0.45);
    const L = 52, R = 14, T = 14, B = 32;
    const { lo, hi, y } = yScale(pts.map((p) => fromCanonical(p.kg, 'mass', units)), T, H - B);
    const x = (day: number) => L + ((day - 1) / Math.max(1, maxDay - 1)) * (W - L - R);
    for (let i = 0; i <= 3; i++) {
      const v = lo + ((hi - lo) * i) / 3;
      el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'tr-grid-line' });
      el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'tr-axis' }, String(roundForDisplay(v)));
    }
    for (const day of [1, Math.round(maxDay / 2), maxDay]) el('text', { x: x(day), y: H - 10, 'text-anchor': 'middle', class: 'tr-axis' }, `Day ${day}`);
    legend.replaceChildren();
    shown.forEach((c, i) => {
      const own = pts.filter((p) => p.cycle === c.cycle.index).sort((p, q) => p.day! - q.day!);
      const cls = `cy-line cy-c${i % 6}`;
      // Consecutive days join; a skipped day breaks the line.
      let run: string[] = [];
      let prev = -10;
      const flush = () => { if (run.length > 1) el('polyline', { points: run.join(' '), class: cls }); run = []; };
      for (const p of own) {
        if (p.day! - prev > 1) flush();
        run.push(`${x(p.day!)},${y(fromCanonical(p.kg, 'mass', units))}`);
        el('circle', { cx: x(p.day!), cy: y(fromCanonical(p.kg, 'mass', units)), r: 2.5, class: `cy-dot cy-c${i % 6}` });
        prev = p.day!;
      }
      flush();
      const li = document.createElement('li');
      const key = document.createElement('span');
      key.className = `cy-key cy-c${i % 6}`;
      li.append(key, `${formatDate(c.cycle.start)} · ${c.cycle.length} days · ${c.points} weigh-ins`);
      legend.append(li);
    });
    svg.setAttribute('aria-label', `Weight by cycle day for ${shown.length} complete cycles, in ${unitLabel('mass', units)}. The same weigh-ins are in the tables below.`);
  }

  /** Calendar view: weigh-ins as dots, recorded period starts as vertical marks. */
  function renderTimeline(a: CycleAnalysis): void {
    const box = $('[data-timeline]');
    const dates = [...a.points.map((p) => p.date), ...a.cycles.map((c) => c.start)].sort();
    if (!dates.length) { box.replaceChildren(); return; }
    const { svg, W, H, el } = svgBox(box, 0.32);
    const L = 52, R = 14, T = 14, B = 32;
    const d0 = dayNumber(dates[0]!), d1 = dayNumber(dates[dates.length - 1]!);
    const x = (d: CalendarDate) => (d1 === d0 ? (L + W - R) / 2 : L + ((dayNumber(d) - d0) / (d1 - d0)) * (W - L - R));
    const vals = a.points.map((p) => fromCanonical(p.kg, 'mass', units));
    const { lo, hi, y } = vals.length ? yScale(vals, T, H - B) : { lo: 0, hi: 1, y: () => 0 };
    if (vals.length) {
      for (let i = 0; i <= 2; i++) {
        const v = lo + ((hi - lo) * i) / 2;
        el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'tr-grid-line' });
        el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'tr-axis' }, String(roundForDisplay(v)));
      }
    }
    for (const c of a.cycles) el('line', { x1: x(c.start), x2: x(c.start), y1: T, y2: H - B, class: 'cy-start' });
    for (const p of a.points) el('circle', { cx: x(p.date), cy: y(fromCanonical(p.kg, 'mass', units)), r: 2.5, class: 'wt-dot' });
    el('text', { x: L, y: H - 10, class: 'tr-axis' }, formatDate(dates[0]!));
    if (d1 !== d0) el('text', { x: W - R, y: H - 10, 'text-anchor': 'end', class: 'tr-axis' }, formatDate(dates[dates.length - 1]!));
    svg.setAttribute('aria-label', `Timeline of ${a.points.length} days with weight entries and ${a.cycles.length} recorded period starts.`);
  }

  function renderTables(a: CycleAnalysis): void {
    const body = $('[data-cycle-rows]');
    body.replaceChildren();
    for (const c of [...a.cycles].reverse().slice(0, 24)) {
      const own = a.points.filter((p) => p.cycle === c.index);
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = formatDate(c.start);
      const mean = own.length ? own.reduce((s, p) => s + p.kg, 0) / own.length : null;
      tr.append(th, ...[c.length === null ? 'In progress' : `${c.length} days`, String(own.length), mean === null ? '—' : kgText(mean)].map((t) => Object.assign(document.createElement('td'), { textContent: t })));
      body.append(tr);
    }
    $('[data-before-first]').textContent = a.beforeFirstStart
      ? `${a.beforeFirstStart} weighed ${a.beforeFirstStart === 1 ? 'day comes' : 'days come'} before the first recorded period start, so ${a.beforeFirstStart === 1 ? 'it has' : 'they have'} no cycle day.`
      : '';

    const daysBox = $('[data-days-section]');
    daysBox.hidden = a.days.length === 0;
    const rows = $('[data-day-rows]');
    rows.replaceChildren();
    for (const r of a.days) {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = `Day ${r.day}`;
      const diff = fromCanonical(r.difference, 'mass', units);
      const shown = roundForDisplay(diff, 2);
      tr.append(th, ...[String(r.cycles), `${shown > 0 ? '+' : shown < 0 ? '−' : ''}${Math.abs(shown)} ${unitLabel('mass', units)}`].map((t) => Object.assign(document.createElement('td'), { textContent: t })));
      rows.append(tr);
    }
  }

  function renderLists(): void {
    const list = (sel: string, items: { id: number; date: CalendarDate; text: string }[], remove: (id: number) => void, label: string) => {
      const ul = $(sel);
      ul.replaceChildren();
      for (const it of [...items].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 200)) {
        const li = document.createElement('li');
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'btn--quiet tr-act';
        del.textContent = 'Delete';
        del.setAttribute('aria-label', `Delete the ${label} on ${formatDate(it.date)}`);
        del.addEventListener('click', () => { remove(it.id); status.textContent = `Deleted the ${label} on ${formatDate(it.date)}.`; render(); });
        li.append(`${formatDate(it.date)}${it.text ? ` — ${it.text}` : ''} `, del);
        ul.append(li);
      }
    };
    list('[data-weight-list]', readings.map((r) => ({ id: r.id, date: r.date, text: kgText(r.kg, 2) })), (id) => { readings = readings.filter((r) => r.id !== id); }, 'weigh-in');
    list('[data-start-list]', starts.map((s) => ({ id: s.id, date: s.date, text: '' })), (id) => { starts = starts.filter((s) => s.id !== id); }, 'period start');
    $('[data-weight-count]').textContent = String(readings.length);
    $('[data-start-count]').textContent = String(starts.length);
  }

  // ── input ─────────────────────────────────────────────────────────
  $('[data-weight-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const date = parseCalendarDate($<HTMLInputElement>('[data-weight-date]').value);
    const input = $<HTMLInputElement>('[data-weight]');
    const raw = parseDecimal(input.value);
    const kg = raw === null ? NaN : toCanonical(raw, 'mass', units);
    const ok = Number.isFinite(kg) && kg >= PLAUSIBLE.mass.min && kg <= PLAUSIBLE.mass.max;
    input.setAttribute('aria-invalid', String(!ok));
    const err = $('[data-weight-error]');
    err.hidden = Boolean(date && ok);
    err.textContent = !date ? 'Pick a date.' : 'Enter a weight within a plausible range for an adult.';
    if (!date || !ok) return;
    if (isSample) { readings = []; starts = []; isSample = false; }
    readings.push({ date, kg, id: nextId++ });
    input.value = '';
    status.textContent = `Added ${kgText(kg, 2)} on ${formatDate(date)}.`;
    render();
  });
  $('[data-start-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const date = parseCalendarDate($<HTMLInputElement>('[data-start-date]').value);
    const err = $('[data-start-error]');
    err.hidden = Boolean(date);
    err.textContent = 'Pick a date.';
    if (!date) return;
    if (isSample) { readings = []; starts = []; isSample = false; }
    if (starts.some((s) => s.date === date)) { status.textContent = `${formatDate(date)} is already a recorded start.`; return; }
    starts.push({ date, id: nextId++ });
    status.textContent = `Added a period start on ${formatDate(date)}.`;
    render();
  });

  $$<HTMLButtonElement>('[data-units]').forEach((b) => b.addEventListener('click', () => {
    units = b.dataset.units as UnitSystem;
    $$('[data-units]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-unit-label]').forEach((x) => { x.textContent = unitLabel('mass', units); });
    render();
  }));
  $<HTMLSelectElement>('[data-range]').addEventListener('change', render);
  $<HTMLSelectElement>('[data-cycles]').addEventListener('change', render);

  // ── import / export ───────────────────────────────────────────────
  const importBox = $('[data-import]');
  const order = $<HTMLSelectElement>('[data-date-order-select]');
  $<HTMLInputElement>('[data-import-file]').addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showImport({ readings: [], starts: [], problems: [], problemCount: 0, needsDateOrder: false, fatal: 'The file is larger than 2 MB.' }); return; }
    importText = await file.text();
    order.value = '';
    showImport(importCycleCsv(importText, units, null));
  });
  order.addEventListener('change', () => showImport(importCycleCsv(importText, units, (order.value || null) as DateOrder | null)));

  function showImport(r: CycleImport): void {
    pending = r;
    importBox.hidden = false;
    const fatal = $('[data-import-fatal]');
    fatal.hidden = !r.fatal;
    fatal.textContent = r.fatal ?? '';
    $('[data-import-body]').hidden = Boolean(r.fatal);
    $<HTMLButtonElement>('[data-action="confirm-import"]').disabled = Boolean(r.fatal) || r.needsDateOrder;
    $('[data-date-order]').hidden = !r.needsDateOrder && !order.value;
    const facts = [
      r.needsDateOrder ? 'Some dates could be read two ways. Choose the order below.' : `${r.readings.length} weigh-ins and ${new Set(r.starts).size} period starts.`,
      r.problemCount ? `${r.problemCount} problems: ${r.problems.slice(0, 3).join(' ')}${r.problemCount > 3 ? ' …' : ''}` : '',
    ].filter(Boolean);
    $('[data-import-facts]').replaceChildren(...facts.map((f) => Object.assign(document.createElement('li'), { textContent: f })));
  }

  root.addEventListener('click', (e) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
    if (action === 'sample') { set(sample(), true); $<HTMLSelectElement>('[data-range]').value = 'all'; render(); status.textContent = 'Showing invented sample data.'; }
    if (action === 'clear') { set({ readings: [], starts: [] }); status.textContent = 'Everything cleared.'; }
    if (action === 'cancel-import') { importBox.hidden = true; pending = null; importText = ''; }
    if (action === 'confirm-import' && pending && !pending.fatal && !pending.needsDateOrder) {
      const replace = $<HTMLInputElement>('input[name="cy-mode"][value="replace"]').checked || isSample;
      const base = replace ? { readings: [], starts: [] } : { readings: readings.map(({ date, kg }) => ({ date, kg })), starts: starts.map((s) => s.date) };
      set({ readings: [...base.readings, ...pending.readings], starts: [...new Set([...base.starts, ...pending.starts])] });
      status.textContent = `Imported ${pending.readings.length} weigh-ins and ${new Set(pending.starts).size} period starts.`;
      importBox.hidden = true;
      pending = null;
    }
    if (action === 'download') {
      const a = analyzeCycles(readings, starts.map((s) => s.date));
      const startSet = new Set(a.cycles.map((c) => c.start));
      const byDate = new Map(a.points.map((p) => [p.date, p] as const));
      const dates = [...new Set([...byDate.keys(), ...startSet])].sort();
      const csv = toCsv(['date', 'weight_kg', 'period_start', 'cycle_day'], dates.map((d) => {
        const p = byDate.get(d);
        const at = p?.day ?? a.cycles.reduce<number | null>((acc, c) => (c.start <= d ? dayNumber(d) - dayNumber(c.start) + 1 : acc), null);
        return [d, p ? Math.round(p.kg * 100) / 100 : null, startSet.has(d) ? 1 : null, at];
      }));
      downloadBlob(new Blob([csv], { type: 'text/csv' }), `cycle-weight-${todayLocal()}.csv`);
    }
  });

  render();
}
