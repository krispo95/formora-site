import { parseDecimal, toCanonical, roundForDisplay, type UnitSystem } from '../../lib/units';
import { NAVY_PLAUSIBLE, NAVY_SEE, bmi, bmiBand, navyBodyFat, waistToHeight, waistToHip, whrBand, whtrBand, type Band } from '../../lib/calculations/body';
import { track, trackStartedOnce } from '../../lib/analytics/track';

/**
 * One script for the four simple calculators. Each page marks its inputs
 * with `data-in`; lengths are typed in cm or inches (height in feet and
 * inches for US units) and converted to centimetres before any formula
 * runs, so the result does not depend on the units chosen.
 */

export type CalculatorKind = 'whr' | 'whtr' | 'bmi' | 'bodyfat';
const TOOL: Record<CalculatorKind, string> = { whr: 'T11', whtr: 'T12', bodyfat: 'T13', bmi: 'T14' };

/** Plausible adult ranges in cm / kg, to catch typos and swapped fields. */
const RANGE: Record<string, [number, number]> = {
  waist: [40, 250], hip: [50, 250], neck: [20, 70], height: [120, 230], weight: [30, 350],
};
/** How each field is named in messages; "Enter your hip." reads like a typo. */
const NAME: Record<string, string> = {
  waist: 'waist measurement', hip: 'hip measurement', neck: 'neck measurement', height: 'height', weight: 'weight',
};

export function mountCalculator(root: HTMLElement, kind: CalculatorKind): void {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const result = $('[data-result]');
  const error = $('[data-error]');
  const cta = root.querySelector<HTMLElement>('[data-cta="after_result"]');
  let units: UnitSystem = /^en-US$/i.test(navigator.language) ? 'us' : 'metric';

  function applyUnits(): void {
    $$('[data-units]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.units === units)));
    $$('[data-metric-only]').forEach((e) => { e.hidden = units !== 'metric'; });
    $$('[data-us-only]').forEach((e) => { e.hidden = units !== 'us'; });
    $$('[data-len-unit]').forEach((e) => { e.textContent = units === 'metric' ? 'cm' : 'in'; });
    $$('[data-mass-unit]').forEach((e) => { e.textContent = units === 'metric' ? 'kg' : 'lb'; });
  }

  const input = (name: string) => root.querySelector<HTMLInputElement>(`[data-in="${name}"]`);

  /** A length in cm, or null when empty, or NaN when it doesn't parse. */
  function length(name: string): number | null {
    if (name === 'height' && units === 'us') {
      const ft = parseDecimal(input('height-ft')?.value ?? '');
      const inch = parseDecimal(input('height-in')?.value ?? '');
      if (ft === null && inch === null) return null;
      return toCanonical((ft ?? 0) * 12 + (inch ?? 0), 'length', 'us');
    }
    const field = name === 'height' ? 'height-cm' : name;
    const raw = input(field)?.value ?? '';
    if (!raw.trim()) return null;
    const v = parseDecimal(raw);
    return v === null ? NaN : toCanonical(v, 'length', units);
  }
  function mass(): number | null {
    const raw = input('weight')?.value ?? '';
    if (!raw.trim()) return null;
    const v = parseDecimal(raw);
    return v === null ? NaN : toCanonical(v, 'mass', units);
  }

  function check(values: Record<string, number | null>): string[] {
    const problems: string[] = [];
    for (const [name, v] of Object.entries(values)) {
      const [lo, hi] = RANGE[name]!;
      const ok = v !== null && Number.isFinite(v) && v >= lo && v <= hi;
      const fields = name === 'height' ? (units === 'us' ? ['height-ft', 'height-in'] : ['height-cm']) : [name];
      for (const f of fields) input(f)?.setAttribute('aria-invalid', String(!ok));
      if (v === null) problems.push(`Enter your ${NAME[name]}.`);
      else if (!ok) problems.push(`Check your ${NAME[name]}: it is outside the range expected for an adult. Make sure the number and the units are right.`);
    }
    return problems;
  }

  function show(value: string, band: Band | null, lines: string[]): void {
    result.hidden = false;
    $('[data-value]').textContent = value;
    const bandEl = $('[data-band]');
    bandEl.hidden = !band;
    if (band) { $('[data-band-label]').textContent = band.label; $('[data-band-meaning]').textContent = band.meaning; }
    $('[data-lines]').replaceChildren(...lines.map((l) => Object.assign(document.createElement('li'), { textContent: l })));
    if (cta) cta.hidden = false;
    track('web_tool_completed', { tool_id: TOOL[kind] });
  }

  function fail(problems: string[]): void {
    error.hidden = problems.length === 0;
    error.textContent = problems.join(' ');
    if (problems.length) result.hidden = true;
  }

  function calculate(): void {
    trackStartedOnce(TOOL[kind]);
    if (kind === 'whr') {
      const waist = length('waist'), hip = length('hip');
      const problems = check({ waist, hip });
      fail(problems);
      if (problems.length) return;
      const r = waistToHip(waist!, hip!)!;
      const sex = root.querySelector<HTMLInputElement>('input[name="whr-sex"]:checked')?.value;
      show(r.toFixed(2), sex === 'male' || sex === 'female' ? whrBand(r, sex) : null, [
        `${roundForDisplay(waist! / (units === 'us' ? 2.54 : 1))} ÷ ${roundForDisplay(hip! / (units === 'us' ? 2.54 : 1))} = ${r.toFixed(3)}`,
      ]);
    }
    if (kind === 'whtr') {
      const waist = length('waist'), height = length('height');
      const problems = check({ waist, height });
      fail(problems);
      if (problems.length) return;
      const r = waistToHeight(waist!, height!)!;
      const band = whtrBand(r);
      show(r.toFixed(2), band, [
        `${roundForDisplay(waist! / (units === 'us' ? 2.54 : 1))} ÷ ${roundForDisplay(height! / (units === 'us' ? 2.54 : 1))} = ${r.toFixed(3)}`,
        band ? 'NICE’s bands apply to adults with a BMI under 35.' : 'NICE names no category below 0.4, so none is shown.',
      ]);
    }
    if (kind === 'bmi') {
      const weight = mass(), height = length('height');
      const problems = check({ weight, height });
      fail(problems);
      if (problems.length) return;
      const v = bmi(weight!, height!)!;
      const lower = $<HTMLInputElement>('[data-lower-thresholds]').checked;
      show(v.toFixed(1), bmiBand(v, lower), [
        `${roundForDisplay(weight!, 1)} kg ÷ (${(height! / 100).toFixed(2)} m)² = ${v.toFixed(2)}`,
        'For adults (CDC: 20 and over). It is a screening number, not a measure of body fat.',
      ]);
    }
    if (kind === 'bodyfat') {
      const equation = root.querySelector<HTMLInputElement>('input[name="bf-equation"]:checked')?.value;
      if (equation !== 'male' && equation !== 'female') {
        fail(['Choose one of the two equations, or use the waist-to-height ratio, which needs neither.']);
        return;
      }
      const height = length('height'), neck = length('neck'), waist = length('waist');
      const hip = equation === 'female' ? length('hip') : 0;
      const values: Record<string, number | null> = { height, neck, waist };
      if (equation === 'female') values.hip = hip;
      const problems = check(values);
      fail(problems);
      if (problems.length) return;
      const v = navyBodyFat({ equation, heightCm: height!, neckCm: neck!, waistCm: waist!, ...(equation === 'female' ? { hipCm: hip! } : {}) });
      if (v === null || v < NAVY_PLAUSIBLE.min || v > NAVY_PLAUSIBLE.max) {
        fail([v === null
          ? 'These measurements can’t be used in the equation: the neck must be smaller than the waist. Check the values.'
          : `These measurements give a result below ${NAVY_PLAUSIBLE.min}% or above ${NAVY_PLAUSIBLE.max}%, so it is not shown. Check the values and where the tape was placed.`]);
        return;
      }
      show(`${v.toFixed(1)}%`, null, [
        `An estimate. In the original study, its standard error against underwater weighing was about ${NAVY_SEE[equation]} percentage points.`,
        `${equation === 'male' ? 'Men’s' : 'Women’s'} equation, Hodgdon & Beckett (1984), as given in DoD Instruction 1308.3.`,
      ]);
    }
  }

  $$<HTMLButtonElement>('[data-units]').forEach((b) => b.addEventListener('click', () => { units = b.dataset.units as UnitSystem; applyUnits(); result.hidden = true; }));
  $('[data-form]').addEventListener('submit', (e) => { e.preventDefault(); calculate(); });
  $('[data-form]').addEventListener('reset', () => { result.hidden = true; error.hidden = true; $$('[data-in]').forEach((f) => f.removeAttribute('aria-invalid')); });
  root.querySelectorAll<HTMLInputElement>('input[name="bf-equation"]').forEach((r) => r.addEventListener('change', () => {
    $$('[data-hip-row]').forEach((e) => { e.hidden = r.value !== 'female'; });
    $('[data-waist-label]').textContent = r.value === 'female' ? 'Waist, at its narrowest' : 'Abdomen, at the navel';
  }));
  applyUnits();
}
