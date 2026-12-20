import { SITES, PLAUSIBLE } from '../../lib/measurements';
import { parseDecimal, toCanonical, fromCanonical, roundForDisplay, unitLabel, type UnitSystem } from '../../lib/units';
import { addDays, dayNumber, formatDate, parseCalendarDate, todayLocal, type CalendarDate } from '../../lib/dates';
import { formatChange, formatPercent } from '../../lib/format';
import { compareSnapshots } from '../../lib/calculations/compare';
import { downloadBlob } from '../../lib/export/download';
import { LABEL_MAX, MAX_ENTRIES, entriesToCsv, measuredCount, newId, sortEntries, type Entry } from '../../lib/tracker/entries';
import { importCsv, mergeEntries, MAX_FILE_BYTES, type DateOrder, type ImportReport } from '../../lib/tracker/import';
import { isRemembering, loadEntries, saveEntries, startRemembering, stopRemembering } from '../../lib/tracker/storage';
import { track, trackStartedOnce } from '../../lib/analytics/track';

const TOOL_ID = 'T05';
const SVG = 'http://www.w3.org/2000/svg';
const SAMPLE_LABEL = 'Sample';

/** Invented sample history, every eleven days from 1 Sep 2026, kg/cm. */
function sampleEntries(): Entry[] {
  const weight = [68.4, 68.1, 68.3, 67.9, 67.6, 67.8, 67.4, 67.2, 67.3, 66.9];
  const waist = [80, 79.5, 79.5, 79, 78.5, 78.5, 78, 77.5, 77.5, 77];
  const hips = [101, 101, 100.5, 100.5, 100, 100, 99.5, 99.5, 99.5, 99];
  return weight.map((w, i) => ({
    id: newId(),
    date: addDays('2026-09-01' as CalendarDate, i * 11),
    label: SAMPLE_LABEL,
    values: { weight: w, waist: waist[i]!, hips: hips[i]!, ...(i % 3 === 0 ? { chest: 92 - i * 0.1, thigh_left: 58 - i * 0.1, thigh_right: 58.5 - i * 0.1 } : {}) },
  }));
}

export function mountTracker(root: HTMLElement): void {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];

  const form = $<HTMLFormElement>('[data-entry-form]');
  const dateInput = $<HTMLInputElement>('[data-entry-date]');
  const labelInput = $<HTMLInputElement>('[data-entry-label]');
  const siteInputs = $$<HTMLInputElement>('[data-entry-site]');
  const entryError = $<HTMLElement>('[data-entry-error]');
  const clash = $<HTMLElement>('[data-clash]');
  const submit = $<HTMLButtonElement>('[data-entry-submit]');
  const cancelEdit = $<HTMLButtonElement>('[data-action="cancel-edit"]');
  const status = $<HTMLElement>('[data-status]');
  const chartSite = $<HTMLSelectElement>('[data-chart-site]');
  const chartRange = $<HTMLSelectElement>('[data-chart-range]');
  const chartBaseline = $<HTMLSelectElement>('[data-chart-baseline]');
  const compareA = $<HTMLSelectElement>('[data-compare="a"]');
  const compareB = $<HTMLSelectElement>('[data-compare="b"]');
  const remember = $<HTMLInputElement>('[data-remember]');
  const cta = root.querySelector<HTMLElement>('[data-cta="after_result"]');

  let entries: Entry[] = [];
  let units: UnitSystem = 'metric';
  let newestFirst = true;
  let editing: string | null = null;
  let pending: Entry | null = null;
  let undo: { entry: Entry; index: number } | null = null;
  let report: ImportReport | null = null;
  let importText = '';

  dateInput.value = todayLocal();

  const show = (value: number, quantity: 'mass' | 'length') => roundForDisplay(fromCanonical(value, quantity, units));
  const siteOf = (id: string) => SITES.find((s) => s.id === id)!;

  // ── persistence ────────────────────────────────────────────────────
  async function persist(): Promise<void> {
    try { await saveEntries(entries); } catch { say('Could not save on this device. Your entries are still here until you close the tab.'); }
  }
  function commit(next: Entry[]): Promise<void> {
    entries = next;
    render();
    return persist();
  }
  function say(text: string, withUndo = false): void {
    status.replaceChildren(text);
    if (withUndo) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn--quiet tr-undo';
      b.textContent = 'Undo';
      b.addEventListener('click', () => {
        if (!undo) return;
        const next = [...entries];
        next.splice(Math.min(undo.index, next.length), 0, undo.entry);
        undo = null;
        void commit(next);
        say('Entry restored.');
      });
      status.append(' ', b);
    }
  }

  // ── the entry form ─────────────────────────────────────────────────
  function readForm(): Entry | null {
    let bad = 0;
    const values: Partial<Record<string, number>> = {};
    for (const input of siteInputs) {
      const site = siteOf(input.dataset.entrySite!);
      const raw = input.value.trim();
      if (!raw) { input.removeAttribute('aria-invalid'); continue; }
      const parsed = parseDecimal(raw);
      const c = parsed === null ? NaN : toCanonical(parsed, site.quantity, units);
      const ok = Number.isFinite(c) && c >= PLAUSIBLE[site.quantity].min && c <= PLAUSIBLE[site.quantity].max;
      input.setAttribute('aria-invalid', String(!ok));
      if (ok) values[site.id] = c; else bad++;
    }
    const date = parseCalendarDate(dateInput.value);
    const problems: string[] = [];
    if (!date) problems.push('Pick a date.');
    if (bad) problems.push(`Check ${bad === 1 ? 'one value' : `${bad} values`}: numbers only, within a plausible range for an adult.`);
    if (!problems.length && Object.keys(values).length === 0) problems.push('Enter at least one measurement.');
    entryError.hidden = problems.length === 0;
    entryError.textContent = problems.join(' ');
    if (problems.length) return null;
    return { id: editing ?? newId(), date: date!, label: labelInput.value.trim().slice(0, LABEL_MAX), values };
  }

  function resetForm(): void {
    editing = null;
    pending = null;
    clash.hidden = true;
    siteInputs.forEach((i) => { i.value = ''; i.removeAttribute('aria-invalid'); });
    labelInput.value = '';
    dateInput.value = todayLocal();
    entryError.hidden = true;
    submit.textContent = 'Add entry';
    cancelEdit.hidden = true;
    $('[data-form-title]').textContent = 'Add an entry';
  }

  function loadIntoForm(entry: Entry): void {
    editing = entry.id;
    clash.hidden = true;
    dateInput.value = entry.date;
    labelInput.value = entry.label;
    siteInputs.forEach((input) => {
      const site = siteOf(input.dataset.entrySite!);
      const v = entry.values[site.id];
      input.value = typeof v === 'number' ? String(roundForDisplay(fromCanonical(v, site.quantity, units), 2)) : '';
      input.removeAttribute('aria-invalid');
    });
    submit.textContent = 'Save changes';
    cancelEdit.hidden = false;
    $('[data-form-title]').textContent = `Edit the entry for ${formatDate(entry.date)}`;
    form.scrollIntoView({ block: 'start', behavior: 'smooth' });
    dateInput.focus({ preventScroll: true });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const entry = readForm();
    if (!entry) return;
    trackStartedOnce(TOOL_ID);
    if (editing) {
      void commit(entries.map((e) => (e.id === editing ? entry : e)));
      say(`Saved the entry for ${formatDate(entry.date)}.`);
      resetForm();
      return;
    }
    if (entries.length >= MAX_ENTRIES) { entryError.hidden = false; entryError.textContent = `The tracker holds up to ${MAX_ENTRIES} entries.`; return; }
    const same = entries.find((e) => e.date === entry.date);
    if (same) {
      pending = entry;
      clash.hidden = false;
      $('[data-clash-text]').textContent = `There is already an entry for ${formatDate(entry.date)}.`;
      return;
    }
    void commit([...entries, entry]);
    say(`Added the entry for ${formatDate(entry.date)}.`);
    resetForm();
    track('web_tool_completed', { tool_id: TOOL_ID, page_type: 'tool' });
  });
  $('[data-action="add-anyway"]').addEventListener('click', () => {
    if (!pending) return;
    void commit([...entries, pending]);
    say(`Added a second entry for ${formatDate(pending.date)}.`);
    resetForm();
  });
  $('[data-action="replace-clash"]').addEventListener('click', () => {
    if (!pending) return;
    const p = pending;
    void commit(entries.map((e) => (e.date === p.date ? { ...p, id: e.id } : e)));
    say(`Replaced the entry for ${formatDate(p.date)}.`);
    resetForm();
  });
  cancelEdit.addEventListener('click', resetForm);
  form.addEventListener('input', () => { clash.hidden = true; pending = null; });

  $('[data-action="sample"]').addEventListener('click', () => {
    void commit([...entries.filter((e) => e.label !== SAMPLE_LABEL), ...sampleEntries()]);
    say('Added sample entries, labelled "Sample". Delete them one by one, or with "Delete all entries".');
  });

  $$<HTMLButtonElement>('[data-units]').forEach((button) => button.addEventListener('click', () => {
    const next: UnitSystem = button.dataset.units === 'us' ? 'us' : 'metric';
    // Re-express what is typed in the form, so a half-filled entry survives the switch.
    const typed = siteInputs.map((input) => {
      const site = siteOf(input.dataset.entrySite!);
      const v = parseDecimal(input.value);
      return v === null ? null : toCanonical(v, site.quantity, units);
    });
    units = next;
    siteInputs.forEach((input, i) => {
      const site = siteOf(input.dataset.entrySite!);
      const c = typed[i];
      if (c !== null && c !== undefined) input.value = String(roundForDisplay(fromCanonical(c, site.quantity, units), 2));
    });
    $$<HTMLButtonElement>('[data-units]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    $$<HTMLElement>('[data-unit-label]').forEach((el) => { el.textContent = unitLabel(el.dataset.unitLabel === 'mass' ? 'mass' : 'length', units); });
    render();
  }));

  // ── history, chart and comparison ──────────────────────────────────
  function inRange(list: Entry[]): Entry[] {
    if (chartRange.value === 'all' || list.length === 0) return list;
    const last = sortEntries(list, true)[0]!.date;
    const from = dayNumber(last) - Number(chartRange.value);
    return list.filter((e) => dayNumber(e.date) >= from);
  }

  function fillSelect(select: HTMLSelectElement, options: [string, string][], keep: string): void {
    select.replaceChildren(...options.map(([value, text]) => {
      const o = document.createElement('option');
      o.value = value; o.textContent = text;
      return o;
    }));
    select.value = options.some(([v]) => v === keep) ? keep : (options[0]?.[0] ?? '');
  }

  function drawChart(points: { date: CalendarDate; value: number }[], baseline: number | null, unit: string): SVGSVGElement {
    // Drawn at the width it is shown at (within limits), so the axis labels stay readable on a phone.
    const W = Math.round(Math.min(640, Math.max(320, $('[data-chart]').clientWidth || 640)));
    const H = Math.round(W * 0.42) + 40, L = 48, R = 14, T = 14, B = 32;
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
    const vals = points.map((p) => p.value).concat(baseline === null ? [] : [baseline]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = Math.max((hi - lo) * 0.12, 0.5);
    lo -= pad; hi += pad;
    const d0 = dayNumber(points[0]!.date), d1 = dayNumber(points[points.length - 1]!.date);
    const x = (d: CalendarDate) => (d1 === d0 ? (L + W - R) / 2 : L + ((dayNumber(d) - d0) / (d1 - d0)) * (W - L - R));
    const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    for (let i = 0; i <= 3; i++) {
      const v = lo + ((hi - lo) * i) / 3;
      el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'tr-grid-line' });
      el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'tr-axis' }, String(roundForDisplay(v)));
    }
    el('text', { x: L, y: H - 10, class: 'tr-axis' }, formatDate(points[0]!.date));
    if (d1 !== d0) el('text', { x: W - R, y: H - 10, 'text-anchor': 'end', class: 'tr-axis' }, formatDate(points[points.length - 1]!.date));
    if (baseline !== null) el('line', { x1: L, x2: W - R, y1: y(baseline), y2: y(baseline), class: 'tr-baseline' });
    if (points.length > 1) el('polyline', { points: points.map((p) => `${x(p.date)},${y(p.value)}`).join(' '), class: 'tr-line' });
    for (const p of points) el('circle', { cx: x(p.date), cy: y(p.value), r: 4.5, class: 'tr-dot' });
    svg.setAttribute('aria-label', `Chart of ${points.length} values from ${formatDate(points[0]!.date)} to ${formatDate(points[points.length - 1]!.date)}, in ${unit}. The same values are in the table below.`);
    return svg;
  }

  function render(): void {
    const has = entries.length > 0;
    $('[data-empty]').hidden = has;
    $('[data-has-entries]').hidden = !has;
    $<HTMLButtonElement>('[data-action="export"]').disabled = !has;
    $<HTMLButtonElement>('[data-action="clear-all"]').disabled = !has;
    $('[data-sample-badge]').hidden = !entries.some((e) => e.label === SAMPLE_LABEL);
    if (cta) cta.hidden = !has;
    if (!has) return;

    // Chart site: only areas with at least one value.
    const withData = SITES.filter((s) => entries.some((e) => typeof e.values[s.id] === 'number'));
    fillSelect(chartSite, withData.map((s) => [s.id, s.label]), chartSite.value || 'weight');
    const site = siteOf(chartSite.value);
    const unit = unitLabel(site.quantity, units);
    const ranged = sortEntries(inRange(entries), false);
    const withValue = ranged.filter((e) => typeof e.values[site.id] === 'number');
    fillSelect(chartBaseline, [['first', 'First in range'], ...withValue.map((e): [string, string] => [e.id, formatDate(e.date) + (e.label ? ` · ${e.label}` : '')])], chartBaseline.value || 'first');
    const baseEntry = chartBaseline.value === 'first' ? withValue[0] : withValue.find((e) => e.id === chartBaseline.value);
    const baseline = baseEntry ? baseEntry.values[site.id]! : null;

    const chart = $('[data-chart]');
    chart.replaceChildren();
    const summary = $('[data-chart-summary]');
    if (withValue.length === 0) {
      summary.textContent = `No ${site.label.toLowerCase()} values in this range.`;
    } else {
      chart.append(drawChart(withValue.map((e) => ({ date: e.date, value: e.values[site.id]! })), baseline, unit));
      const last = withValue[withValue.length - 1]!;
      const lastV = last.values[site.id]!;
      summary.textContent = baseEntry && baseEntry !== last
        ? `${site.label}: ${show(lastV, site.quantity)} ${unit} on ${formatDate(last.date)}, ${formatChange(fromCanonical(lastV - baseline!, site.quantity, units))} ${unit} since ${formatDate(baseEntry.date)}.`
        : `${site.label}: ${show(lastV, site.quantity)} ${unit} on ${formatDate(last.date)}.`;
    }

    // Table.
    $('[data-col-site]').textContent = `${site.label} (${unit})`;
    const tbody = $('[data-rows]');
    tbody.replaceChildren();
    for (const e of sortEntries(ranged, newestFirst)) {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      const day = document.createElement('span');
      day.className = 'tr-date';
      day.textContent = formatDate(e.date);
      th.append(day);
      const sub = document.createElement('span');
      sub.className = 'data-table__sub';
      sub.textContent = [e.label, `${measuredCount(e)} of ${SITES.length} measured`].filter(Boolean).join(' · ');
      th.append(sub);
      const v = e.values[site.id];
      const val = document.createElement('td');
      val.textContent = typeof v === 'number' ? String(show(v, site.quantity)) : '—';
      const diff = document.createElement('td');
      diff.textContent = typeof v === 'number' && baseline !== null ? `${formatChange(fromCanonical(v - baseline, site.quantity, units))}` : '—';
      const actions = document.createElement('span');
      actions.className = 'tr-actions';
      const edit = document.createElement('button');
      edit.type = 'button'; edit.className = 'btn--quiet'; edit.textContent = 'Edit';
      edit.setAttribute('aria-label', `Edit the entry for ${formatDate(e.date)}`);
      edit.addEventListener('click', () => loadIntoForm(e));
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'btn--quiet'; del.textContent = 'Delete';
      del.setAttribute('aria-label', `Delete the entry for ${formatDate(e.date)}`);
      del.addEventListener('click', () => {
        undo = { entry: e, index: entries.indexOf(e) };
        void commit(entries.filter((x) => x.id !== e.id));
        if (editing === e.id) resetForm();
        say(`Deleted the entry for ${formatDate(e.date)}.`, true);
      });
      actions.append(edit, del);
      th.append(actions);
      tr.append(th, val, diff);
      tbody.append(tr);
    }

    // Comparison of any two entries.
    const all = sortEntries(entries, false);
    const opts = all.map((e): [string, string] => [e.id, formatDate(e.date) + (e.label ? ` · ${e.label}` : '')]);
    fillSelect(compareA, opts, compareA.value || all[0]!.id);
    fillSelect(compareB, opts, compareB.value || all[all.length - 1]!.id);
    if (!compareA.dataset.touched) compareA.value = all[0]!.id;
    if (!compareB.dataset.touched) compareB.value = all[all.length - 1]!.id;
    const a = entries.find((e) => e.id === compareA.value)!;
    const b = entries.find((e) => e.id === compareB.value)!;
    const comparison = compareSnapshots({ date: a.date, values: a.values }, { date: b.date, values: b.values }, SITES);
    const rows = $('[data-compare-rows]');
    rows.replaceChildren();
    for (const row of comparison.rows) {
      if (row.status !== 'compared') continue;
      const tr = document.createElement('tr');
      const u = unitLabel(row.site.quantity, units);
      const th = document.createElement('th');
      th.scope = 'row';
      th.append(row.site.label);
      const sub = document.createElement('span');
      sub.className = 'data-table__sub';
      sub.textContent = `${show(row.earlier, row.site.quantity)} → ${show(row.later, row.site.quantity)} ${u}`;
      th.append(sub);
      const c = document.createElement('td');
      c.textContent = `${formatChange(fromCanonical(row.change, row.site.quantity, units))} ${u}`;
      const p = document.createElement('td');
      p.textContent = row.percent === null ? '—' : formatPercent(row.percent);
      tr.append(th, c, p);
      rows.append(tr);
    }
    const compared = comparison.rows.filter((r) => r.status === 'compared').length;
    $('[data-compare-note]').textContent = a === b ? 'Pick two different entries.'
      : compared === 0 ? 'These two entries have no area measured on both.'
      : `${compared} of ${SITES.length} areas were measured on both dates.`;
  }

  chartSite.addEventListener('change', () => { chartBaseline.value = 'first'; render(); });
  chartRange.addEventListener('change', () => { chartBaseline.value = 'first'; render(); });
  chartBaseline.addEventListener('change', render);
  compareA.addEventListener('change', () => { compareA.dataset.touched = '1'; render(); });
  compareB.addEventListener('change', () => { compareB.dataset.touched = '1'; render(); });
  $<HTMLButtonElement>('[data-action="sort"]').addEventListener('click', (e) => {
    newestFirst = !newestFirst;
    (e.currentTarget as HTMLButtonElement).textContent = newestFirst ? 'Newest first' : 'Oldest first';
    render();
  });

  // ── import and export ──────────────────────────────────────────────
  const importBox = $('[data-import]');
  const fileInput = $<HTMLInputElement>('[data-import-file]');
  const orderSelect = $<HTMLSelectElement>('[data-date-order-select]');

  function showReport(): void {
    if (!report) return;
    importBox.hidden = false;
    const fatal = $('[data-import-fatal]');
    fatal.hidden = !report.fatal;
    fatal.textContent = report.fatal ?? '';
    $('[data-import-body]').hidden = Boolean(report.fatal);
    $<HTMLButtonElement>('[data-action="confirm-import"]').disabled = Boolean(report.fatal) || report.entries.length === 0;
    if (report.fatal) return;

    $('[data-date-order]').hidden = !report.needsDateOrder && !orderSelect.value;
    const facts = $('[data-import-facts]');
    const li = (text: string) => { const l = document.createElement('li'); l.textContent = text; return l; };
    const clashes = report.entries.filter((e) => entries.some((x) => x.date === e.date)).length;
    facts.replaceChildren(
      li(report.needsDateOrder ? 'Choose how the dates are written to continue.' : `${report.entries.length} ${report.entries.length === 1 ? 'entry' : 'entries'} ready to import${report.skippedRows ? `; ${report.skippedRows} ${report.skippedRows === 1 ? 'row' : 'rows'} skipped (no date or no values)` : ''}.`),
      li(`Dates from "${report.dateColumn}".`),
      li(`Measurements: ${report.columns.map((c) => `${siteOf(c.site).label} in ${unitLabel(c.quantity, c.unit)}${c.assumedUnit ? ' (no unit in the header, so the units chosen above were used)' : ''}`).join('; ')}.`),
      ...(report.labelColumn ? [li(`Labels from "${report.labelColumn}".`)] : []),
      ...(report.unused.length ? [li(`Not used by this tool: ${report.unused.join(', ')}.`)] : []),
      ...(report.unknown.length ? [li(`Not recognised, ignored: ${report.unknown.join(', ')}.`)] : []),
      ...(clashes ? [li(`${clashes} of these dates are already in your history.`)] : []),
    );

    const table = $('[data-import-preview]');
    table.replaceChildren();
    if (report.entries.length) {
      const head = document.createElement('tr');
      for (const h of ['Date', ...report.columns.map((c) => `${siteOf(c.site).label} (${unitLabel(c.quantity, units)})`)]) {
        const th = document.createElement('th'); th.scope = 'col'; th.textContent = h; head.append(th);
      }
      const thead = document.createElement('thead'); thead.append(head);
      const tbody = document.createElement('tbody');
      for (const e of report.entries.slice(0, 5)) {
        const tr = document.createElement('tr');
        const td0 = document.createElement('td'); td0.textContent = formatDate(e.date); tr.append(td0);
        for (const c of report.columns) {
          const td = document.createElement('td');
          const v = e.values[c.site];
          td.textContent = typeof v === 'number' ? String(show(v, c.quantity)) : '—';
          tr.append(td);
        }
        tbody.append(tr);
      }
      const caption = document.createElement('caption');
      caption.textContent = report.entries.length > 5 ? `First 5 of ${report.entries.length}` : 'Everything to import';
      table.append(caption, thead, tbody);
    }
    const box = $<HTMLDetailsElement>('[data-import-problems-box]');
    box.hidden = report.problemCount === 0;
    $('[data-import-problems-title]').textContent = `${report.problemCount} ${report.problemCount === 1 ? 'problem' : 'problems'} in the file`;
    $('[data-import-problems]').replaceChildren(...report.problems.map(li), ...(report.problemCount > report.problems.length ? [li(`…and ${report.problemCount - report.problems.length} more.`)] : []));
  }

  function analyse(): void {
    report = importCsv(importText, { units, dateOrder: (orderSelect.value || null) as DateOrder | null });
    showReport();
  }

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    orderSelect.value = '';
    if (file.size > MAX_FILE_BYTES) {
      report = { entries: [], columns: [], dateColumn: null, labelColumn: null, unused: [], activity: [], unknown: [], problems: [], problemCount: 0, skippedRows: 0, needsDateOrder: false, fatal: 'The file is larger than 2 MB. Export a shorter period, or remove columns you do not need.' };
      showReport();
      track('web_tool_error', { tool_id: TOOL_ID, page_type: 'tool', error_code: 'file_too_large' });
      return;
    }
    importText = await file.text();
    analyse();
    trackStartedOnce(TOOL_ID);
    if (report?.fatal) track('web_tool_error', { tool_id: TOOL_ID, page_type: 'tool', error_code: 'invalid_input' });
  });
  orderSelect.addEventListener('change', analyse);
  $('[data-action="cancel-import"]').addEventListener('click', () => { importBox.hidden = true; report = null; importText = ''; });
  $('[data-action="confirm-import"]').addEventListener('click', () => {
    if (!report || report.fatal || report.entries.length === 0) return;
    const mode = root.querySelector<HTMLInputElement>('input[name="tr-mode"]:checked')!.value;
    const rule = root.querySelector<HTMLInputElement>('input[name="tr-dup"]:checked')!.value as 'keep' | 'replace';
    if (mode === 'replace') {
      void commit(report.entries);
      say(`Replaced your history with ${report.entries.length} imported entries.`);
    } else {
      const merged = mergeEntries(entries, report.entries, rule);
      void commit(merged.entries);
      say(`Imported ${merged.added} new ${merged.added === 1 ? 'entry' : 'entries'}${merged.replaced ? `, replaced ${merged.replaced}` : ''}${merged.kept ? `, kept ${merged.kept} existing` : ''}.`);
    }
    importBox.hidden = true;
    report = null;
    importText = '';
    track('web_tool_completed', { tool_id: TOOL_ID, page_type: 'tool' });
  });
  $('[data-action="export"]').addEventListener('click', () => {
    downloadBlob(new Blob([entriesToCsv(entries)], { type: 'text/csv;charset=utf-8' }), 'body-measurements.csv');
    track('web_tool_exported', { tool_id: TOOL_ID, page_type: 'tool', export_format: 'csv' });
  });

  // ── keeping and clearing ───────────────────────────────────────────
  remember.addEventListener('change', async () => {
    if (remember.checked) {
      try {
        await startRemembering(entries);
        say('Your entries will be kept in this browser on this device.');
      } catch {
        remember.checked = false;
        await stopRemembering();
        say('This browser does not allow keeping data here (private browsing does this). Your entries stay until you close the tab.');
      }
    } else {
      await stopRemembering();
      say('Nothing is kept on this device any more. Your entries stay until you close the tab.');
    }
  });
  const confirmBox = $('[data-confirm-clear]');
  $('[data-action="clear-all"]').addEventListener('click', () => {
    confirmBox.hidden = false;
    $('[data-confirm-clear-text]').textContent = `Delete all ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}${isRemembering() ? ', here and in this browser’s storage' : ''}? This cannot be undone. Download the CSV first if you might want them back.`;
  });
  $('[data-action="cancel-clear"]').addEventListener('click', () => { confirmBox.hidden = true; });
  $('[data-action="confirm-clear"]').addEventListener('click', async () => {
    confirmBox.hidden = true;
    undo = null;
    resetForm();
    // Say it is done only once the device copy is emptied too.
    await commit([]);
    say('All entries deleted.');
  });

  // ── start ──────────────────────────────────────────────────────────
  remember.checked = isRemembering();
  render();
  if (remember.checked) {
    loadEntries().then((stored) => {
      entries = stored;
      render();
      if (stored.length) say(`Loaded ${stored.length} ${stored.length === 1 ? 'entry' : 'entries'} kept on this device.`);
    }).catch(() => say('Could not read the entries kept on this device.'));
  }
  track('web_tool_view', { tool_id: TOOL_ID, page_type: 'tool' });
}
