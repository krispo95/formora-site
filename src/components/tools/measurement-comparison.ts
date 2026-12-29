import { compareSnapshots, type Comparison, type Snapshot } from '../../lib/calculations/compare';
import { formatDate, formatSpan, parseCalendarDate, type CalendarDate } from '../../lib/dates';
import { SITES, PLAUSIBLE, csvColumn } from '../../lib/measurements';
import {
  fromCanonical, parseDecimal, roundForDisplay, toCanonical, unitLabel, type UnitSystem,
} from '../../lib/units';
import { toCsv } from '../../lib/export/csv';
import { downloadBlob } from '../../lib/export/download';
import { cardRows, cardSize, drawComparisonCard, renderComparisonCard, type CardOptions } from '../../lib/export/comparison-card';
import { onThemePicked, paintSwatches } from '../../lib/export/swatches';
import { track, trackStartedOnce } from '../../lib/analytics/track';
import { formatChange, formatPercent } from '../../lib/format';

const TOOL_ID = 'T02';

/** Sample values in kg/cm. Invented, and labelled as such on screen. */
const SAMPLE: { a: Snapshot; b: Snapshot } = {
  a: { date: '2026-09-01' as CalendarDate, values: { weight: 68.4, waist: 80, hips: 101, chest: 92, upper_arm_left: 29.5, upper_arm_right: 30, thigh_left: 58, thigh_right: 58.5 } },
  b: { date: '2026-11-24' as CalendarDate, values: { weight: 67.9, waist: 77, hips: 99.5, chest: 91.5, upper_arm_left: 29.5, upper_arm_right: 30.5, thigh_left: 57, thigh_right: 57.5 } },
};

export function mountMeasurementComparison(form: HTMLFormElement): void {
  const page = form.closest<HTMLElement>('[data-tool-id]') ?? document.body;
  const result = page.querySelector<HTMLElement>('[data-result]')!;
  const cta = page.querySelector<HTMLElement>('[data-cta="after_result"]');
  const badge = form.querySelector<HTMLElement>('[data-sample-badge]')!;
  const formError = form.querySelector<HTMLElement>('[data-form-error]')!;

  let units: UnitSystem = 'metric';
  let isSample = false;
  /** Canonical values (kg/cm), keyed `${site}:${side}`. The inputs only display these. */
  const values = new Map<string, number>();
  let last: Comparison | null = null;

  const cardPreview = result.querySelector<HTMLCanvasElement>('[data-card-preview]')!;
  const cardSites = result.querySelector<HTMLElement>('[data-card-sites]')!;
  const cardEmpty = result.querySelector<HTMLElement>('[data-card-empty]')!;
  const pngButton = result.querySelector<HTMLButtonElement>('[data-action="png"]')!;
  let themeId = 'lavender';
  /** Sites unticked for the image. Kept as exclusions so a newly compared site appears ticked. */
  const hiddenSites = new Set<string>();
  const shown = (key: string) => result.querySelector<HTMLInputElement>(`[data-card-show="${key}"]`)!.checked;

  const inputs = [...form.querySelectorAll<HTMLInputElement>('input[data-site]')];
  const dateA = form.querySelector<HTMLInputElement>('[data-date="a"]')!;
  const dateB = form.querySelector<HTMLInputElement>('[data-date="b"]')!;

  const siteOf = (input: HTMLInputElement) => SITES.find((s) => s.id === input.dataset.site)!;
  const keyOf = (input: HTMLInputElement) => `${input.dataset.site}:${input.dataset.side}`;

  function showInput(input: HTMLInputElement): void {
    const value = values.get(keyOf(input));
    input.value = value === undefined ? '' : String(roundForDisplay(fromCanonical(value, siteOf(input).quantity, units), 2));
  }

  function readInput(input: HTMLInputElement): void {
    const site = siteOf(input);
    const parsed = parseDecimal(input.value);
    const key = keyOf(input);
    if (parsed === null) {
      values.delete(key);
      input.setAttribute('aria-invalid', String(input.value.trim() !== ''));
      return;
    }
    const canonical = toCanonical(parsed, site.quantity, units);
    const bounds = PLAUSIBLE[site.quantity];
    if (canonical < bounds.min || canonical > bounds.max) {
      values.delete(key);
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    values.set(key, canonical);
    input.setAttribute('aria-invalid', 'false');
  }

  function snapshot(side: 'a' | 'b'): Snapshot {
    const out: Snapshot = { date: parseCalendarDate((side === 'a' ? dateA : dateB).value), values: {} };
    for (const site of SITES) out.values[site.id] = values.get(`${site.id}:${side}`) ?? null;
    return out;
  }

  function cardOptions(): CardOptions {
    return {
      units,
      earlier: snapshot('a').date,
      later: snapshot('b').date,
      isSample,
      themeId,
      hidden: hiddenSites,
      showDates: shown('dates'),
      showValues: shown('values'),
      showPercent: shown('percent'),
      signature: shown('signature'),
    };
  }

  /** One checkbox per compared site, rebuilt only when that list changes so focus is not lost. */
  function syncSiteChecks(comparison: Comparison): void {
    const ids = comparison.rows.filter((r) => r.status === 'compared').map((r) => r.site.id);
    const current = [...cardSites.querySelectorAll<HTMLInputElement>('input')].map((i) => i.value);
    if (ids.join() === current.join()) return;
    cardSites.replaceChildren(...ids.map((id) => {
      const label = document.createElement('label');
      label.className = 'check';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.value = id;
      box.checked = !hiddenSites.has(id);
      label.append(box, ` ${SITES.find((s) => s.id === id)!.label}`);
      return label;
    }));
  }

  let cardFrame = 0;
  function drawCard(): void {
    if (cardFrame) return;
    cardFrame = requestAnimationFrame(() => {
      cardFrame = 0;
      if (!last) return;
      const options = cardOptions();
      const count = cardRows(last, options).length;
      const { width, height } = cardSize(count);
      if (cardPreview.width !== width || cardPreview.height !== height) {
        cardPreview.width = width;
        cardPreview.height = height;
      }
      drawComparisonCard(cardPreview.getContext('2d')!, last, options);
      cardEmpty.hidden = count > 0;
      pngButton.disabled = count === 0;
    });
  }

  function render(): void {
    const invalid = inputs.filter((i) => i.getAttribute('aria-invalid') === 'true');
    formError.hidden = invalid.length === 0;
    formError.textContent = invalid.length === 0 ? '' : `Check ${invalid.length === 1 ? 'one value' : `${invalid.length} values`}: enter numbers only, within a realistic range for an adult.`;

    const comparison = compareSnapshots(snapshot('a'), snapshot('b'), SITES);
    const compared = comparison.rows.filter((r) => r.status === 'compared');
    last = compared.length > 0 ? comparison : null;
    result.hidden = compared.length === 0;
    if (cta) cta.hidden = compared.length === 0;
    if (compared.length === 0) return;
    syncSiteChecks(comparison);
    drawCard();

    const a = snapshot('a').date;
    const b = snapshot('b').date;
    const span = comparison.days !== null && a && b
      ? `between ${formatDate(a)} and ${formatDate(b)} (${formatSpan(comparison.days)})`
      : 'between the two sets';
    result.querySelector('[data-summary]')!.textContent =
      `${compared.length} of ${SITES.length} measurements compared ${span}.` +
      (comparison.reversed ? ' The "earlier" date is after the "later" one. Changes are shown from the first column to the second.' : '');
    result.querySelector('[data-caption]')!.textContent = isSample ? 'Sample data, not a real person’s measurements.' : `Units: ${unitLabel('mass', units)}, ${unitLabel('length', units)}`;

    const tbody = result.querySelector<HTMLElement>('[data-rows]')!;
    const bars = result.querySelector<HTMLElement>('[data-bars]')!;
    tbody.replaceChildren();
    bars.replaceChildren();
    const maxPercent = Math.max(1, ...compared.map((r) => (r.status === 'compared' && r.percent !== null ? Math.abs(r.percent) : 0)));

    for (const row of compared) {
      if (row.status !== 'compared') continue;
      const q = row.site.quantity;
      const unit = unitLabel(q, units);
      const tr = document.createElement('tr');
      const name = document.createElement('th');
      name.setAttribute('scope', 'row');
      const values = document.createElement('span');
      values.className = 'data-table__sub';
      values.textContent = `${roundForDisplay(fromCanonical(row.earlier, q, units))} → ${roundForDisplay(fromCanonical(row.later, q, units))} ${unit}`;
      name.append(row.site.label, values);
      const change = document.createElement('td');
      change.textContent = `${formatChange(fromCanonical(row.change, q, units))} ${unit}`;
      const percent = document.createElement('td');
      percent.textContent = row.percent === null ? '—' : formatPercent(row.percent);
      tr.append(name, change, percent);
      tbody.append(tr);

      if (row.percent !== null) {
        const li = document.createElement('li');
        const label = document.createElement('span');
        label.textContent = row.site.label;
        const trackEl = document.createElement('span');
        trackEl.className = 'bars__track';
        const fill = document.createElement('span');
        fill.className = 'bars__fill';
        const width = (Math.abs(row.percent) / maxPercent) * 50;
        fill.style.width = `${width}%`;
        fill.style.left = row.percent < 0 ? `${50 - width}%` : '50%';
        trackEl.append(fill);
        const value = document.createElement('span');
        value.className = 'bars__value';
        value.textContent = formatPercent(row.percent);
        li.append(label, trackEl, value);
        bars.append(li);
      }
    }

    const missing = comparison.rows.filter((r) => r.status === 'insufficient' && (r.earlier !== null || r.later !== null));
    result.querySelector('[data-missing]')!.textContent = missing.length === 0 ? ''
      : `Not measured on both dates, so not compared: ${missing.map((r) => r.site.label).join(', ')}.`;
    track('web_tool_completed', { tool_id: TOOL_ID, page_type: 'tool' });
  }

  function setUnits(next: UnitSystem): void {
    units = next;
    form.querySelectorAll<HTMLButtonElement>('[data-units]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.units === next)));
    form.querySelectorAll<HTMLElement>('[data-unit-label]').forEach((el) => {
      el.textContent = unitLabel(el.dataset.unitLabel === 'mass' ? 'mass' : 'length', units);
    });
    inputs.forEach(showInput);
    render();
  }

  function fill(sample: { a: Snapshot; b: Snapshot } | null): void {
    values.clear();
    if (sample) {
      for (const side of ['a', 'b'] as const) {
        for (const [site, value] of Object.entries(sample[side].values)) {
          if (typeof value === 'number') values.set(`${site}:${side}`, value);
        }
      }
    }
    dateA.value = sample?.a.date ?? '';
    dateB.value = sample?.b.date ?? '';
    inputs.forEach((input) => { input.removeAttribute('aria-invalid'); showInput(input); });
    isSample = sample !== null;
    badge.hidden = !isSample;
    render();
  }

  form.addEventListener('input', (event) => {
    const target = event.target as HTMLInputElement;
    if (target.matches('input[data-site]')) readInput(target);
    if (isSample) { isSample = false; badge.hidden = true; }
    trackStartedOnce(TOOL_ID);
    render();
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  form.querySelectorAll<HTMLButtonElement>('[data-units]').forEach((button) => {
    button.addEventListener('click', () => setUnits(button.dataset.units === 'us' ? 'us' : 'metric'));
  });
  form.querySelector('[data-action="sample"]')!.addEventListener('click', () => fill(SAMPLE));
  form.querySelector('[data-action="clear"]')!.addEventListener('click', () => fill(null));

  result.querySelector('[data-action="csv"]')!.addEventListener('click', () => {
    if (!last) return;
    const a = snapshot('a');
    const b = snapshot('b');
    const header = ['date', ...SITES.map(csvColumn)];
    const rows = [a, b].map((s) => [s.date ?? '', ...SITES.map((site) => s.values[site.id] ?? null)]);
    const csv = toCsv(header, rows);
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'measurement-comparison.csv');
    track('web_tool_exported', { tool_id: TOOL_ID, page_type: 'tool', export_format: 'csv' });
  });

  pngButton.addEventListener('click', async () => {
    if (!last || cardRows(last, cardOptions()).length === 0) return;
    try {
      const blob = await renderComparisonCard(last, cardOptions());
      downloadBlob(blob, 'measurement-comparison.png');
      track('web_tool_exported', { tool_id: TOOL_ID, page_type: 'tool', export_format: 'png' });
    } catch {
      track('web_tool_error', { tool_id: TOOL_ID, page_type: 'tool', error_code: 'export_failed' });
    }
  });

  paintSwatches(result);
  onThemePicked(result, (id) => { themeId = id; drawCard(); });
  cardSites.addEventListener('change', (event) => {
    const box = event.target as HTMLInputElement;
    if (box.checked) hiddenSites.delete(box.value); else hiddenSites.add(box.value);
    drawCard();
  });
  result.querySelectorAll('[data-card-show]').forEach((box) => box.addEventListener('change', drawCard));

  track('web_tool_view', { tool_id: TOOL_ID, page_type: 'tool' });
}
