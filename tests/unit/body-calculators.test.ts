import { describe, expect, it } from 'vitest';
import { bmi, bmiBand, navyBodyFat, waistToHeight, waistToHip, whrBand, whtrBand } from '../../src/lib/calculations/body';

const IN = 2.54;

describe('body calculators', () => {
  it('waist-to-hip 72/96 = 0.75 and waist-to-height 72/160 = 0.45, in any unit', () => {
    expect(waistToHip(72, 96)).toBe(0.75);
    expect(waistToHeight(72, 160)).toBe(0.45);
    expect(waistToHip(72 / IN, 96 / IN)).toBeCloseTo(0.75, 12);
    expect(waistToHip(72, 0)).toBeNull();
    expect(waistToHeight(-1, 160)).toBeNull();
  });

  it('places WHR against the values attributed to WHO, by sex, at the boundary', () => {
    expect(whrBand(0.9, 'male').id).toBe('at_or_above');
    expect(whrBand(0.894, 'male').id).toBe('below');
    expect(whrBand(0.8996, 'male').id).toBe('at_or_above');
    expect(whrBand(0.85, 'female').id).toBe('at_or_above');
  });

  it('uses the NICE WHtR bands and names nothing below 0.4', () => {
    expect(whtrBand(0.39)).toBeNull();
    expect(whtrBand(0.4)!.id).toBe('healthy');
    expect(whtrBand(0.45)!.id).toBe('healthy');
    expect(whtrBand(0.5)!.id).toBe('increased');
    expect(whtrBand(0.6)!.id).toBe('high');
  });

  it('BMI: 64 kg at 1.60 m is 25.0, and the same in pounds and inches', () => {
    expect(bmi(64, 160)).toBeCloseTo(25, 10);
    expect(bmi(141.096 * 0.45359237, 62.992 * IN)).toBeCloseTo(25, 3);
    expect(bmi(64, 0)).toBeNull();
    expect(bmiBand(25).id).toBe('over');
    expect(bmiBand(bmi(64, 160)!).id).toBe('over');
    expect(bmiBand(24.94).id).toBe('normal');
    expect(bmiBand(18.44).id).toBe('under');
    expect(bmiBand(18.46).id).toBe('normal');
    expect(bmiBand(40).id).toBe('obese3');
    expect(bmiBand(23, true).id).toBe('over');
    expect(bmiBand(27.5, true).id).toBe('obese');
  });

  it('US Navy equations match the hand-checked vectors from DoDI 1308.3', () => {
    expect(navyBodyFat({ equation: 'male', heightCm: 70 * IN, neckCm: 15 * IN, waistCm: 34 * IN })).toBeCloseTo(17.51, 2);
    expect(navyBodyFat({ equation: 'female', heightCm: 65 * IN, neckCm: 13 * IN, waistCm: 28 * IN, hipCm: 38 * IN })).toBeCloseTo(25.93, 2);
  });

  it('refuses inputs the equations cannot take instead of inventing a number', () => {
    expect(navyBodyFat({ equation: 'male', heightCm: 178, neckCm: 40, waistCm: 38 })).toBeNull();
    expect(navyBodyFat({ equation: 'female', heightCm: 165, neckCm: 33, waistCm: 71 })).toBeNull();
    expect(navyBodyFat({ equation: 'male', heightCm: 0, neckCm: 38, waistCm: 86 })).toBeNull();
  });
});
