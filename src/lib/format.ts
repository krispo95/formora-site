import { roundForDisplay } from './units';

/** A typographic minus, so "−3" lines up with "+3" and is read as minus. */
const MINUS = '−';

function signed(value: number, decimals: number): string {
  const rounded = roundForDisplay(value, decimals);
  if (rounded === 0) return '0';
  const text = Math.abs(rounded).toLocaleString('en-US', { maximumFractionDigits: decimals });
  return `${rounded < 0 ? MINUS : '+'}${text}`;
}

/** A change in display units: "−3", "+0.5", "0". */
export function formatChange(value: number, decimals = 1): string {
  return signed(value, decimals);
}

/** A percentage change: "−3.75%". Two decimals, so 80 → 77 reads exactly. */
export function formatPercent(value: number): string {
  return `${signed(value, 2)}%`;
}
