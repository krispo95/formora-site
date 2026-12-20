import { describe, expect, it } from 'vitest';
import { fromCanonical, parseDecimal, roundForDisplay, toCanonical, KG_PER_LB, CM_PER_IN } from '../../src/lib/units';

describe('units', () => {
  it('uses the exact international definitions', () => {
    expect(KG_PER_LB).toBe(0.45359237);
    expect(CM_PER_IN).toBe(2.54);
  });

  it('round-trips without drift', () => {
    for (const lb of [100, 150.5, 180, 222.2]) {
      expect(roundForDisplay(fromCanonical(toCanonical(lb, 'mass', 'us'), 'mass', 'us'), 6)).toBe(lb);
    }
    for (const inch of [24, 31.5, 40.25]) {
      expect(roundForDisplay(fromCanonical(toCanonical(inch, 'length', 'us'), 'length', 'us'), 6)).toBe(inch);
    }
  });

  it('leaves metric values alone', () => {
    expect(toCanonical(72.5, 'length', 'metric')).toBe(72.5);
  });

  it('parses comma and dot decimals, and nothing else', () => {
    expect(parseDecimal('72,5')).toBe(72.5);
    expect(parseDecimal(' 72.5 ')).toBe(72.5);
    expect(parseDecimal('.5')).toBe(0.5);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('   ')).toBeNull();
    expect(parseDecimal('1,000.5')).toBeNull();
    expect(parseDecimal('72cm')).toBeNull();
    expect(parseDecimal('=1+1')).toBeNull();
    expect(parseDecimal('Infinity')).toBeNull();
    expect(parseDecimal('1e3')).toBeNull();
  });

  it('rounds halves up for display', () => {
    expect(roundForDisplay(1.005, 2)).toBe(1.01);
    expect(roundForDisplay(-3.75, 1)).toBe(-3.8);
    expect(roundForDisplay(3.75, 1)).toBe(3.8);
    expect(roundForDisplay(-0.04, 1)).toBe(-0);
    expect(roundForDisplay(77.04)).toBe(77);
  });
});
