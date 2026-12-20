import { THEMES } from './canvas';

/**
 * Colours the theme chips from THEMES. The page's CSP forbids inline style
 * attributes, so the chips get their colours from script rather than markup,
 * and the palette stays defined in one place.
 */
export function paintSwatches(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-swatch]').forEach((chip) => {
    const theme = THEMES.find((t) => t.id === chip.dataset.swatch);
    if (!theme) return;
    chip.style.setProperty('--swatch-bg', theme.background);
    chip.style.setProperty('--swatch-panel', theme.panel);
    chip.style.setProperty('--swatch-accent', theme.accent);
  });
}

/** Calls `onChange` with the theme id whenever a radio in the group is picked. */
export function onThemePicked(root: ParentNode, onChange: (id: string) => void): void {
  root.querySelectorAll<HTMLInputElement>('[data-swatches] input[type="radio"]').forEach((radio) => {
    radio.addEventListener('change', () => { if (radio.checked) onChange(radio.value); });
  });
}
