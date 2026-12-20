/**
 * The four simple calculators. Every boundary here is copied from the
 * source named next to it, with that source's scope; where a source gives
 * no category (WHtR under 0.4, civilian body-fat ranges), none is shown.
 * All lengths are centimetres, all masses kilograms.
 */

const CM_PER_IN = 2.54;

export interface Band {
  id: string;
  label: string;
  /** What the source says about it, in a line. */
  meaning: string;
}

// ── Waist-to-hip ratio ──────────────────────────────────────────────────

export function waistToHip(waistCm: number, hipCm: number): number | null {
  if (!(waistCm > 0) || !(hipCm > 0)) return null;
  return waistCm / hipCm;
}

/**
 * WHO 2011 expert consultation, Annex A Table A1: the values "often
 * attributed to WHO" for substantially increased risk of metabolic
 * complications — ≥ 0.90 for men, ≥ 0.85 for women. The consultation set
 * no cut-offs of its own, so the page says exactly that.
 */
export const WHR_CUTOFF = { male: 0.9, female: 0.85 } as const;

/**
 * Bands are read from the value as the page shows it, so "25.0" is never
 * labelled as below 25 because the division came out at 24.9999999.
 */
const shown = (value: number, decimals: number) => Math.round(value * 10 ** decimals) / 10 ** decimals;

export function whrBand(ratio: number, sex: 'male' | 'female'): Band {
  return shown(ratio, 2) >= WHR_CUTOFF[sex]
    ? { id: 'at_or_above', label: `At or above ${WHR_CUTOFF[sex].toFixed(2)}`, meaning: 'At or above the value listed for substantially increased risk of metabolic complications.' }
    : { id: 'below', label: `Below ${WHR_CUTOFF[sex].toFixed(2)}`, meaning: 'Below the value listed for substantially increased risk of metabolic complications.' };
}

// ── Waist-to-height ratio ───────────────────────────────────────────────

export function waistToHeight(waistCm: number, heightCm: number): number | null {
  if (!(waistCm > 0) || !(heightCm > 0)) return null;
  return waistCm / heightCm;
}

/** NICE NG246 rec. 1.9.14 (adults with a BMI under 35). Below 0.4 NICE names no category. */
export function whtrBand(value: number): Band | null {
  const ratio = shown(value, 2);
  if (ratio < 0.4) return null;
  if (ratio < 0.5) return { id: 'healthy', label: 'Healthy central adiposity', meaning: 'NICE: no increased health risk from central adiposity (0.4 to 0.49).' };
  if (ratio < 0.6) return { id: 'increased', label: 'Increased central adiposity', meaning: 'NICE: increased health risk (0.5 to 0.59).' };
  return { id: 'high', label: 'High central adiposity', meaning: 'NICE: further increased health risk (0.6 or more).' };
}

// ── BMI ─────────────────────────────────────────────────────────────────

export function bmi(kg: number, heightCm: number): number | null {
  if (!(kg > 0) || !(heightCm > 0)) return null;
  const m = heightCm / 100;
  return kg / (m * m);
}

/**
 * WHO TRS 894 Table 2.1 (and CDC, for adults 20 and over). With
 * `lowerThresholds`, NICE NG246 rec. 1.9.11 for people of South Asian,
 * Chinese, other Asian, Middle Eastern, Black African or African-Caribbean
 * family background: overweight from 23, obesity from 27.5; classes 2 and
 * 3 are "usually" 2.5 lower, which NICE does not pin down, so they are not
 * split out.
 */
export function bmiBand(raw: number, lowerThresholds = false): Band {
  const value = shown(raw, 1);
  if (value < 18.5) return { id: 'under', label: 'Underweight', meaning: 'WHO: below 18.5.' };
  if (lowerThresholds) {
    if (value < 23) return { id: 'normal', label: 'Healthy weight', meaning: 'NICE: 18.5 to 22.9 for this group.' };
    if (value < 27.5) return { id: 'over', label: 'Overweight', meaning: 'NICE: 23 to 27.4 for this group.' };
    return { id: 'obese', label: 'Obesity', meaning: 'NICE: 27.5 or more for this group.' };
  }
  if (value < 25) return { id: 'normal', label: 'Normal range', meaning: 'WHO: 18.5 to 24.9.' };
  if (value < 30) return { id: 'over', label: 'Overweight (pre-obese)', meaning: 'WHO: 25 to 29.9.' };
  if (value < 35) return { id: 'obese1', label: 'Obesity class I', meaning: 'WHO: 30 to 34.9.' };
  if (value < 40) return { id: 'obese2', label: 'Obesity class II', meaning: 'WHO: 35 to 39.9.' };
  return { id: 'obese3', label: 'Obesity class III', meaning: 'WHO: 40 or more.' };
}

// ── US Navy body fat ────────────────────────────────────────────────────

export type NavyEquation = 'male' | 'female';

export interface NavyInputs {
  equation: NavyEquation;
  heightCm: number;
  neckCm: number;
  /** Men: abdomen at the navel. Women: waist at its narrowest. */
  waistCm: number;
  /** Women's equation only. */
  hipCm?: number;
}

/**
 * Hodgdon & Beckett (NHRC 84-11 and 84-29), in the inch form given by DoD
 * Instruction 1308.3 (2002), Enclosure 3 — the same form the Formora app
 * uses, so the two agree:
 *   men   86.010·log10(abdomen − neck) − 70.041·log10(height) + 36.76
 *   women 163.205·log10(waist + hip − neck) − 97.684·log10(height) − 78.387
 * Returns null when the logarithms are undefined (neck ≥ waist, …).
 */
export function navyBodyFat(i: NavyInputs): number | null {
  const h = i.heightCm / CM_PER_IN, n = i.neckCm / CM_PER_IN, w = i.waistCm / CM_PER_IN;
  if (!(h > 0) || !(n > 0) || !(w > 0)) return null;
  if (i.equation === 'male') {
    if (w - n <= 0) return null;
    return 86.010 * Math.log10(w - n) - 70.041 * Math.log10(h) + 36.76;
  }
  const hip = (i.hipCm ?? 0) / CM_PER_IN;
  if (!(hip > 0) || w + hip - n <= 0) return null;
  return 163.205 * Math.log10(w + hip - n) - 97.684 * Math.log10(h) - 78.387;
}

/**
 * The equations were fitted to Navy personnel whose body fat sat in an
 * ordinary adult range. A result far outside it says more about the inputs
 * than the body, so it is not shown — and never clamped into range.
 */
export const NAVY_PLAUSIBLE = { min: 2, max: 60 } as const;
/** Standard errors against underwater weighing in the original reports, in percentage points. */
export const NAVY_SEE = { male: 3.52, female: 3.72 } as const;
