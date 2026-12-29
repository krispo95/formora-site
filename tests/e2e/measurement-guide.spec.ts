import { expect, test } from '@playwright/test';
import { watchConsole, watchNetwork } from './helpers';

test.beforeEach(async ({ page }) => { await page.goto('tools/body-measurement-guide/'); });

test('starts with nothing picked, then zooms in and wraps a tape around the area', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  const svg = page.locator('[data-mg-svg]');
  await expect(page.locator('[data-zone-panel]:visible')).toHaveCount(0);
  await expect(page.locator('[data-mg-hint]')).toBeVisible();
  await expect(svg).toHaveAttribute('viewBox', '0 0 512 768');
  await expect(page.locator('[data-figure="female"] [data-layer="front"] *')).toHaveCount(0);

  await page.getByRole('button', { name: '10. Hips' }).click();
  await expect(page.locator('#zone-hips')).toBeVisible();
  await expect(page.locator('[data-mg-hint]')).toBeHidden();
  await expect(page.locator('[data-figure="female"] [data-layer="front"] path').first()).toBeAttached();
  await expect(page.locator('[data-figure="female"] [data-layer="back"] path').first()).toBeAttached();
  await expect.poll(async () => Number((await svg.getAttribute('viewBox'))!.split(' ')[2])).toBeLessThan(512);

  await page.getByRole('button', { name: 'Whole figure' }).click();
  await expect(page.locator('[data-zone-panel]:visible')).toHaveCount(0);
  await expect(svg).toHaveAttribute('viewBox', '0.00 0.00 512.00 768.00');
  await expect(page.locator('[data-figure="female"] [data-layer="front"] *')).toHaveCount(0);
  await page.locator('[data-figure="female"] [data-zone-link="calf"]').first().click();
  await expect(page.locator('#zone-calf')).toBeVisible();
  await expect(page.locator('#zone-hips')).toBeHidden();
  await expect(page.locator('#zone-calf')).toContainText('Left and right');
  await expect(page.locator('[data-figure="female"] [data-zone-link="calf"].is-active')).toHaveCount(2);

  expect(errors()).toEqual([]);
  expect(net.problems()).toEqual([]);
});

test('weight shows a scale under the feet instead of a tape', async ({ page }) => {
  await page.getByRole('button', { name: '1. Weight' }).click();
  await expect(page.locator('#zone-weight')).toBeVisible();
  await expect(page.locator('[data-figure="female"] .mg__scale')).toBeAttached();
});

test('every area can be reached from the keyboard', async ({ page }) => {
  const chip = page.getByRole('button', { name: '2. Neck' });
  await chip.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#zone-neck')).toBeVisible();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
});

test('the men’s figure switches the drawing and the wording that differs', async ({ page }) => {
  await page.getByRole('button', { name: '8. Waist' }).click();
  await expect(page.locator('#zone-waist')).toContainText('narrowest part of your waist');
  await page.getByRole('button', { name: 'Male figure', exact: true }).click();
  await expect(page.locator('#zone-waist')).toContainText('level of the belly button');
  await expect(page.locator('[data-figure="male"]')).toBeVisible();
  await expect(page.locator('[data-figure="female"]')).toBeHidden();
  await expect(page.locator('[data-figure="male"] image')).toHaveAttribute('href', /body-male\.webp$/);
  await expect(page.locator('[data-figure="male"] [data-layer="front"] path').first()).toBeAttached();
});

test('"show every area" lists them all', async ({ page }) => {
  await page.getByRole('button', { name: 'View all measurement instructions' }).click();
  await expect(page.locator('[data-zone-panel]:visible')).toHaveCount(12);
});

test('the arm areas swap the figure for the bent arm, with the tape on it', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  const stage = page.locator('.mg__stage');
  await page.getByRole('button', { name: '6. Biceps' }).click();
  await expect(page.locator('#zone-upper_arm')).toBeVisible();
  await expect(stage).toHaveClass(/is-art/);
  await expect(page.locator('[data-art="female"] image')).toHaveAttribute('href', /arm-female\.webp$/);
  await expect(page.locator('[data-art="female"] [data-layer="front"] path').first()).toBeAttached();
  await expect(page.locator('[data-art="female"] [data-layer="front"]')).toHaveAttribute('transform', /^rotate\(90 /);

  await page.getByRole('button', { name: '7. Forearms' }).click();
  await expect(page.locator('[data-art="female"] [data-layer="front"]')).toHaveAttribute('transform', /^rotate\(-11 /);
  await page.getByRole('button', { name: 'Male figure', exact: true }).click();
  await expect(page.locator('[data-art="male"] image')).toHaveAttribute('href', /arm-male\.webp$/);
  await expect(page.locator('[data-art="male"] [data-layer="front"] path').first()).toBeAttached();

  await page.getByRole('button', { name: '8. Waist' }).click();
  await expect(stage).not.toHaveClass(/is-art/);
  await expect(page.locator('[data-figure="male"] [data-layer="front"] path').first()).toBeAttached();
  expect(errors()).toEqual([]);
  expect(net.problems()).toEqual([]);
});
