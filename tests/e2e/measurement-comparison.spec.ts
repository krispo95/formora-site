import { expect, test } from '@playwright/test';
import { expectNoSecretsInStorage, pngSize, watchConsole, watchNetwork } from './helpers';
import { readFile } from 'node:fs/promises';

test.beforeEach(async ({ page }) => {
  await page.goto('tools/body-measurement-comparison/');
});

test('compares waist 80 → 77 cm as −3 cm and −3.75%', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  await page.locator('#mc-waist-a').fill('80');
  await page.locator('#mc-waist-b').fill('77');
  await page.locator('#mc-hips-a').fill('77.77');
  const row = page.locator('[data-rows] tr', { hasText: 'Waist' });
  await expect(row).toContainText('−3 cm');
  await expect(row).toContainText('−3.75%');
  // Hips measured once only: not compared, not zero.
  await expect(page.locator('[data-rows]')).not.toContainText('Hips');
  await expect(page.locator('[data-missing]')).toContainText('Hips');
  // Units change the display, never the result.
  await page.getByRole('button', { name: 'in · lb' }).click();
  await expect(row).toContainText('−3.75%');
  await expect(row).toContainText('in');
  await page.getByRole('button', { name: 'cm · kg' }).click();
  await expect(page.locator('#mc-waist-a')).toHaveValue('80');
  await expectNoSecretsInStorage(page);
  expect(net.problems()).toEqual([]);
  expect(errors()).toEqual([]);
});

test('accepts a comma decimal and flags nonsense', async ({ page }) => {
  await page.locator('#mc-waist-a').fill('80,5');
  await page.locator('#mc-waist-b').fill('abc');
  await expect(page.locator('#mc-waist-b')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('[data-form-error]')).toBeVisible();
  await expect(page.locator('[data-result]')).toBeHidden();
});

test('sample data is labelled, Clear empties everything', async ({ page }) => {
  await page.getByRole('button', { name: 'Use sample data' }).click();
  await expect(page.locator('[data-sample-badge]')).toBeVisible();
  await expect(page.locator('[data-result]')).toBeVisible();
  await expect(page.locator('[data-cta="after_result"]')).toBeVisible();
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.locator('[data-result]')).toBeHidden();
  await expect(page.locator('#mc-waist-a')).toHaveValue('');
});

test('exports a CSV with numbers as numbers and a 1080-wide image', async ({ page }) => {
  await page.getByRole('button', { name: 'Use sample data' }).click();
  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download CSV' }).click()]);
  const text = await readFile((await csv.path())!, 'utf8');
  const lines = text.trim().split('\r\n');
  expect(lines[0]).toBe('date,weight_kg,waist_cm,hips_cm,chest_cm,shoulders_cm,neck_cm,upper_arm_left_cm,upper_arm_right_cm,thigh_left_cm,thigh_right_cm,calf_left_cm,calf_right_cm');
  expect(lines[1]).toBe('2026-09-01,68.4,80,101,92,,,29.5,30,58,58.5,,');

  const [png] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download image' }).click()]);
  const size = pngSize(await readFile((await png.path())!));
  expect(size.width).toBe(1080);
  expect(size.height).toBeGreaterThanOrEqual(1350);
});

async function previewPixel(page: import('@playwright/test').Page, selector: string): Promise<number[]> {
  return page.locator(selector).evaluate((canvas: HTMLCanvasElement) => [...canvas.getContext('2d')!.getImageData(8, 8, 1, 1).data]);
}

test('the image to save is previewed live and follows its options', async ({ page }) => {
  const errors = watchConsole(page);
  await page.getByRole('button', { name: 'Use sample data' }).click();
  const preview = page.locator('[data-card-preview]');
  await expect(preview).toBeVisible();
  // The preview is drawn once its fonts are ready, which can be a frame or two after it appears.
  await expect.poll(() => previewPixel(page, '[data-card-preview]')).toEqual([233, 230, 244, 255]);

  await page.getByRole('radio', { name: 'Night' }).check();
  await expect.poll(() => previewPixel(page, '[data-card-preview]')).toEqual([18, 13, 36, 255]);

  // What is downloaded has the preview's exact size.
  const [png] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download image' }).click()]);
  const size = pngSize(await readFile((await png.path())!));
  const shown = await preview.evaluate((c: HTMLCanvasElement) => ({ width: c.width, height: c.height }));
  expect(size).toEqual(shown);

  // Every measurement can be left off; with none left there is nothing to save.
  const boxes = page.locator('[data-card-sites] input');
  await expect(boxes).toHaveCount(8);
  for (const box of await boxes.all()) await box.uncheck();
  await expect(page.locator('[data-card-empty]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download image' })).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Waist' }).check();
  await expect(page.getByRole('button', { name: 'Download image' })).toBeEnabled();
  expect(errors()).toEqual([]);
});
