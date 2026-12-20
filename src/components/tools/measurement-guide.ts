import { track, trackStartedOnce } from '../../lib/analytics/track';

const TOOL_ID = 'T03';

/**
 * Turns the guide's plain list of areas into a picker: one area at a time
 * next to the figure, chosen from the figure or the chips. Without script
 * the page is the full list and the figure's areas are ordinary links.
 */
export function mountMeasurementGuide(root: HTMLElement): void {
  const panels = [...root.querySelectorAll<HTMLElement>('[data-zone-panel]')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-zone-pick]')];
  const links = [...root.querySelectorAll<SVGAElement>('[data-zone-link]')];
  const chipRow = root.querySelector<HTMLElement>('[data-chips]')!;
  const showAll = root.querySelector<HTMLButtonElement>('[data-show-all]')!;
  let current = chips.find((c) => c.getAttribute('aria-pressed') === 'true')?.dataset.zonePick ?? panels[0]!.dataset.zonePanel!;
  let all = false;

  function render(): void {
    for (const panel of panels) panel.hidden = !all && panel.dataset.zonePanel !== current;
    for (const chip of chips) chip.setAttribute('aria-pressed', String(!all && chip.dataset.zonePick === current));
    for (const link of links) link.classList.toggle('is-active', link.dataset.zoneLink === current);
    chipRow.hidden = all;
    showAll.textContent = all ? 'Show one area at a time' : 'Show every area as one list';
  }

  function select(id: string, focus: boolean): void {
    if (!panels.some((p) => p.dataset.zonePanel === id)) return;
    current = id;
    all = false;
    render();
    trackStartedOnce(TOOL_ID);
    if (focus) {
      const panel = panels.find((p) => p.dataset.zonePanel === id)!;
      panel.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }

  for (const chip of chips) chip.addEventListener('click', () => select(chip.dataset.zonePick!, false));
  for (const link of links) {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      select(link.dataset.zoneLink!, true);
    });
  }

  root.querySelectorAll<HTMLButtonElement>('[data-figure-pick]').forEach((button) => {
    button.addEventListener('click', () => {
      const fig = button.dataset.figurePick;
      root.classList.toggle('is-male', fig === 'male');
      root.querySelectorAll<SVGGElement>('[data-figure]').forEach((g) => g.classList.toggle('is-off', g.dataset.figure !== fig));
      root.querySelectorAll<HTMLButtonElement>('[data-figure-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    });
  });

  showAll.addEventListener('click', () => { all = !all; render(); });

  const fromHash = location.hash.startsWith('#zone-') ? location.hash.slice(6) : null;
  if (fromHash) current = fromHash;
  root.classList.add('is-enhanced');
  showAll.hidden = false;
  render();
  track('web_tool_view', { tool_id: TOOL_ID, page_type: 'tool' });
}
