import { drawComposition, drawSingle, makeSamplePhoto, type Composition } from '../../lib/image/before-after';
import { decodePhoto, PhotoError } from '../../lib/image/decode';
import { DEFAULT_PLACEMENT, FORMATS, clampPlacement, dragPlacement, hitPanel, panels, type Layout } from '../../lib/image/layout';
import { canvasToBlob, makeCanvas, releaseCanvas } from '../../lib/export/canvas';
import { canShareFile, downloadBlob, shareFile } from '../../lib/export/download';
import { onThemePicked, paintSwatches } from '../../lib/export/swatches';
import { formatDate, parseCalendarDate } from '../../lib/dates';
import { track, trackStartedOnce } from '../../lib/analytics/track';

const TOOL_ID = 'T01';
type View = Layout | 'slider';
type Captions = 'before-after' | 'dates' | 'custom' | 'none';

export function mountBeforeAfter(root: HTMLElement): void {
  const page = root.closest<HTMLElement>('[data-tool-id]') ?? document.body;
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element>(sel: string) => [...root.querySelectorAll<T>(sel)];

  const preview = $<HTMLCanvasElement>('[data-preview]');
  const slider = $<HTMLElement>('[data-slider]');
  const sliderTop = $<HTMLCanvasElement>('[data-slider-top]');
  const sliderBottom = $<HTMLCanvasElement>('[data-slider-bottom]');
  const sliderClip = $<HTMLElement>('[data-slider-clip]');
  const sliderRange = $<HTMLInputElement>('[data-slider-range]');
  const errorEl = $<HTMLElement>('[data-error]');
  const badge = $<HTMLElement>('[data-sample-badge]');
  const cta = page.querySelector<HTMLElement>('[data-cta="after_result"]');

  const images: [HTMLCanvasElement | null, HTMLCanvasElement | null] = [null, null];
  const fileNames: [string, string] = ['', ''];
  let view: View = 'side';
  let isSample = false;
  const state: Composition = {
    format: FORMATS[0]!,
    layout: 'side',
    themeId: 'lavender',
    signature: true,
    slots: [
      { image: null, placement: { ...DEFAULT_PLACEMENT }, label: '', note: '' },
      { image: null, placement: { ...DEFAULT_PLACEMENT }, label: '', note: '' },
    ],
  };

  // ── captions ───────────────────────────────────────────────────────
  function captions(): Captions {
    const v = $<HTMLSelectElement>('[data-captions]').value;
    return v === 'dates' || v === 'custom' || v === 'none' ? v : 'before-after';
  }

  function syncCaptions(): void {
    const mode = captions();
    $$<HTMLElement>('[data-show-for]').forEach((el) => { el.hidden = el.dataset.showFor !== mode; });
    state.slots.forEach((slot, i) => {
      if (mode === 'before-after') slot.label = i === 0 ? 'Before' : 'After';
      else if (mode === 'dates') {
        const d = parseCalendarDate($<HTMLInputElement>(`[data-date="${i}"]`).value);
        slot.label = d ? formatDate(d) : '';
      } else if (mode === 'custom') slot.label = $<HTMLInputElement>(`[data-custom="${i}"]`).value;
      else slot.label = '';
      slot.note = $<HTMLInputElement>(`[data-note="${i}"]`).value;
    });
  }

  // ── drawing ────────────────────────────────────────────────────────
  let frame = 0;
  function requestDraw(): void {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; draw(); });
  }

  function draw(): void {
    syncCaptions();
    state.slots.forEach((slot, i) => { slot.image = images[i] ?? null; });
    const ready = images[0] !== null && images[1] !== null;

    // A slider cannot be a still image, so in that view the file that will
    // be saved is shown under it rather than left to the imagination.
    const sliding = view === 'slider';
    slider.hidden = !sliding;
    preview.classList.toggle('is-secondary', sliding);
    const savedLabel = $<HTMLElement>('[data-saved-label]');
    savedLabel.hidden = !sliding;
    savedLabel.textContent = `Saved as: ${state.layout === 'side' ? 'side by side' : 'stacked'}`;
    $<HTMLElement>('[data-stage-hint]').textContent = sliding
      ? 'The slider is for the screen. What gets downloaded is the image above — pick Side by side or Stacked to change it.'
      : 'Drag a photo in the preview to move it, or use the controls below.';

    if (view === 'slider') {
      // Each photo alone, in the shape of the chosen size.
      const w = 720;
      const h = Math.round((w * state.format.height) / state.format.width);
      for (const [canvas, slot] of [[sliderTop, state.slots[0]], [sliderBottom, state.slots[1]]] as const) {
        canvas.width = w;
        canvas.height = h;
        drawSingle(canvas.getContext('2d')!, slot, w, h, state.themeId);
      }
      sliderClip.style.clipPath = `inset(0 ${100 - Number(sliderRange.value)}% 0 0)`;
    }
    if (preview.width !== state.format.width || preview.height !== state.format.height) {
      preview.width = state.format.width;
      preview.height = state.format.height;
    }
    drawComposition(preview.getContext('2d')!, state);

    $$<HTMLButtonElement>('[data-export]').forEach((b) => { b.disabled = !ready; });
    const share = $<HTMLButtonElement>('[data-share]');
    share.disabled = !ready;
    $<HTMLElement>('[data-export-hint]').hidden = ready;
    if (cta) cta.hidden = !ready;

    // Keep the sliders in step with drags.
    $$<HTMLInputElement>('[data-adjust]').forEach((input) => {
      const slot = state.slots[Number(input.dataset.index)]!;
      input.value = String(slot.placement[input.dataset.adjust as 'zoom' | 'panX' | 'panY']);
      input.disabled = !images[Number(input.dataset.index)];
    });
  }

  // ── photos in and out ──────────────────────────────────────────────
  function showError(message: string | null): void {
    errorEl.hidden = message === null;
    errorEl.textContent = message ?? '';
  }

  function setSlotUi(i: number): void {
    const slotEl = $<HTMLElement>(`[data-slot="${i}"]`);
    const has = images[i] !== null;
    slotEl.classList.toggle('has-image', has);
    // The file name is shown back to the person and nowhere else.
    slotEl.querySelector('[data-slot-status]')!.textContent = has ? (fileNames[i] || 'Photo added') : 'Drop a photo here, or';
    slotEl.querySelector('[data-pick-label]')!.textContent = has ? 'Replace' : 'Choose photo';
    $<HTMLButtonElement>(`[data-remove="${i}"]`).hidden = !has;
  }

  function dropSample(): void {
    if (!isSample) return;
    isSample = false;
    badge.hidden = true;
    for (const i of [0, 1] as const) {
      if (images[i] && !fileNames[i]) { releaseCanvas(images[i]!); images[i] = null; setSlotUi(i); }
    }
  }

  async function load(i: 0 | 1, file: File): Promise<void> {
    showError(null);
    dropSample();
    try {
      const canvas = await decodePhoto(file);
      if (images[i]) releaseCanvas(images[i]!);
      images[i] = canvas;
      fileNames[i] = file.name;
      state.slots[i].placement = { ...DEFAULT_PLACEMENT };
      trackStartedOnce(TOOL_ID);
      if (images[0] && images[1]) track('web_tool_completed', { tool_id: TOOL_ID, page_type: 'tool' });
    } catch (error) {
      const code = error instanceof PhotoError ? error.code : 'image_decode_failed';
      showError(error instanceof PhotoError ? error.message : 'This file could not be opened as a photo.');
      track('web_tool_error', { tool_id: TOOL_ID, page_type: 'tool', error_code: code });
    }
    setSlotUi(i);
    requestDraw();
  }

  function remove(i: 0 | 1): void {
    if (images[i]) releaseCanvas(images[i]!);
    images[i] = null;
    fileNames[i] = '';
    state.slots[i].placement = { ...DEFAULT_PLACEMENT };
    setSlotUi(i);
    requestDraw();
  }

  for (const i of [0, 1] as const) {
    const input = $<HTMLInputElement>(`[data-file="${i}"]`);
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      // Clearing the input lets the same file be picked again later, and
      // drops the browser's own reference to it.
      input.value = '';
      if (file) void load(i, file);
    });
    $<HTMLButtonElement>(`[data-remove="${i}"]`).addEventListener('click', () => remove(i));

    const slotEl = $<HTMLElement>(`[data-slot="${i}"]`);
    slotEl.addEventListener('dragover', (e) => { e.preventDefault(); slotEl.classList.add('is-over'); });
    slotEl.addEventListener('dragleave', () => slotEl.classList.remove('is-over'));
    slotEl.addEventListener('drop', (e) => {
      e.preventDefault();
      slotEl.classList.remove('is-over');
      const file = e.dataTransfer?.files?.[0];
      if (file) void load(i, file);
    });
  }

  $('[data-action="swap"]').addEventListener('click', () => {
    images.reverse();
    fileNames.reverse();
    state.slots.reverse();
    const dates = [0, 1].map((i) => $<HTMLInputElement>(`[data-date="${i}"]`).value);
    const customs = [0, 1].map((i) => $<HTMLInputElement>(`[data-custom="${i}"]`).value);
    const notes = [0, 1].map((i) => $<HTMLInputElement>(`[data-note="${i}"]`).value);
    for (const i of [0, 1]) {
      $<HTMLInputElement>(`[data-date="${i}"]`).value = dates[1 - i]!;
      $<HTMLInputElement>(`[data-custom="${i}"]`).value = customs[1 - i]!;
      $<HTMLInputElement>(`[data-note="${i}"]`).value = notes[1 - i]!;
    }
    setSlotUi(0); setSlotUi(1);
    requestDraw();
  });

  $('[data-action="sample"]').addEventListener('click', () => {
    for (const i of [0, 1] as const) {
      if (images[i]) releaseCanvas(images[i]!);
      images[i] = makeSamplePhoto(i);
      fileNames[i] = '';
      state.slots[i].placement = { ...DEFAULT_PLACEMENT };
      setSlotUi(i);
      $<HTMLElement>(`[data-slot="${i}"] [data-slot-status]`).textContent = 'Sample photo';
    }
    isSample = true;
    badge.hidden = false;
    showError(null);
    requestDraw();
  });

  $('[data-action="reset"]').addEventListener('click', () => {
    remove(0); remove(1);
    isSample = false;
    badge.hidden = true;
    $$<HTMLInputElement>('[data-date], [data-custom], [data-note]').forEach((el) => { el.value = ''; });
    showError(null);
    requestDraw();
  });

  // ── options ────────────────────────────────────────────────────────
  $$<HTMLButtonElement>('[data-layout]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.layout as View;
      view = next;
      if (next !== 'slider') state.layout = next;
      $$<HTMLButtonElement>('[data-layout]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      requestDraw();
    });
  });
  $<HTMLSelectElement>('[data-format]').addEventListener('change', (e) => {
    state.format = FORMATS.find((f) => f.id === (e.target as HTMLSelectElement).value) ?? FORMATS[0]!;
    requestDraw();
  });
  paintSwatches(root);
  onThemePicked(root, (id) => { state.themeId = id; requestDraw(); });
  $<HTMLSelectElement>('[data-captions]').addEventListener('change', requestDraw);
  $$<HTMLInputElement>('[data-date], [data-custom], [data-note]').forEach((el) => el.addEventListener('input', requestDraw));
  $<HTMLInputElement>('[data-signature]').addEventListener('change', (e) => {
    state.signature = (e.target as HTMLInputElement).checked;
    requestDraw();
  });
  sliderRange.addEventListener('input', requestDraw);

  $$<HTMLInputElement>('[data-adjust]').forEach((input) => {
    input.addEventListener('input', () => {
      const slot = state.slots[Number(input.dataset.index)]!;
      slot.placement = clampPlacement({ ...slot.placement, [input.dataset.adjust as string]: Number(input.value) });
      requestDraw();
    });
  });
  $$<HTMLButtonElement>('[data-reset-position]').forEach((button) => {
    button.addEventListener('click', () => {
      state.slots[Number(button.dataset.resetPosition)]!.placement = { ...DEFAULT_PLACEMENT };
      requestDraw();
    });
  });

  // ── dragging in the preview ────────────────────────────────────────
  let drag: { index: number; x: number; y: number; id: number } | null = null;
  const toCanvas = (e: PointerEvent) => {
    const r = preview.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * preview.width, y: ((e.clientY - r.top) / r.height) * preview.height };
  };
  preview.addEventListener('pointerdown', (e) => {
    const p = toCanvas(e);
    const index = hitPanel(panels(state.format, state.layout), p.x, p.y);
    if (index < 0 || !images[index]) return;
    drag = { index, x: p.x, y: p.y, id: e.pointerId };
    preview.setPointerCapture(e.pointerId);
  });
  preview.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = toCanvas(e);
    const img = images[drag.index]!;
    const panel = panels(state.format, state.layout)[drag.index]!;
    const slot = state.slots[drag.index]!;
    slot.placement = dragPlacement(img.width, img.height, panel, slot.placement, p.x - drag.x, p.y - drag.y);
    drag.x = p.x;
    drag.y = p.y;
    requestDraw();
  });
  const endDrag = () => { drag = null; };
  preview.addEventListener('pointerup', endDrag);
  preview.addEventListener('pointercancel', endDrag);

  // ── export ─────────────────────────────────────────────────────────
  async function render(type: 'image/png' | 'image/jpeg'): Promise<Blob> {
    syncCaptions();
    const { canvas, ctx } = makeCanvas(state.format.width, state.format.height);
    try {
      drawComposition(ctx, { ...state, layout: state.layout });
      return await canvasToBlob(canvas, type, 0.9);
    } finally {
      releaseCanvas(canvas);
    }
  }

  const fileName = (ext: string) => `before-after-${state.format.id}.${ext}`;

  $$<HTMLButtonElement>('[data-export]').forEach((button) => {
    button.addEventListener('click', async () => {
      const png = button.dataset.export === 'png';
      try {
        const blob = await render(png ? 'image/png' : 'image/jpeg');
        downloadBlob(blob, fileName(png ? 'png' : 'jpg'));
        track('web_tool_exported', { tool_id: TOOL_ID, page_type: 'tool', export_format: png ? 'png' : 'jpeg' });
      } catch {
        showError('The image could not be created. Try a smaller size, or close other tabs and try again.');
        track('web_tool_error', { tool_id: TOOL_ID, page_type: 'tool', error_code: 'export_failed' });
      }
    });
  });

  const share = $<HTMLButtonElement>('[data-share]');
  const probe = new File([new Blob(['x'], { type: 'image/png' })], 'probe.png', { type: 'image/png' });
  share.hidden = !canShareFile(probe);
  share.addEventListener('click', async () => {
    try {
      const blob = await render('image/png');
      const file = new File([blob], fileName('png'), { type: 'image/png' });
      if (await shareFile(file, 'Before and after') === 'shared') {
        track('web_tool_exported', { tool_id: TOOL_ID, page_type: 'tool', export_format: 'png' });
      }
    } catch {
      showError('Sharing did not work here. Use Download instead.');
      track('web_tool_error', { tool_id: TOOL_ID, page_type: 'tool', error_code: 'share_failed' });
    }
  });

  // Nothing of the photos outlives the page.
  window.addEventListener('pagehide', () => {
    for (const i of [0, 1] as const) {
      if (images[i]) releaseCanvas(images[i]!);
      images[i] = null;
      fileNames[i] = '';
    }
    releaseCanvas(preview);
  });
  // Coming back through the back button finds an empty tool, not one
  // holding zero-sized photos.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    isSample = false;
    badge.hidden = true;
    setSlotUi(0);
    setSlotUi(1);
    draw();
  });

  track('web_tool_view', { tool_id: TOOL_ID, page_type: 'tool' });
  setSlotUi(0);
  setSlotUi(1);
  draw();
}
