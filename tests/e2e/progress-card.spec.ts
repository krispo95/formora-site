import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expectNoSecretsInStorage, pngSize, watchConsole, watchNetwork } from './helpers';

test.beforeEach(async ({ page }) => { await page.goto('tools/progress-card-maker/'); });

async function exportPng(page: import('@playwright/test').Page): Promise<Buffer> {
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PNG' }).click()]);
  return readFile((await d.path())!);
}

test('exports every size at its exact dimensions', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  await page.getByRole('button', { name: 'Use sample numbers' }).click();
  for (const [id, w, h] of [['1080x1350', 1080, 1350], ['1080x1080', 1080, 1080], ['1080x1920', 1080, 1920]] as const) {
    await page.locator('[data-pc-format]').selectOption(id);
    expect(pngSize(await exportPng(page))).toEqual({ width: w, height: h });
  }
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Printable PDF' }).click()]);
  const bytes = (await readFile((await pdf.path())!)).toString('latin1');
  expect(bytes.startsWith('%PDF-1.4')).toBe(true);
  expect(bytes).toContain('/Filter /DCTDecode');
  expect(errors()).toEqual([]);
  expect(net.problems()).toEqual([]);
});

test('a hidden number is left out of the file, not just the preview', async ({ page }) => {
  await page.locator('[data-pc-title]').fill('Декабрь');
  const blank = await exportPng(page);
  await page.locator('[data-metric="weight"] [data-start]').fill('77.77');
  await page.locator('[data-metric="weight"] [data-end]').fill('76');
  await page.locator('[data-metric="note"] textarea').fill('SECRETNOTE-7731');
  const shown = await exportPng(page);
  expect(shown.equals(blank)).toBe(false);
  await page.locator('[data-metric="weight"] [data-show]').uncheck();
  await page.locator('[data-metric="note"] [data-show]').uncheck();
  expect((await exportPng(page)).equals(blank)).toBe(true);
  await expectNoSecretsInStorage(page);
});

test('flags nonsense instead of drawing it', async ({ page }) => {
  await page.locator('[data-metric="steps"] [data-value]').fill('lots');
  await expect(page.locator('[data-pc-error]')).toBeVisible();
  await expect(page.locator('[data-metric="steps"] [data-value]')).toHaveAttribute('aria-invalid', 'true');
});
