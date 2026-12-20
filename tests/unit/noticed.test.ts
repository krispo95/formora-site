import { describe, expect, it } from 'vitest';
import { addDays, type CalendarDate } from '../../src/lib/dates';
import { analyze } from '../../src/lib/noticed/rules';
import { render } from '../../src/lib/noticed/templates';
import { emptyData, fromEntries, type ProgressData } from '../../src/lib/noticed/data';

const d = (s: string) => s as CalendarDate;
const start = d('2026-09-01');

/** Daily weigh-ins for `days` days around `level` kg, with a fixed wobble. */
function weighIns(days: number, level: (i: number) => number) {
  const wobble = [0.3, -0.2, 0.1, -0.3, 0.2, 0, -0.1];
  return Array.from({ length: days }, (_, i) => ({ date: addDays(start, i), kg: level(i) + wobble[i % 7]! }));
}

function waist(values: number[], every = 14) {
  return values.map((value, i) => ({ date: addDays(start, i * every + 3), value }));
}

function data(partial: Partial<ProgressData>): ProgressData {
  return { ...emptyData(), ...partial };
}

const BANNED = /\b(fat|muscle|recomposition|hormone|because|caused|due to)\b/i;

describe('Noticed rules', () => {
  it('finds stable weight with a changing waist', () => {
    const a = analyze(data({ weight: weighIns(60, () => 70), sites: { waist: waist([82, 81, 80, 79, 78]) } }));
    expect(a.main.templateId).toBe('stable_weight_site_changed');
    const [weight, site] = a.main.facts.metrics;
    expect(weight!.smoothed).toBe(true);
    expect(site!.change).toBe(-4);
    expect(render(a.main, 'metric').headline).toBe('Your recorded weight was relatively stable while your waist measurement changed.');
  });

  it('reads a loss and a gain the same way', () => {
    const down = analyze(data({ weight: weighIns(60, (i) => 72 - i * 0.05), sites: { waist: waist([82, 81, 80, 79, 78]) } }));
    const up = analyze(data({ weight: weighIns(60, (i) => 72 + i * 0.05), sites: { waist: waist([78, 79, 80, 81, 82]) } }));
    expect(down.main.templateId).toBe('same_direction');
    expect(up.main.templateId).toBe('same_direction');
    expect(down.main.facts.metrics[1]!.change).toBe(-up.main.facts.metrics[1]!.change);
    expect(down.main.priority).toBe(up.main.priority);
    expect(render(down.main, 'metric').headline).toBe('Your weight and your waist measurement both went down.');
    expect(render(up.main, 'metric').headline).toBe('Your weight and your waist measurement both went up.');
  });

  it('notices measurements and weight moving apart, without naming a cause', () => {
    const a = analyze(data({ weight: weighIns(60, (i) => 70 + i * 0.03), sites: { waist: waist([82, 81, 80, 79, 78]) } }));
    expect(a.main.templateId).toBe('opposite_directions');
    const text = [render(a.main, 'metric').headline, ...render(a.main, 'metric').details].join(' ');
    expect(text).not.toMatch(BANNED);
  });

  it('treats two dates as a fact, not a trend', () => {
    const a = analyze(data({
      weight: [{ date: d('2026-09-01'), kg: 70 }, { date: d('2026-10-01'), kg: 69 }],
      sites: { waist: [{ date: d('2026-09-01'), value: 80 }, { date: d('2026-10-01'), value: 78 }] },
    }));
    expect(a.main.templateId).toBe('two_points');
    expect(render(a.main, 'metric').headline).toBe('Between Sep 1, 2026 and Oct 1, 2026, your weight changed by −1 kg and your waist by −2 cm.');
    expect(a.main.limitations.join(' ')).toMatch(/difference, not a trend/);
  });

  it('says what is missing instead of inventing a result', () => {
    const one = analyze(data({ weight: [{ date: d('2026-09-01'), kg: 70 }] }));
    expect(one.main.templateId).toBe('insufficient');
    expect(one.main.facts.needs!.join(' ')).toMatch(/another date/);
    expect(analyze(emptyData()).main.templateId).toBe('insufficient');
  });

  it('refuses to pair weight and waist from different months', () => {
    const a = analyze(data({
      weight: weighIns(20, () => 70),
      sites: { waist: [{ date: d('2026-12-01'), value: 80 }, { date: d('2026-12-29'), value: 78 }] },
    }));
    const paired = (i: typeof a.main) => i.facts.metrics.some((m) => m.metric === 'weight') && i.facts.metrics.some((m) => m.metric === 'waist');
    expect([a.main, ...a.extra].some(paired)).toBe(false);
    expect([a.main, ...a.extra].some((i) => i.templateId === 'stable_weight_site_changed')).toBe(false);
    expect(a.main.limitations.join(' ')).toMatch(/barely overlap/);
  });

  it('says nothing about workouts or steps when none were given', () => {
    const a = analyze(data({ weight: weighIns(60, () => 70), sites: { waist: waist([82, 80, 78]) } }));
    expect([a.main, ...a.extra].some((i) => i.templateId === 'workouts' || i.templateId === 'step_coverage')).toBe(false);
  });

  it('counts logged workouts and step coverage inside the period only', () => {
    const a = analyze(data({
      weight: weighIns(60, () => 70),
      sites: { waist: waist([82, 80, 78]) },
      workouts: [{ date: d('2026-09-05'), count: 1, minutes: 40 }, { date: d('2026-09-07'), count: 2, minutes: null }, { date: d('2027-01-01'), count: 1, minutes: 30 }],
      steps: [{ date: d('2026-09-05'), value: 8000 }, { date: d('2026-09-06'), value: 6000 }],
    }));
    const workouts = [a.main, ...a.extra].find((i) => i.templateId === 'workouts')!;
    expect(workouts.facts.workouts).toEqual({ count: 3, minutes: 40, daysWithMinutes: 1 });
    const steps = [a.main, ...a.extra].find((i) => i.templateId === 'step_coverage')!;
    expect(steps.facts.steps!.covered).toBe(2);
    expect(steps.facts.steps!.average).toBe(7000);
    expect(render(steps, 'metric').headline).toMatch(/^Your step logs cover 2 of \d+ days in this period\.$/);
  });

  it('says a flat weight trend held steady instead of "changed by 0"', () => {
    const a = analyze(data({ weight: weighIns(60, () => 70) }));
    expect(a.main.templateId).toBe('weight_trend');
    expect(render(a.main, 'metric').headline).toMatch(/^Your 7-day average weight held steady between .+: 70(\.\d)? kg at the start, 70(\.\d)? kg at the end\.$/);
  });

  it('keeps the schema stable and at most three extra insights', () => {
    const a = analyze(data({ weight: weighIns(60, () => 70), sites: { waist: waist([82, 80, 78]), hips: waist([100, 100, 100]) } }));
    expect(Object.keys(a.main).sort()).toEqual(['facts', 'id', 'limitations', 'period', 'priority', 'templateId']);
    expect(a.extra.length).toBeLessThanOrEqual(3);
    const ids = [a.main, ...a.extra].map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('builds analyzer data from tracker entries, keeping weight readings and one tape value per date', () => {
    const { data: built, notes } = fromEntries([
      { id: '1', date: d('2026-09-01'), label: '', values: { weight: 70, waist: 80 } },
      { id: '2', date: d('2026-09-01'), label: '', values: { weight: 71, waist: 81 } },
    ], [{ date: d('2026-09-01'), steps: 5000 }]);
    expect(built.weight).toHaveLength(2);
    expect(built.sites.waist).toEqual([{ date: '2026-09-01', value: 81 }]);
    expect(notes.siteDuplicates).toBe(1);
    expect(built.steps).toEqual([{ date: '2026-09-01', value: 5000 }]);
    expect(built.workouts).toBeNull();
  });
});
