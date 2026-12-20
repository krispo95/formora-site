import { describe, expect, it } from 'vitest';
import { injectionsCsv, isGlp1Data, readDraft, sortInjections, type DraftInput } from '../../src/lib/glp1/log';

const base: DraftInput = { date: '2026-11-03', time: '08:30', medicine: 'My pen', dose: '0.25', unit: 'mg', site: 'Thigh, left', note: '' };

describe('GLP-1 log', () => {
  it('keeps the dose exactly as typed, with the unit picked', () => {
    const { injection } = readDraft(base, 'a');
    expect(injection).toMatchObject({ dose: '0.25', unit: 'mg', site: 'Thigh, left' });
    expect(readDraft({ ...base, dose: '2,5' }, 'b').injection!.dose).toBe('2.5');
    expect(readDraft({ ...base, dose: '7.50', unit: 'units' }, 'c').injection).toMatchObject({ dose: '7.50', unit: 'units' });
  });

  it('never converts between units', () => {
    const mcg = readDraft({ ...base, dose: '250', unit: 'mcg' }, 'd').injection!;
    expect(mcg.dose).toBe('250');
    expect(mcg.unit).toBe('mcg');
  });

  it('rejects a missing or non-positive dose, an unknown unit, a bad time or date', () => {
    expect(readDraft({ ...base, dose: '' }, 'e').errors).toEqual(['dose']);
    expect(readDraft({ ...base, dose: '0' }, 'e').errors).toEqual(['dose']);
    expect(readDraft({ ...base, dose: '1e3' }, 'e').errors).toEqual(['dose']);
    expect(readDraft({ ...base, unit: 'ml' }, 'e').errors).toEqual(['unit']);
    expect(readDraft({ ...base, unit: '' }, 'e').errors).toEqual(['unit']);
    expect(readDraft({ ...base, time: '25:00' }, 'e').errors).toEqual(['time']);
    expect(readDraft({ ...base, date: '2026-02-30' }, 'e').errors).toEqual(['date']);
    expect(readDraft({ ...base, time: '' }, 'e').errors).toEqual([]);
  });

  it('sorts newest first and exports oldest first, with free text defused', () => {
    const a = readDraft({ ...base, date: '2026-11-03', note: '=HYPERLINK("x")' }, 'a').injection!;
    const b = readDraft({ ...base, date: '2026-11-10', medicine: '+cmd' }, 'b').injection!;
    expect(sortInjections([a, b]).map((i) => i.id)).toEqual(['b', 'a']);
    const csv = injectionsCsv([b, a]).split('\r\n');
    expect(csv[0]).toBe('date,time,medicine,dose,unit,site,note');
    expect(csv[1]).toBe(`2026-11-03,08:30,My pen,0.25,mg,"Thigh, left","'=HYPERLINK(""x"")"`);
    expect(csv[2]).toBe(`2026-11-10,08:30,'+cmd,0.25,mg,"Thigh, left",`);
  });

  it('accepts only well-formed stored data', () => {
    const i = readDraft(base, 'a').injection!;
    expect(isGlp1Data({ injections: [i], weights: [] })).toBe(true);
    expect(isGlp1Data({ injections: [{ ...i, unit: 'IU' }], weights: [] })).toBe(false);
    expect(isGlp1Data(null)).toBe(false);
  });
});
