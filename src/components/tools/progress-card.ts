import { drawProgressCard, type CardData, type CardMetric, TITLE_MAX, NOTE_MAX } from '../../lib/card/progress-card';
import { FORMATS } from '../../lib/image/layout';
import { SITES, PLAUSIBLE } from '../../lib/measurements';
import { parseDecimal, toCanonical, fromCanonical, roundForDisplay, unitLabel, type UnitSystem, type Quantity } from '../../lib/units';
import { parseCalendarDate } from '../../lib/dates';
import { canvasToBlob, makeCanvas, releaseCanvas } from '../../lib/export/canvas';
import { canShareFile, downloadBlob, shareFile } from '../../lib/export/download';
import { onThemePicked, paintSwatches } from '../../lib/export/swatches';
import { buildPdf, PAPER } from '../../lib/export/pdf';
import { track, trackStartedOnce } from '../../lib/analytics/track';

const TOOL_ID = 'T15';

/** Invented, labelled on the card as sample numbers. Canonical kg/cm. */
const SAMPLE = {
  title: 'November 2026',
  from: '2026-11-01', to: '2026-11-30',
  weight: [68.4, 67.6],
  measurements: [['waist', 80, 78], ['hips', 101, 100], ['chest', 92, 91.5]] as const,
  steps: 8450, workouts: 12,
  note: 'Walked to work most days. Slept better in the second half of the month.',
};

export function mountProgressCard(root: HTMLElement): void {
  const page = root.closest<HTMLElement>('[data-tool-id]') ?? document.body;
  const form = root.querySelector<HTMLFormElement>('[data-pc-form]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-pc-canvas]')!;
  const errorEl = root.querySelector<HTMLElement>('[data-pc-error]')!;
  const badge = root.querySelector<HTMLElement>('[data-sample-badge]')!;
  const titleInput = root.querySelector<HTMLInputElement>('[data-pc-title]')!;
  const fromInput = root.querySelector<HTMLInputElement>('[data-pc-from]')!;
  const toInput = root.querySelector<HTMLInputElement>('[data-pc-to]')!;
  const formatSel = root.querySelector<HTMLSelectElement>('[data-pc-format]')!;
  const signature = root.querySelector<HTMLInputElement>('[data-pc-signature]')!;
  const cta = page.querySelector<HTMLElement>('[data-cta="after_result"]');
  const metricBox = (id: string) => root.querySelector<HTMLElement>(`[data-metric="${id}"]`)!;
  const shown = (id: string) => metricBox(id).querySelector<HTMLInputElement>('[data-show]')!.checked;

  let units: UnitSystem = 'metric';
  let themeId = 'lavender';
  let isSample = false;
  /** Canonical values behind the number inputs, keyed by the input, so a unit switch loses nothing. */
  const canonical = new Map<HTMLInputElement, number>();

  titleInput.value = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date());

  function quantityOf(input: HTMLInputElement): Quantity {
    return input.closest('[data-metric="weight"]') ? 'mass' : 'length';
  }

  function readNumber(input: HTMLInputElement): boolean {
    const raw = input.value.trim();
    if (!raw) { canonical.delete(input); input.removeAttribute('aria-invalid'); return true; }
    const value = parseDecimal(raw);
    const q = quantityOf(input);
    const c = value === null ? null : toCanonical(value, q, units);
    const ok = c !== null && c >= PLAUSIBLE[q].min && c <= PLAUSIBLE[q].max;
    if (ok) canonical.set(input, c); else canonical.delete(input);
    input.setAttribute('aria-invalid', String(!ok));
    return ok;
  }

  function count(id: string, max: number): number | null | 'bad' {
    const input = metricBox(id).querySelector<HTMLInputElement>('[data-value]')!;
    const raw = input.value.trim().replace(/[\s,]/g, '');
    if (!raw) { input.removeAttribute('aria-invalid'); return null; }
    const ok = /^\d+$/.test(raw) && Number(raw) <= max;
    input.setAttribute('aria-invalid', String(!ok));
    return ok ? Number(raw) : 'bad';
  }

  function data(): { card: CardData; invalid: number } {
    let invalid = 0;
    const metrics: CardMetric[] = [];
    const pair = (box: HTMLElement): [number, number] | null => {
      const [a, b] = [box.querySelector<HTMLInputElement>('[data-start]')!, box.querySelector<HTMLInputElement>('[data-end]')!];
      const ca = canonical.get(a), cb = canonical.get(b);
      if (a.getAttribute('aria-invalid') === 'true') invalid++;
      if (b.getAttribute('aria-invalid') === 'true') invalid++;
      return ca !== undefined && cb !== undefined ? [ca, cb] : null;
    };
    const w = pair(metricBox('weight'));
    if (w && shown('weight')) metrics.push({ kind: 'change', label: 'Weight', quantity: 'mass', start: w[0], end: w[1] });
    for (const id of ['m0', 'm1', 'm2']) {
      const box = metricBox(id);
      const site = SITES.find((s) => s.id === box.querySelector<HTMLSelectElement>('[data-site]')!.value)!;
      const p = pair(box);
      if (p && shown(id)) metrics.push({ kind: 'change', label: site.label, quantity: 'length', start: p[0], end: p[1] });
    }
    const steps = count('steps', 100000);
    const workouts = count('workouts', 1000);
    if (steps === 'bad') invalid++;
    if (workouts === 'bad') invalid++;
    if (typeof steps === 'number' && shown('steps')) metrics.push({ kind: 'count', label: 'Steps', value: steps, caption: 'average per day' });
    if (typeof workouts === 'number' && shown('workouts')) metrics.push({ kind: 'count', label: 'Workouts', value: workouts, caption: 'logged' });
    const noteInput = metricBox('note').querySelector<HTMLTextAreaElement>('[data-value]')!;
    return {
      invalid,
      card: {
        title: titleInput.value.slice(0, TITLE_MAX).trim(),
        from: parseCalendarDate(fromInput.value),
        to: parseCalendarDate(toInput.value),
        units,
        metrics,
        note: shown('note') ? noteInput.value.slice(0, NOTE_MAX) : '',
        isSample,
      },
    };
  }

  const format = () => FORMATS.find((f) => f.id === formatSel.value) ?? FORMATS[0]!;
  const style = () => ({ format: format(), themeId, signature: signature.checked });

  let frame = 0;
  function requestDraw(): void {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const { card, invalid } = data();
      errorEl.hidden = invalid === 0;
      errorEl.textContent = invalid === 0 ? '' : `Check ${invalid === 1 ? 'one value' : `${invalid} values`}: enter numbers only, within a realistic range.`;
      const f = format();
      if (canvas.width !== f.width || canvas.height !== f.height) { canvas.width = f.width; canvas.height = f.height; }
      drawProgressCard(canvas.getContext('2d')!, card, style());
      const noteLen = metricBox('note').querySelector<HTMLTextAreaElement>('[data-value]')!.value.length;
      root.querySelector<HTMLElement>('[data-note-count]')!.textContent = `${noteLen} / ${NOTE_MAX}`;
      if (cta) cta.hidden = card.metrics.length === 0;
    });
  }

  async function render(type: 'image/png' | 'image/jpeg'): Promise<Blob> {
    const f = format();
    const { canvas: c, ctx } = makeCanvas(f.width, f.height);
    try {
      drawProgressCard(ctx, data().card, style());
      return await canvasToBlob(c, type);
    } finally {
      releaseCanvas(c);
    }
  }

  function setUnits(next: UnitSystem): void {
    units = next;
    root.querySelectorAll<HTMLButtonElement>('[data-units]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.units === next)));
    root.querySelectorAll<HTMLElement>('[data-unit-label]').forEach((el) => { el.textContent = unitLabel(el.dataset.unitLabel === 'mass' ? 'mass' : 'length', units); });
    for (const [input, value] of canonical) input.value = String(roundForDisplay(fromCanonical(value, quantityOf(input), units), 2));
    requestDraw();
  }

  function fill(sample: boolean): void {
    canonical.clear();
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input.input, textarea').forEach((el) => { el.value = ''; el.removeAttribute('aria-invalid'); });
    form.querySelectorAll<HTMLInputElement>('[data-show]').forEach((b) => { b.checked = true; });
    isSample = sample;
    badge.hidden = !sample;
    if (sample) {
      titleInput.value = SAMPLE.title;
      fromInput.value = SAMPLE.from;
      toInput.value = SAMPLE.to;
      const set = (input: HTMLInputElement, value: number) => {
        canonical.set(input, value);
        input.value = String(roundForDisplay(fromCanonical(value, quantityOf(input), units), 2));
      };
      const w = metricBox('weight');
      set(w.querySelector('[data-start]')!, SAMPLE.weight[0]!);
      set(w.querySelector('[data-end]')!, SAMPLE.weight[1]!);
      SAMPLE.measurements.forEach(([site, a, b], i) => {
        const box = metricBox(`m${i}`);
        box.querySelector<HTMLSelectElement>('[data-site]')!.value = site;
        set(box.querySelector('[data-start]')!, a);
        set(box.querySelector('[data-end]')!, b);
      });
      metricBox('steps').querySelector<HTMLInputElement>('[data-value]')!.value = String(SAMPLE.steps);
      metricBox('workouts').querySelector<HTMLInputElement>('[data-value]')!.value = String(SAMPLE.workouts);
      metricBox('note').querySelector<HTMLTextAreaElement>('[data-value]')!.value = SAMPLE.note;
    }
    requestDraw();
  }

  form.addEventListener('input', (event) => {
    const target = event.target as HTMLInputElement;
    if (target.matches('[data-start], [data-end]')) readNumber(target);
    if (isSample) { isSample = false; badge.hidden = true; }
    trackStartedOnce(TOOL_ID);
    requestDraw();
  });
  form.addEventListener('change', requestDraw);
  form.addEventListener('submit', (e) => e.preventDefault());
  root.querySelectorAll<HTMLButtonElement>('[data-units]').forEach((b) => b.addEventListener('click', () => setUnits(b.dataset.units === 'us' ? 'us' : 'metric')));
  root.querySelector('[data-action="sample"]')!.addEventListener('click', () => fill(true));
  root.querySelector('[data-action="clear"]')!.addEventListener('click', () => fill(false));
  formatSel.addEventListener('change', requestDraw);
  signature.addEventListener('change', requestDraw);
  paintSwatches(root);
  onThemePicked(root, (id) => { themeId = id; requestDraw(); });

  root.querySelectorAll<HTMLButtonElement>('[data-export]').forEach((button) => {
    button.addEventListener('click', async () => {
      const kind = button.dataset.export as 'png' | 'jpeg' | 'pdf';
      try {
        if (kind === 'pdf') {
          const f = format();
          const jpeg = new Uint8Array(await (await render('image/jpeg')).arrayBuffer());
          const paper = /^en-(US|CA)$/i.test(navigator.language) ? PAPER.letter : PAPER.a4;
          // The card as a picture, centred and as large as the margins allow:
          // typed text may be in any script, and a picture prints it as drawn.
          const margin = 42;
          const scale = Math.min((paper.width - 2 * margin) / f.width, (paper.height - 2 * margin) / f.height);
          const w = f.width * scale, h = f.height * scale;
          const pdf = buildPdf([{ width: paper.width, height: paper.height, items: [{ kind: 'rect', x: 0, y: 0, w: paper.width, h: paper.height, fillGray: 1 }, { kind: 'image', x: (paper.width - w) / 2, y: (paper.height - h) / 2, w, h, image: 0 }] }], [{ bytes: jpeg, width: f.width, height: f.height }], 'Progress card');
          downloadBlob(new Blob([pdf], { type: 'application/pdf' }), 'progress-card.pdf');
        } else {
          downloadBlob(await render(kind === 'png' ? 'image/png' : 'image/jpeg'), `progress-card.${kind === 'png' ? 'png' : 'jpg'}`);
        }
        track('web_tool_exported', { tool_id: TOOL_ID, page_type: 'tool', export_format: kind });
      } catch {
        track('web_tool_error', { tool_id: TOOL_ID, page_type: 'tool', error_code: 'export_failed' });
      }
    });
  });

  const share = root.querySelector<HTMLButtonElement>('[data-share]')!;
  share.hidden = !canShareFile(new File([new Blob()], 'progress-card.png', { type: 'image/png' }));
  share.addEventListener('click', async () => {
    try {
      const file = new File([await render('image/png')], 'progress-card.png', { type: 'image/png' });
      if (await shareFile(file, 'Progress card') === 'shared') track('web_tool_exported', { tool_id: TOOL_ID, page_type: 'tool', export_format: 'png' });
    } catch {
      track('web_tool_error', { tool_id: TOOL_ID, page_type: 'tool', error_code: 'share_failed' });
    }
  });

  addEventListener('pagehide', () => releaseCanvas(canvas));
  addEventListener('pageshow', (e) => { if (e.persisted) requestDraw(); });
  requestDraw();
  track('web_tool_view', { tool_id: TOOL_ID, page_type: 'tool' });
}
