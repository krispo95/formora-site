import { track, trackStartedOnce } from '../../lib/analytics/track';
import { SPOTS, FIGURE_ASPECT, type Figure, type Spot } from '../../content/figure-spots';
import type { ZoneArt } from '../../content/measurement-guide';

const TOOL_ID = 'T03';
const SVG_NS = 'http://www.w3.org/2000/svg';

/** The figure's viewBox units: the drawing is laid out 512 wide. */
const W = 512;
const H = Math.round(W * FIGURE_ASPECT);
/** Crown to soles, as a share of the drawing's height (from its alpha). */
const BODY_HEIGHT = 0.952 * H;
/**
 * How much of the body's height a zoomed view shows, as in the app: the
 * torso keeps some context, a limb or the neck gets closer.
 */
const TORSO_WINDOW = 0.4;
const LIMB_WINDOW = 0.28;
const ZOOM_MS = 650;
const WRAP_MS = 1300;

interface View { x: number; y: number; w: number; h: number }
const FULL: View = { x: 0, y: 0, w: W, h: H };

// The palette of the app's tape (`formora-tape.svg`).
const TAPE = {
  frontEdge: '#d5b452', frontTick: '#86713f',
  backFill: '#f5dea0', backEdge: '#ceb46e', backTick: '#a38a4e',
  buckle: '#93938c', shine: '#b5b5ad',
} as const;
/** Printed ticks in the tape's 6/10/6/10/15 rhythm, as shares of its band. */
const TICK_LENGTHS = [0.25, 0.42, 0.25, 0.42, 0.625];

const reduceMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * The part of the body a zone's tape sits on, framed the way the app frames
 * it, keeping the drawing's aspect so the figure's box never changes size.
 */
export function viewFor(spots: readonly Spot[], zone: string): View {
  if (!spots.length) return FULL;
  if (zone === 'weight') {
    // The feet and the scale under them.
    const h = BODY_HEIGHT * TORSO_WINDOW;
    const w = h * W / H;
    return { x: (W - w) / 2, y: H - h, w, h };
  }
  const left = Math.min(...spots.map((s) => (s.cx - s.rx) * W));
  const right = Math.max(...spots.map((s) => (s.cx + s.rx) * W));
  const cy = spots.reduce((sum, s) => sum + s.cy, 0) / spots.length * H;
  const slender = spots.length > 1 || spots[0]!.rx < 0.06;
  let h = BODY_HEIGHT * (slender ? LIMB_WINDOW : TORSO_WINDOW);
  let w = h * W / H;
  // A pair of limbs, or the shoulders, need the width more than the height.
  const need = (right - left) * 1.35;
  if (w < need) { w = need; h = w * H / W; }
  w = Math.min(w, W); h = Math.min(h, H);
  return {
    x: clamp((left + right) / 2 - w / 2, 0, W - w),
    y: clamp(cy - h / 2, 0, H - h),
    w, h,
  };
}

interface Loop { cx: number; cy: number; rx: number; ry: number; band: number; px: number; tilt?: number }

/** Top edge of the band at angle `t`; the band is centred on the ellipse. */
const topAt = (l: Loop, t: number): [number, number] => [l.cx + l.rx * Math.cos(t), l.cy + l.ry * Math.sin(t) - l.band / 2];
/** sin ≥ 0 is the lower half of the ellipse, the half facing the viewer. */
const isFront = (t: number): boolean => Math.sin(t) >= -1e-4;
const START = Math.PI / 2;
const f = (n: number): string => n.toFixed(2);

/**
 * The wrapped part of one side of the tape as closed half-ribbons: a band of
 * constant height riding the ellipse, the way the app draws it.
 */
export function ribbonPath(l: Loop, progress: number, front: boolean): string {
  const steps = 144;
  const end = START + 2 * Math.PI * clamp(progress, 0, 1);
  let d = '';
  let run: [number, number][] = [];
  const flush = (): void => {
    if (run.length > 1) {
      d += `M${run.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}`;
      d += `L${run.reverse().map(([x, y]) => `${f(x)} ${f(y + l.band)}`).join('L')}Z`;
    }
    run = [];
  };
  for (let i = 0; i < steps; i++) {
    const t0 = START + 2 * Math.PI * i / steps;
    if (t0 >= end) break;
    const t1 = Math.min(START + 2 * Math.PI * (i + 1) / steps, end);
    if (isFront((t0 + t1) / 2) === front) {
      if (!run.length) run.push(topAt(l, t0));
      run.push(topAt(l, t1));
    } else {
      flush();
    }
  }
  flush();
  return d;
}

function ticksPath(l: Loop, progress: number, front: boolean): string {
  // About 4.5 screen px apart, in whole groups of five so the rhythm closes.
  const perHalf = Math.max(10, Math.floor(2 * l.rx * l.px / 4.5));
  const count = Math.max(20, Math.floor(perHalf * 2 / 10) * 10);
  const wrapped = 2 * Math.PI * clamp(progress, 0, 1);
  let d = '';
  for (let k = 0; k < count; k++) {
    const t = 2 * Math.PI * k / count;
    let from = (t - START) % (2 * Math.PI);
    if (from < 0) from += 2 * Math.PI;
    if (from > wrapped || isFront(t) !== front) continue;
    const [x, y] = topAt(l, t);
    const y0 = y + l.band * 0.167;
    d += `M${f(x)} ${f(y0)}V${f(y0 + l.band * TICK_LENGTHS[k % 5]!)}`;
  }
  return d;
}

function el(name: string, attrs: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/** One side of every loop: ribbon, ticks and the buckle on the leading end. */
function drawSide(layer: SVGGElement, loops: Loop[], progress: number, front: boolean): void {
  const nodes: SVGElement[] = [];
  for (const l of loops) {
    const unit = 1 / l.px;
    const ribbon = ribbonPath(l, progress, front);
    if (ribbon) {
      nodes.push(el('path', {
        d: ribbon,
        fill: front ? 'url(#mg-tape-front)' : TAPE.backFill,
        stroke: front ? TAPE.frontEdge : TAPE.backEdge,
        'stroke-width': f(0.7 * unit),
        'stroke-linejoin': 'round',
      }));
      const ticks = ticksPath(l, progress, front);
      if (ticks) {
        nodes.push(el('path', {
          d: ticks,
          stroke: front ? TAPE.frontTick : TAPE.backTick,
          'stroke-opacity': front ? 0.85 : 0.55,
          'stroke-width': f(Math.max(0.9, l.band * l.px * 0.08) * unit),
          'stroke-linecap': 'round',
          fill: 'none',
        }));
      }
    }
    const t = START + 2 * Math.PI * clamp(progress, 0, 1);
    if (progress > 0 && isFront(t) === front) {
      const [x, y] = topAt(l, t);
      const w = l.band * 0.66, h = l.band * 1.33;
      const bx = x - w / 2, by = y + l.band / 2 - h / 2;
      nodes.push(el('rect', { x: f(bx), y: f(by), width: f(w), height: f(h), rx: f(w * 0.31), fill: TAPE.buckle, 'fill-opacity': front ? 1 : 0.6 }));
      nodes.push(el('path', {
        d: `M${f(bx + w * 0.27)} ${f(by + h * 0.16)}V${f(by + h * 0.84)}`,
        stroke: TAPE.shine, 'stroke-width': f(Math.max(1, l.band * l.px * 0.09) * unit), 'stroke-linecap': 'round',
      }));
    }
  }
  const tilt = loops[0]?.tilt;
  if (tilt) layer.setAttribute('transform', `rotate(${tilt} ${f(loops[0]!.cx)} ${f(loops[0]!.cy)})`);
  else layer.removeAttribute('transform');
  layer.replaceChildren(...nodes);
}

/** A bathroom scale under the feet, its readout settling to a tick. */
function drawScale(layer: SVGGElement, settled: boolean): void {
  const w = 0.3 * W, h = 0.045 * W;
  const soles = 0.97 * H;
  const x = W / 2 - w / 2, y = soles + h * 0.25 - h / 2;
  const g = el('g', { class: 'mg__scale' });
  g.append(
    el('rect', { x: f(x), y: f(y), width: f(w), height: f(h), rx: f(h * 0.3), class: 'mg__scale-body' }),
    el('rect', { x: f(W / 2 - w * 0.17), y: f(y + h * 0.2), width: f(w * 0.34), height: f(h * 0.6), rx: 3, fill: '#000', 'fill-opacity': 0.4 }),
  );
  const text = el('text', { x: W / 2, y: f(y + h * 0.68), 'text-anchor': 'middle', class: settled ? 'mg__scale-ok' : 'mg__scale-wait' });
  text.textContent = settled ? '✓' : '· · ·';
  g.append(text);
  layer.replaceChildren(g);
}

/**
 * Turns the guide's plain list of areas into a picker: one area at a time,
 * chosen from the figure or the chips. The figure zooms in on the area and a
 * tape wraps around it, as in the app. Without script the page is the full
 * list and the figure's areas are ordinary links.
 */
export function mountMeasurementGuide(root: HTMLElement): void {
  const svg = root.querySelector<SVGSVGElement>('[data-mg-svg]')!;
  const artSvg = root.querySelector<SVGSVGElement>('[data-mg-art]')!;
  const stage = svg.parentElement!;
  const panels = [...root.querySelectorAll<HTMLElement>('[data-zone-panel]')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-zone-pick]')];
  const links = [...root.querySelectorAll<SVGAElement>('[data-zone-link]')];
  const chipRow = root.querySelector<HTMLElement>('[data-chips]')!;
  const hint = root.querySelector<HTMLElement>('[data-mg-hint]')!;
  const whole = root.querySelector<HTMLButtonElement>('[data-whole]')!;
  const showAll = root.querySelector<HTMLButtonElement>('[data-show-all]')!;
  const spotsOf = new Map(chips.map((c) => [c.dataset.zonePick!, (c.dataset.zoneSpots ?? '').split(' ').filter(Boolean)]));
  const artOf = new Map(chips.filter((c) => c.dataset.zoneArt).map((c) => [c.dataset.zonePick!, JSON.parse(c.dataset.zoneArt!) as ZoneArt]));

  let current: string | null = null;
  let figure: Figure = 'female';
  let all = false;
  let view: View = { ...FULL };
  let run = 0;

  type Layers = Record<'back' | 'front', SVGGElement>;
  const layersIn = (g: Element): Layers => ({
    back: g.querySelector<SVGGElement>('[data-layer="back"]')!,
    front: g.querySelector<SVGGElement>('[data-layer="front"]')!,
  });
  const layers = (fig: Figure): Layers => layersIn(root.querySelector(`[data-figure="${fig}"]`)!);
  const artLayers = (fig: Figure): Layers => layersIn(root.querySelector(`[data-art="${fig}"]`)!);

  const setView = (v: View): void => {
    view = v;
    svg.setAttribute('viewBox', `${f(v.x)} ${f(v.y)} ${f(v.w)} ${f(v.h)}`);
  };

  const clearTape = (): void => {
    for (const fig of ['female', 'male'] as const) {
      for (const layer of [...Object.values(layers(fig)), ...Object.values(artLayers(fig))]) layer.replaceChildren();
    }
  };

  /** The loops for the current zone, sized for how big the target view is drawn. */
  const loopsFor = (zone: string, target: View): Loop[] => {
    const px = (svg.getBoundingClientRect().width || 240) / target.w;
    return (spotsOf.get(zone) ?? []).map((id) => SPOTS[figure][id]!).map((s) => {
      const rx = s.rx * W * 1.03 + 1 / px;
      const bandPx = Math.min(11, Math.max(6.5, 2 * s.rx * W * px * 0.11));
      return { cx: s.cx * W, cy: s.cy * H, rx, ry: Math.max(rx * 0.22, 6 / px), band: bandPx / px, px };
    });
  };

  /**
   * The loop on a zone drawing, placed by hand as in the app: a shallower
   * ellipse and a slimmer band than on the figure, so on a close-up limb it
   * reads as a tape lying on the arm rather than a bar across it.
   */
  const artLoop = (art: ZoneArt): Loop => {
    const px = (artSvg.getBoundingClientRect().width || 240) / W;
    const rx = (figure === 'male' ? art.maleRadius : art.radius) * W;
    return {
      cx: art.cx * W, cy: art.cy * W, rx,
      ry: Math.max(rx * 0.18, 5 / px),
      band: Math.min(11, Math.max(7, rx * px * 0.28)) / px,
      px, tilt: art.tilt,
    };
  };

  const drawTape = (zone: string, loops: Loop[], progress: number): void => {
    const l = artOf.has(zone) ? artLayers(figure) : layers(figure);
    if (zone === 'weight') {
      l.back.replaceChildren();
      drawScale(l.front, progress >= 1);
      return;
    }
    drawSide(l.back, loops, progress, false);
    drawSide(l.front, loops, progress, true);
  };

  /** Moves the camera to the zone (or back to the whole figure), then wraps the tape. */
  function show(zone: string | null): void {
    const token = ++run;
    clearTape();
    const art = zone ? artOf.get(zone) : undefined;
    stage.classList.toggle('is-art', art !== undefined);
    if (art) {
      // The figure fades out where it is; the arm fades in and its tape
      // wraps once the drawing is there.
      const group = root.querySelector(`[data-art="${figure}"]`)!;
      const image = group.querySelector<SVGImageElement>('image[data-href]');
      if (image) {
        image.setAttribute('href', image.dataset.href!);
        image.removeAttribute('data-href');
      }
      root.querySelectorAll<SVGGElement>('[data-art]').forEach((g) => g.classList.toggle('is-off', g !== group));
      const loops = [artLoop(art)];
      if (reduceMotion()) { drawTape(zone!, loops, 1); return; }
      const begin = performance.now() + 250;
      const step = (now: number): void => {
        if (token !== run) return;
        const p = clamp((now - begin) / WRAP_MS, 0, 1);
        drawTape(zone!, loops, ease(p));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      return;
    }
    const spots = zone ? (spotsOf.get(zone) ?? []).map((id) => SPOTS[figure][id]!) : [];
    const target = zone ? viewFor(spots, zone) : { ...FULL };
    svg.classList.toggle('is-zoomed', target.w < W - 1);
    svg.classList.toggle('is-floor', zone === 'weight');
    const from = { ...view };
    const instant = reduceMotion();

    const wrap = (): void => {
      if (!zone || token !== run) return;
      const loops = loopsFor(zone, target);
      if (instant) { drawTape(zone, loops, 1); return; }
      const t0 = performance.now();
      const step = (now: number): void => {
        if (token !== run) return;
        const p = Math.min(1, (now - t0) / WRAP_MS);
        drawTape(zone, loops, ease(p));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (instant) { setView(target); wrap(); return; }
    const t0 = performance.now();
    const step = (now: number): void => {
      if (token !== run) return;
      const p = Math.min(1, (now - t0) / ZOOM_MS);
      const k = ease(p);
      setView({
        x: from.x + (target.x - from.x) * k,
        y: from.y + (target.y - from.y) * k,
        w: from.w + (target.w - from.w) * k,
        h: from.h + (target.h - from.h) * k,
      });
      if (p < 1) requestAnimationFrame(step);
      else wrap();
    };
    requestAnimationFrame(step);
  }

  function render(): void {
    for (const panel of panels) panel.hidden = !all && panel.dataset.zonePanel !== current;
    for (const chip of chips) chip.setAttribute('aria-pressed', String(!all && chip.dataset.zonePick === current));
    for (const link of links) link.classList.toggle('is-active', link.dataset.zoneLink === current);
    hint.hidden = all || current !== null;
    whole.hidden = current === null;
    showAll.textContent = all ? 'Show one area at a time' : 'View all measurement instructions';
  }

  function select(id: string | null, focus: boolean): void {
    if (id !== null && !panels.some((p) => p.dataset.zonePanel === id)) return;
    current = id;
    all = false;
    render();
    show(id);
    if (id === null) return;
    trackStartedOnce(TOOL_ID);
    // On a phone the chips are a sideways row: bring the picked one into it.
    const chip = chips.find((c) => c.dataset.zonePick === id);
    if (chip && chipRow.scrollWidth > chipRow.clientWidth) {
      const left = chip.getBoundingClientRect().left - chipRow.getBoundingClientRect().left + chipRow.scrollLeft;
      chipRow.scrollTo({ left: left - (chipRow.clientWidth - chip.offsetWidth) / 2, behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
    if (focus) {
      const panel = panels.find((p) => p.dataset.zonePanel === id)!;
      panel.focus({ preventScroll: true });
      // Beside the figure the text can be brought into view; under it (a
      // phone), scrolling would carry the figure away just as it zooms.
      if (matchMedia('(min-width: 820px)').matches) {
        panel.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' });
      }
    }
  }

  for (const chip of chips) {
    chip.addEventListener('click', () => select(chip.dataset.zonePick === current ? null : chip.dataset.zonePick!, false));
  }
  for (const link of links) {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      select(link.dataset.zoneLink!, true);
    });
  }
  whole.addEventListener('click', () => select(null, false));

  root.querySelectorAll<HTMLButtonElement>('[data-figure-pick]').forEach((button) => {
    button.addEventListener('click', () => {
      figure = button.dataset.figurePick === 'male' ? 'male' : 'female';
      root.classList.toggle('is-male', figure === 'male');
      root.querySelectorAll<SVGGElement>('[data-figure]').forEach((g) => {
        g.classList.toggle('is-off', g.dataset.figure !== figure);
        // The second drawing is only fetched once someone asks for it.
        const image = g.querySelector<SVGImageElement>('image[data-href]');
        if (g.dataset.figure === figure && image) {
          image.setAttribute('href', image.dataset.href!);
          image.removeAttribute('data-href');
        }
      });
      root.querySelectorAll<HTMLButtonElement>('[data-figure-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      show(all ? null : current);
    });
  });

  showAll.addEventListener('click', () => {
    all = !all;
    current = null;
    render();
    show(null);
  });

  root.classList.add('is-enhanced');
  showAll.hidden = false;
  chipRow.hidden = false;
  const fromHash = location.hash.startsWith('#zone-') ? location.hash.slice(6) : null;
  if (fromHash && panels.some((p) => p.dataset.zonePanel === fromHash)) select(fromHash, false);
  else render();
  track('web_tool_view', { tool_id: TOOL_ID, page_type: 'tool' });
}
