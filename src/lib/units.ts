/**
 * Units. Everything is stored in kilograms and centimetres; pounds and
 * inches exist only at the edges, where a value is typed or shown.
 *
 * Conversions use the exact international definitions, and nothing is
 * rounded on the way in: a value typed as 180 lb and shown again in pounds
 * must come back as 180, not 179.99.
 */

export type UnitSystem = 'metric' | 'us';

/** International avoirdupois pound, exact by definition (1959). */
export const KG_PER_LB = 0.45359237;
/** International inch, exact by definition (1959). */
export const CM_PER_IN = 2.54;

export type Quantity = 'mass' | 'length';

export function toCanonical(value: number, quantity: Quantity, system: UnitSystem): number {
  if (system === 'metric') return value;
  return quantity === 'mass' ? value * KG_PER_LB : value * CM_PER_IN;
}

export function fromCanonical(value: number, quantity: Quantity, system: UnitSystem): number {
  if (system === 'metric') return value;
  return quantity === 'mass' ? value / KG_PER_LB : value / CM_PER_IN;
}

export function unitLabel(quantity: Quantity, system: UnitSystem): string {
  if (quantity === 'mass') return system === 'metric' ? 'kg' : 'lb';
  return system === 'metric' ? 'cm' : 'in';
}

/**
 * Rounds for display only. One decimal is what a tape or a bathroom scale
 * can honestly resolve; the stored value keeps its full precision.
 */
export function roundForDisplay(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  // Halves round away from zero, so −3.75 and +3.75 become −3.8 and +3.8:
  // a loss and a gain of the same size must read the same. Scaling by
  // (1 + EPSILON) keeps 1.005-style values from rounding down because of
  // their binary representation.
  const rounded = Math.round(Math.abs(value) * factor * (1 + Number.EPSILON)) / factor;
  return value < 0 ? -rounded : rounded;
}

/**
 * Parses what a person types into a number field. Accepts a comma as the
 * decimal separator (most of Europe types 72,5) but not thousands
 * separators, which no body measurement needs. Returns null for anything
 * that is not a finite number, so an empty field never becomes zero.
 */
export function parseDecimal(raw: string): number | null {
  const text = raw.trim().replace(/\s+/g, '');
  if (text === '') return null;
  if (!/^[-+]?(\d+([.,]\d*)?|[.,]\d+)$/.test(text)) return null;
  const value = Number(text.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}
