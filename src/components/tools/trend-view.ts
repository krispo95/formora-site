import { dayNumber, formatDate, type CalendarDate } from '../../lib/dates';
import { formatChange } from '../../lib/format';
import { fromCanonical, roundForDisplay, unitLabel, type UnitSystem } from '../../lib/units';
import { WINDOWS, type TrendPoint, type WeightTrend, type WindowLength } from '../../lib/calculations/weight-trend';

/**
 * The weight trend as a page shows it: a sentence, a chart with a legend,
 * the numbers behind it, and the gap rule in words. Shared by the Weight
 * Trend Calculator and the Apple Health analyzer, so both draw the same line.
 */

const SVG = 'http://www.w3.org/2000/svg';

export interface TrendViewOptions {
  units: UnitSystem;
  lines: WindowLength[];
}

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
};

export function weightText(kg: number, units: UnitSystem, decimals = 1): string {
  return `${roundForDisplay(fromCanonical(kg, 'mass', units), decimals)} ${unitLabel('mass', units)}`;
}

function monthName(month: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
}

/** The headline sentence: a change only when the trend rule allows one. */
export function trendSentence(trend: WeightTrend, units: UnitSystem): string {
  const c = trend.coverage;
  if (!c) return 'Add some weigh-ins to see a trend.';
  if (trend.change) {
    const { from, to, kg } = trend.change;
    return `Your 7-day average went from ${weightText(from.kg, units)} on ${formatDate(from.date)} to ${weightText(to.kg, units)} on ${formatDate(to.date)}: ${formatChange(fromCanonical(kg, 'mass', units))} ${unitLabel('mass', units)}.`;
  }
  const valid = trend.lines[7].filter((p) => p.kg !== null).length;
  if (valid === 0) return `Not enough entries for a 7-day average yet. Add weight entries on at least ${WINDOWS[7]} different days within a 7-day period.`;
  return 'Not enough entries to calculate a trend yet. A change is shown once there are two 7-day averages at least 7 days apart.';
}

function chart(trend: WeightTrend, options: TrendViewOptions, width: number): SVGSVGElement {
  const W = Math.round(Math.min(720, Math.max(320, width || 640)));
  const H = Math.round(W * 0.45) + 40, L = 52, R = 14, T = 14, B = 32;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('role', 'img');
  const el = (name: string, attrs: Record<string, string | number>, text?: string) => {
    const e = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    if (text !== undefined) e.textContent = text;
    svg.append(e);
    return e;
  };
  const show = (kg: number) => fromCanonical(kg, 'mass', options.units);
  const days = trend.days;
  const values = days.map((d) => show(d.kg));
  let lo = Math.min(...values), hi = Math.max(...values);
  const pad = Math.max((hi - lo) * 0.1, 0.5);
  lo -= pad; hi += pad;
  const d0 = dayNumber(days[0]!.date), d1 = dayNumber(days[days.length - 1]!.date);
  const x = (d: CalendarDate) => (d1 === d0 ? (L + W - R) / 2 : L + ((dayNumber(d) - d0) / (d1 - d0)) * (W - L - R));
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);

  for (let i = 0; i <= 3; i++) {
    const v = lo + ((hi - lo) * i) / 3;
    el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'tr-grid-line' });
    el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'tr-axis' }, String(roundForDisplay(v)));
  }
  el('text', { x: L, y: H - 10, class: 'tr-axis' }, formatDate(days[0]!.date));
  if (d1 !== d0) el('text', { x: W - R, y: H - 10, 'text-anchor': 'end', class: 'tr-axis' }, formatDate(days[days.length - 1]!.date));

  for (const d of days) el('circle', { cx: x(d.date), cy: y(show(d.kg)), r: 3, class: 'wt-dot' });

  // A line is broken wherever its window lacked enough weighed days: a gap stays a gap.
  const drawLine = (points: TrendPoint[], cls: string) => {
    let run: string[] = [];
    const flush = () => {
      if (run.length > 1) el('polyline', { points: run.join(' '), class: cls });
      else if (run.length === 1) { const [px, py] = run[0]!.split(','); el('circle', { cx: px!, cy: py!, r: 2.5, class: `${cls}-dot` }); }
      run = [];
    };
    for (const p of points) {
      if (p.kg === null) { flush(); continue; }
      run.push(`${x(p.date)},${y(show(p.kg))}`);
    }
    flush();
  };
  for (const length of options.lines.filter((l) => l !== 7)) drawLine(trend.lines[length], `wt-line wt-line--${length}`);
  drawLine(trend.lines[7], 'wt-line wt-line--7');

  const valid = trend.lines[7].filter((p) => p.kg !== null).length;
  svg.setAttribute('aria-label', `Chart of ${days.length} days with weight entries from ${formatDate(days[0]!.date)} to ${formatDate(days[days.length - 1]!.date)} in ${unitLabel('mass', options.units)}, with a 7-day average at ${valid} of them. The same numbers are in the tables below.`);
  return svg;
}

function legend(options: TrendViewOptions): HTMLElement {
  const ul = h('ul', 'wt-legend');
  const item = (cls: string, text: string) => {
    const li = h('li');
    li.append(h('span', `wt-key ${cls}`), document.createTextNode(text));
    ul.append(li);
  };
  item('wt-key--dot', 'Daily weight (mean of that day’s readings)');
  item('wt-key--7', '7-day average');
  if (options.lines.includes(14)) item('wt-key--14', '14-day average');
  if (options.lines.includes(30)) item('wt-key--30', '30-day average');
  return ul;
}

function table(headers: string[], rows: string[][], caption?: string): HTMLElement {
  const wrap = h('div', 'table-wrap');
  const t = h('table', 'data-table');
  if (caption) t.append(h('caption', 'visually-hidden', caption));
  const head = h('thead');
  const hr = h('tr');
  headers.forEach((text) => { const th = h('th', undefined, text); th.scope = 'col'; hr.append(th); });
  head.append(hr);
  const body = h('tbody');
  for (const row of rows) {
    const tr = h('tr');
    row.forEach((text, i) => {
      if (i === 0) { const th = h('th', undefined, text); th.scope = 'row'; tr.append(th); } else tr.append(h('td', undefined, text));
    });
    body.append(tr);
  }
  t.append(head, body);
  wrap.append(t);
  return wrap;
}

export function renderTrend(container: HTMLElement, trend: WeightTrend, options: TrendViewOptions): void {
  container.replaceChildren();
  const unit = unitLabel('mass', options.units);
  container.append(h('p', 'result__summary', trendSentence(trend, options.units)));
  if (!trend.coverage) return;

  const figure = h('div', 'tr-chart wt-chart');
  container.append(figure);
  figure.append(chart(trend, options, figure.clientWidth || container.clientWidth));
  container.append(legend(options));

  const c = trend.coverage;
  const facts = h('ul', 'wt-facts');
  const fact = (label: string, value: string) => {
    const li = h('li');
    li.append(h('span', 'wt-facts__label', label), h('span', 'wt-facts__value', value));
    facts.append(li);
  };
  fact('Period', `${formatDate(c.first)} – ${formatDate(c.last)} (${c.span} ${c.span === 1 ? 'day' : 'days'})`);
  fact('Days with entries', `${c.weighed} of ${c.span} (${Math.round((c.weighed / c.span) * 100)}%)`);
  fact('Readings', String(c.readings));
  if (c.longestGap > 0) fact('Longest gap', `${c.longestGap} ${c.longestGap === 1 ? 'day' : 'days'}`);
  if (trend.min && trend.max) {
    fact('Lowest day', `${weightText(trend.min.kg, options.units)} on ${formatDate(trend.min.date)}`);
    fact('Highest day', `${weightText(trend.max.kg, options.units)} on ${formatDate(trend.max.date)}`);
    fact('Range', weightText(trend.max.kg - trend.min.kg, options.units));
  }
  container.append(facts);

  container.append(h('h3', undefined, 'By month'));
  container.append(table(
    ['Month', `Mean (${unit})`, 'Days with entries', `Lowest (${unit})`, `Highest (${unit})`],
    trend.months.map((m) => [
      monthName(m.month),
      String(roundForDisplay(fromCanonical(m.mean, 'mass', options.units))),
      String(m.days),
      m.min === null ? '—' : String(roundForDisplay(fromCanonical(m.min, 'mass', options.units))),
      m.max === null ? '—' : String(roundForDisplay(fromCanonical(m.max, 'mass', options.units))),
    ]),
    'Monthly statistics over days with entries',
  ));

  const details = h('details', 'wt-days');
  details.append(h('summary', undefined, `Every day with an entry (${trend.days.length})`));
  const lines = options.lines;
  const n = (p: TrendPoint | undefined) => (p && p.kg !== null ? String(roundForDisplay(fromCanonical(p.kg, 'mass', options.units))) : '—');
  details.append(table(
    ['Date', 'Readings', `Day (${unit})`, ...lines.map((l) => `${l}-day (${unit})`), 'Days in 7-day window'],
    trend.days.map((d, i) => [
      formatDate(d.date),
      String(d.readings),
      String(roundForDisplay(fromCanonical(d.kg, 'mass', options.units))),
      ...lines.map((l) => n(trend.lines[l][i])),
      String(trend.lines[7][i]!.days),
    ]),
    'Daily weights and averages',
  ));
  container.append(details);
}
