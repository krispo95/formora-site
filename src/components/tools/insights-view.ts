import { dayNumber, formatDate } from '../../lib/dates';
import { fromCanonical, type UnitSystem } from '../../lib/units';
import { type Analysis, type Insight, type MetricChange } from '../../lib/noticed/rules';
import { metricLabel, render, valueText, changeText } from '../../lib/noticed/templates';

/**
 * Formora Noticed results on a page: the main insight, up to three more,
 * and for each the evidence it rests on — dates, values, how many
 * observations, a small chart — and what it cannot tell you.
 */

const SVG = 'http://www.w3.org/2000/svg';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
};

function sparkline(m: MetricChange, units: UnitSystem): SVGSVGElement {
  const W = 220, H = 56, P = 5;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('nt-spark');
  const q = m.metric === 'weight' ? 'mass' : 'length';
  const pts = m.series.map((p) => ({ d: dayNumber(p.date), v: fromCanonical(p.value, q, units) }));
  const d0 = pts[0]!.d, d1 = pts[pts.length - 1]!.d;
  let lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v));
  if (hi - lo < 1) { const mid = (hi + lo) / 2; lo = mid - 0.5; hi = mid + 0.5; }
  const x = (d: number) => (d1 === d0 ? W / 2 : P + ((d - d0) / (d1 - d0)) * (W - 2 * P));
  const y = (v: number) => P + (1 - (v - lo) / (hi - lo)) * (H - 2 * P);
  const line = document.createElementNS(SVG, 'polyline');
  line.setAttribute('points', pts.map((p) => `${x(p.d)},${y(p.v)}`).join(' '));
  line.setAttribute('class', 'nt-spark__line');
  svg.append(line);
  for (const p of [pts[0]!, pts[pts.length - 1]!]) {
    const c = document.createElementNS(SVG, 'circle');
    c.setAttribute('cx', String(x(p.d)));
    c.setAttribute('cy', String(y(p.v)));
    c.setAttribute('r', '3.5');
    c.setAttribute('class', 'nt-spark__dot');
    svg.append(c);
  }
  return svg;
}

function evidence(m: MetricChange, units: UnitSystem): HTMLElement {
  const card = h('div', 'nt-evidence');
  const title = m.metric === 'weight' && m.smoothed ? 'Weight (7-day average)' : metricLabel(m.metric);
  card.append(h('h4', 'nt-evidence__title', title));
  const nums = h('p', 'nt-evidence__nums');
  nums.append(
    h('span', undefined, valueText(m.metric, m.from.value, units)),
    document.createTextNode(' → '),
    h('span', undefined, valueText(m.metric, m.to.value, units)),
    document.createTextNode(' '),
    h('strong', undefined, changeText(m.metric, m.change, units)),
  );
  card.append(nums);
  if (m.series.length > 1) card.append(sparkline(m, units));
  const days = dayNumber(m.to.date) - dayNumber(m.from.date);
  const what = m.metric === 'weight' ? (m.smoothed ? 'days with weigh-ins' : 'weigh-ins') : 'measurements';
  // Both ends count, so the span reads the same way as the number of observations in it.
  card.append(h('p', 'nt-evidence__meta', `${formatDate(m.from.date)} – ${formatDate(m.to.date)} · ${(days + 1).toLocaleString('en-US')} days · ${m.observations.toLocaleString('en-US')} ${what}`));
  return card;
}

function insightCard(insight: Insight, units: UnitSystem, main: boolean): HTMLElement {
  const card = h('article', main ? 'nt-insight nt-insight--main' : 'nt-insight');
  card.dataset.template = insight.templateId;
  const text = render(insight, units);
  card.append(h(main ? 'h3' : 'h4', 'nt-insight__headline', text.headline));
  if (insight.facts.metrics.length) {
    const grid = h('div', 'nt-evidence-grid');
    for (const m of insight.facts.metrics) grid.append(evidence(m, units));
    card.append(grid);
  } else if (text.details.length) {
    const ul = h('ul', 'nt-details');
    for (const d of text.details) ul.append(h('li', undefined, d));
    card.append(ul);
  }
  if (insight.limitations.length) {
    const box = h('details', 'nt-limits');
    box.append(h('summary', undefined, 'What this can’t tell you'));
    const ul = h('ul');
    for (const l of insight.limitations) ul.append(h('li', undefined, l));
    box.append(ul);
    if (main) box.open = true;
    card.append(box);
  }
  return card;
}

export function renderInsights(container: HTMLElement, analysis: Analysis, units: UnitSystem): void {
  container.replaceChildren();
  container.append(insightCard(analysis.main, units, true));
  if (analysis.extra.length) {
    container.append(h('h3', 'nt-more', 'Also noticed'));
    for (const i of analysis.extra) container.append(insightCard(i, units, false));
  }
}

/** The same results as plain text, for copying into a note or a message. */
export function insightsText(analysis: Analysis, units: UnitSystem): string {
  const lines: string[] = [];
  for (const [n, i] of [analysis.main, ...analysis.extra].entries()) {
    const t = render(i, units);
    lines.push(`${n === 0 ? '' : '\n'}${t.headline}`);
    for (const d of t.details) lines.push(`  ${d}`);
  }
  lines.push('', 'Computed from the numbers entered, by fixed rules. Not a medical assessment.');
  return lines.join('\n');
}
