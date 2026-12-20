import { layoutChart, chartCsvTemplate, type ChartSpec } from '../../lib/chart/measurement-chart';
import { buildPdf, PAPER, type PaperId } from '../../lib/export/pdf';
import { pageToSvg } from '../../lib/export/pdf-svg';
import { downloadBlob } from '../../lib/export/download';
import { parseCalendarDate, todayLocal } from '../../lib/dates';
import { track, trackStartedOnce } from '../../lib/analytics/track';
import type { UnitSystem } from '../../lib/units';

const TOOL_ID = 'T04';

export function mountMeasurementChart(form: HTMLFormElement): void {
  const page = form.closest<HTMLElement>('[data-tool-id]') ?? document.body;
  const pagesEl = page.querySelector<HTMLElement>('[data-chart-pages]')!;
  const summary = page.querySelector<HTMLElement>('[data-chart-summary]')!;
  const empty = form.querySelector<HTMLElement>('[data-chart-empty]')!;
  const paperSel = form.querySelector<HTMLSelectElement>('[data-opt="paper"]')!;
  const orientationSel = form.querySelector<HTMLSelectElement>('[data-opt="orientation"]')!;
  const rowsSel = form.querySelector<HTMLSelectElement>('[data-opt="rows"]')!;
  const startInput = form.querySelector<HTMLInputElement>('[data-opt="start"]')!;
  const buttons = [...page.querySelectorAll<HTMLButtonElement>('[data-action]')];
  let units: UnitSystem = 'metric';

  // US readers print on Letter; everyone else on A4.
  if (/^en-(US|CA)$/i.test(navigator.language) || /^es-(US|MX)$/i.test(navigator.language)) paperSel.value = 'letter';
  startInput.value = todayLocal();

  function spec(): ChartSpec {
    const weekly = form.querySelector<HTMLInputElement>('[data-dates][value="weekly"]')!.checked;
    return {
      paper: paperSel.value as PaperId,
      orientation: orientationSel.value as ChartSpec['orientation'],
      units,
      sites: [...form.querySelectorAll<HTMLInputElement>('[data-site]')].filter((b) => b.checked).map((b) => b.dataset.site!),
      notes: form.querySelector<HTMLInputElement>('[data-notes]')!.checked,
      rows: Number(rowsSel.value),
      start: weekly ? parseCalendarDate(startInput.value) : null,
    };
  }

  function render(): void {
    const s = spec();
    startInput.disabled = !form.querySelector<HTMLInputElement>('[data-dates][value="weekly"]')!.checked;
    const none = s.sites.length === 0;
    empty.hidden = !none;
    buttons.forEach((b) => { b.disabled = none; });
    pagesEl.replaceChildren();
    if (none) { summary.textContent = 'Preview'; return; }
    const layout = layoutChart(s);
    const paper = PAPER[s.paper].label;
    const count = layout.pages.length;
    summary.textContent = `Preview: ${count === 1 ? 'one page' : `${count} pages`}, ${paper} ${layout.orientation}${layout.parts > 1 ? `, columns split into ${layout.parts} parts so the text stays readable` : ''}.`;
    layout.pages.forEach((p, i) => {
      const sheet = document.createElement('div');
      sheet.className = `chart-page chart-page--${s.paper}-${layout.orientation}`;
      sheet.append(pageToSvg(p, `Page ${i + 1} of the chart`));
      pagesEl.append(sheet);
    });
  }

  form.addEventListener('input', () => { trackStartedOnce(TOOL_ID); render(); });
  form.addEventListener('change', render);
  form.addEventListener('submit', (e) => e.preventDefault());
  form.querySelectorAll<HTMLButtonElement>('[data-units]').forEach((button) => {
    button.addEventListener('click', () => {
      units = button.dataset.units === 'us' ? 'us' : 'metric';
      form.querySelectorAll<HTMLButtonElement>('[data-units]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      render();
    });
  });

  page.querySelector('[data-action="pdf"]')!.addEventListener('click', () => {
    try {
      const pdf = buildPdf(layoutChart(spec()).pages, [], 'Body measurement chart');
      downloadBlob(new Blob([pdf], { type: 'application/pdf' }), 'body-measurement-chart.pdf');
      track('web_tool_exported', { tool_id: TOOL_ID, page_type: 'tool', export_format: 'pdf' });
    } catch {
      track('web_tool_error', { tool_id: TOOL_ID, page_type: 'tool', error_code: 'export_failed' });
    }
  });
  page.querySelector('[data-action="csv"]')!.addEventListener('click', () => {
    downloadBlob(new Blob([chartCsvTemplate(spec())], { type: 'text/csv;charset=utf-8' }), 'body-measurement-chart.csv');
    track('web_tool_exported', { tool_id: TOOL_ID, page_type: 'tool', export_format: 'csv' });
  });
  page.querySelector('[data-action="print"]')!.addEventListener('click', () => window.print());
  // Printing shows only the sheets; the class keeps the rule out of the way the rest of the time.
  addEventListener('beforeprint', () => document.documentElement.classList.add('is-printing-chart'));
  addEventListener('afterprint', () => document.documentElement.classList.remove('is-printing-chart'));

  render();
  track('web_tool_view', { tool_id: TOOL_ID, page_type: 'tool' });
}
