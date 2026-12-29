import { parseDecimal, toCanonical, fromCanonical, roundForDisplay, unitLabel, type UnitSystem } from '../../lib/units';
import { dayNumber, formatDate, parseCalendarDate, todayLocal } from '../../lib/dates';
import { PLAUSIBLE } from '../../lib/measurements';
import { newId } from '../../lib/tracker/entries';
import { toCsv } from '../../lib/export/csv';
import { downloadBlob } from '../../lib/export/download';
import { optInStore } from '../../lib/storage/opt-in';
import { MAX_ENTRIES, injectionsCsv, isGlp1Data, readDraft, sortInjections, type FieldError, type Glp1Data, type Injection } from '../../lib/glp1/log';

/**
 * The injection log page. Like the cycle tracker it sends no analytics at
 * all: the tool's name alone says something about a person's health.
 */

const SVG = 'http://www.w3.org/2000/svg';
export const store = optInStore<Glp1Data>('formora-glp1-log', 'formora.glp1.remember', isGlp1Data);

const MESSAGES: Record<FieldError, string> = {
  date: 'Pick the date of the injection.',
  time: 'Use a time like 08:30, or leave it empty.',
  dose: 'Enter the dose you injected as a number, for example 0.25. Use the amount on your prescription or the pen’s dose counter, not the total printed on a multi-dose pen.',
  unit: 'Choose the unit of the dose you injected, as on your prescription or pen.',
  site: 'Choose an injection site from the list, or leave it empty.',
};

export function mountGlp1Log(root: HTMLElement): void {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const status = $('[data-status]');
  const field = (name: string) => $<HTMLInputElement | HTMLSelectElement>(`[data-field="${name}"]`);

  let data: Glp1Data = { injections: [], weights: [] };
  let editing: string | null = null;
  let undo: { item: Injection; index: number } | null = null;
  let units: UnitSystem = 'metric';

  field('date').value = todayLocal();
  $<HTMLInputElement>('[data-weight-date]').value = todayLocal();
  const remember = $<HTMLInputElement>('[data-remember]');
  remember.checked = store.isRemembering();
  if (remember.checked) {
    void store.load().then((saved) => {
      if (saved) { data = saved; render(); status.textContent = `Loaded ${saved.injections.length} injections saved on this device.`; }
    }).catch(() => { status.textContent = 'Could not open the log saved in this browser.'; });
  }

  async function commit(next: Glp1Data): Promise<void> {
    data = next;
    render();
    try { await store.save(data); } catch { status.textContent = 'Could not save on this device. The log is still here until you close the tab.'; }
  }

  function render(): void {
    const has = data.injections.length > 0;
    $('[data-empty]').hidden = has;
    $('[data-history]').hidden = !has;
    $$<HTMLButtonElement>('[data-needs-entries]').forEach((b) => { b.disabled = !has && data.weights.length === 0; });
    const body = $('[data-rows]');
    body.replaceChildren();
    for (const i of sortInjections(data.injections)) {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = `${formatDate(i.date)}${i.time ? `, ${i.time}` : ''}`;
      const labels = ['Medicine', 'Dose', 'Site', 'Note'];
      const cells = [i.medicine || '—', `${i.dose} ${i.unit}`, i.site || '—', i.note || ''].map((t, k) => {
        const td = Object.assign(document.createElement('td'), { textContent: t });
        td.dataset.label = labels[k]!;
        return td;
      });
      const act = document.createElement('td');
      act.className = 'gl-actions';
      for (const [label, fn] of [['Edit', () => startEdit(i)], ['Delete', () => remove(i)]] as const) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn--quiet tr-act';
        b.textContent = label;
        b.setAttribute('aria-label', `${label} the injection on ${th.textContent}`);
        b.addEventListener('click', fn);
        act.append(b);
      }
      tr.append(th, ...cells, act);
      body.append(tr);
    }
    $('[data-print-count]').textContent = `${data.injections.length} ${data.injections.length === 1 ? 'entry' : 'entries'}`;
    renderWeights();
  }

  function renderWeights(): void {
    const box = $('[data-weight-chart]');
    const list = [...data.weights].sort((a, b) => (a.date < b.date ? -1 : 1));
    $('[data-weight-count]').textContent = String(list.length);
    const ul = $('[data-weight-list]');
    ul.replaceChildren(...[...list].reverse().slice(0, 200).map((w) => {
      const li = document.createElement('li');
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn--quiet tr-act';
      del.textContent = 'Delete';
      del.setAttribute('aria-label', `Delete the weight on ${formatDate(w.date)}`);
      del.addEventListener('click', () => { void commit({ ...data, weights: data.weights.filter((x) => x.id !== w.id) }); });
      li.append(`${formatDate(w.date)} — ${roundForDisplay(fromCanonical(w.kg, 'mass', units), 2)} ${unitLabel('mass', units)} `, del);
      return li;
    }));
    box.replaceChildren();
    $('[data-weight-chart-note]').hidden = list.length < 2;
    if (list.length < 2) return;
    const W = Math.round(Math.min(720, Math.max(320, box.clientWidth || 640)));
    const H = Math.round(W * 0.38) + 40, L = 52, R = 14, T = 14, B = 32;
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('role', 'img');
    const el = (name: string, attrs: Record<string, string | number>, text?: string) => {
      const e = document.createElementNS(SVG, name);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
      if (text !== undefined) e.textContent = text;
      svg.append(e);
    };
    const vals = list.map((w) => fromCanonical(w.kg, 'mass', units));
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = Math.max((hi - lo) * 0.1, 0.5);
    lo -= pad; hi += pad;
    const d0 = dayNumber(list[0]!.date), d1 = dayNumber(list[list.length - 1]!.date);
    const x = (d: string) => (d1 === d0 ? (L + W - R) / 2 : L + ((dayNumber(d as never) - d0) / (d1 - d0)) * (W - L - R));
    const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    for (let i = 0; i <= 3; i++) {
      const v = lo + ((hi - lo) * i) / 3;
      el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'tr-grid-line' });
      el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'tr-axis' }, String(roundForDisplay(v)));
    }
    // Injection days as ticks along the bottom: when they happened, nothing more.
    for (const i of data.injections) {
      const n = dayNumber(i.date);
      if (n >= d0 && n <= d1) el('line', { x1: x(i.date), x2: x(i.date), y1: H - B - 8, y2: H - B, class: 'gl-tick' });
    }
    el('polyline', { points: list.map((w, k) => `${x(w.date)},${y(vals[k]!)}`).join(' '), class: 'tr-line' });
    for (const [k, w] of list.entries()) el('circle', { cx: x(w.date), cy: y(vals[k]!), r: 3.5, class: 'tr-dot' });
    el('text', { x: L, y: H - 10, class: 'tr-axis' }, formatDate(list[0]!.date));
    el('text', { x: W - R, y: H - 10, 'text-anchor': 'end', class: 'tr-axis' }, formatDate(list[list.length - 1]!.date));
    svg.setAttribute('aria-label', `Chart of ${list.length} weights in ${unitLabel('mass', units)}, with injection days marked along the bottom. The weights are listed below.`);
    box.append(svg);
  }

  // ── form ──────────────────────────────────────────────────────────
  function clearForm(): void {
    editing = null;
    for (const name of ['time', 'medicine', 'dose', 'note']) field(name).value = '';
    field('site').value = '';
    field('date').value = todayLocal();
    $('[data-submit]').textContent = 'Add to log';
    $('[data-action="cancel-edit"]').hidden = true;
    $('[data-form-error]').hidden = true;
    $$('[data-field]').forEach((f) => f.removeAttribute('aria-invalid'));
  }

  function startEdit(i: Injection): void {
    editing = i.id;
    field('date').value = i.date;
    field('time').value = i.time;
    field('medicine').value = i.medicine;
    field('dose').value = i.dose;
    field('unit').value = i.unit;
    field('site').value = i.site;
    field('note').value = i.note;
    $('[data-submit]').textContent = 'Save changes';
    $('[data-action="cancel-edit"]').hidden = false;
    field('dose').focus();
  }

  function remove(i: Injection): void {
    const index = data.injections.findIndex((x) => x.id === i.id);
    undo = { item: i, index };
    void commit({ ...data, injections: data.injections.filter((x) => x.id !== i.id) });
    status.replaceChildren(`Deleted the injection on ${formatDate(i.date)}. `);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn--quiet tr-undo';
    b.textContent = 'Undo';
    b.addEventListener('click', () => {
      if (!undo) return;
      const next = [...data.injections];
      next.splice(Math.min(undo.index, next.length), 0, undo.item);
      undo = null;
      void commit({ ...data, injections: next });
      status.textContent = 'Injection restored.';
    });
    status.append(b);
  }

  $('[data-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const get = (n: string) => field(n).value;
    const { injection, errors } = readDraft({ date: get('date'), time: get('time'), medicine: get('medicine'), dose: get('dose'), unit: get('unit'), site: get('site'), note: get('note') }, editing ?? newId());
    $$('[data-field]').forEach((f) => f.setAttribute('aria-invalid', String(errors.includes(f.dataset.field as FieldError))));
    const err = $('[data-form-error]');
    err.hidden = errors.length === 0;
    err.textContent = errors.map((x) => MESSAGES[x]).join(' ');
    if (!injection) return;
    if (!editing && data.injections.length >= MAX_ENTRIES) { err.hidden = false; err.textContent = `The log holds up to ${MAX_ENTRIES} entries.`; return; }
    const next = editing ? data.injections.map((x) => (x.id === editing ? injection : x)) : [...data.injections, injection];
    status.textContent = editing ? `Saved the injection on ${formatDate(injection.date)}.` : `Added ${injection.dose} ${injection.unit} on ${formatDate(injection.date)}.`;
    clearForm();
    void commit({ ...data, injections: next });
  });

  $('[data-weight-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const date = parseCalendarDate($<HTMLInputElement>('[data-weight-date]').value);
    const input = $<HTMLInputElement>('[data-weight]');
    const raw = parseDecimal(input.value);
    const kg = raw === null ? NaN : toCanonical(raw, 'mass', units);
    const ok = Boolean(date) && Number.isFinite(kg) && kg >= PLAUSIBLE.mass.min && kg <= PLAUSIBLE.mass.max;
    input.setAttribute('aria-invalid', String(!ok));
    $('[data-weight-error]').hidden = ok;
    if (!ok) return;
    input.value = '';
    void commit({ ...data, weights: [...data.weights, { id: newId(), date: date!, kg }] });
  });

  $$<HTMLButtonElement>('[data-units]').forEach((b) => b.addEventListener('click', () => {
    units = b.dataset.units as UnitSystem;
    $$('[data-units]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-unit-label]').forEach((x) => { x.textContent = unitLabel('mass', units); });
    render();
  }));

  // ── keep, print, export, clear ────────────────────────────────────
  remember.addEventListener('change', async () => {
    if (remember.checked) {
      await store.start(data);
      status.textContent = 'This log is now kept in this browser on this device.';
    } else {
      await store.stop();
      status.textContent = 'Nothing is kept on this device anymore.';
    }
  });

  addEventListener('beforeprint', () => document.documentElement.classList.add('is-printing-log'));
  addEventListener('afterprint', () => document.documentElement.classList.remove('is-printing-log'));

  root.addEventListener('click', async (e) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
    if (action === 'cancel-edit') clearForm();
    if (action === 'print') { $('[data-print-date]').textContent = formatDate(todayLocal()); window.print(); }
    if (action === 'csv') downloadBlob(new Blob([injectionsCsv(data.injections)], { type: 'text/csv' }), `injection-log-${todayLocal()}.csv`);
    if (action === 'weights-csv') {
      const csv = toCsv(['date', 'weight_kg'], [...data.weights].sort((a, b) => (a.date < b.date ? -1 : 1)).map((w) => [w.date, Math.round(w.kg * 100) / 100]));
      downloadBlob(new Blob([csv], { type: 'text/csv' }), `weights-${todayLocal()}.csv`);
    }
    if (action === 'clear') $('[data-confirm-clear]').hidden = false;
    if (action === 'cancel-clear') $('[data-confirm-clear]').hidden = true;
    if (action === 'confirm-clear') {
      $('[data-confirm-clear]').hidden = true;
      await commit({ injections: [], weights: [] });
      status.textContent = 'The log is empty.';
    }
  });

  render();
}
