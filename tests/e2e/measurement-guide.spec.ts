import { expect, test } from '@playwright/test';
import { watchConsole, watchNetwork } from './helpers';

test.beforeEach(async ({ page }) => { await page.goto('tools/body-measurement-guide/'); });

test('shows one area at a time, picked from the chips or the figure', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  await expect(page.locator('#zone-waist')).toBeVisible();
  await expect(page.locator('#zone-hips')).toBeHidden();
  await page.getByRole('button', { name: '7. Hips' }).click();
  await expect(page.locator('#zone-hips')).toBeVisible();
  await expect(page.locator('#zone-waist')).toBeHidden();
  await page.locator('[data-figure="female"] [data-zone-link="calf"]').first().click();
  await expect(page.locator('#zone-calf')).toBeVisible();
  await expect(page.locator('#zone-calf')).toContainText('Left and right');
  await expect(page.locator('[data-figure="female"] [data-zone-link="calf"].is-active')).toHaveCount(2);
  expect(errors()).toEqual([]);
  expect(net.problems()).toEqual([]);
});

test('every area can be reached from the keyboard', async ({ page }) => {
  const chip = page.getByRole('button', { name: '2. Neck' });
  await chip.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#zone-neck')).toBeVisible();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
});

test('the men’s figure switches the drawing and the wording that differs', async ({ page }) => {
  await page.getByRole('button', { name: '6. Waist' }).click();
  await expect(page.locator('#zone-waist')).toContainText('narrowest part of your waist');
  await page.getByRole('button', { name: 'Male figure', exact: true }).click();
  await expect(page.locator('#zone-waist')).toContainText('level of the belly button');
  await expect(page.locator('[data-figure="male"]')).toBeVisible();
  await expect(page.locator('[data-figure="female"]')).toBeHidden();
});

test('"show every area" lists them all', async ({ page }) => {
  await page.getByRole('button', { name: 'Show every area as one list' }).click();
  await expect(page.locator('[data-zone-panel]:visible')).toHaveCount(9);
});
