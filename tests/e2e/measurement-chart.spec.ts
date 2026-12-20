import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { watchConsole, watchNetwork } from './helpers';

test.beforeEach(async ({ page }) => { await page.goto('tools/body-measurement-chart/'); });

test('previews one portrait page, then landscape parts when every area is ticked', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  await expect(page.locator('[data-chart-summary]')).toContainText('one page');
  await expect(page.locator('[data-chart-summary]')).toContainText('portrait');
  for (const box of await page.locator('[data-site]').all()) await box.check();
  await expect(page.locator('[data-chart-summary]')).toContainText('landscape');
  await expect(page.locator('[data-chart-summary]')).toContainText('parts');
  await expect(page.locator('.chart-page')).toHaveCount(2);
  expect(errors()).toEqual([]);
  expect(net.problems()).toEqual([]);
});

test('downloads a valid PDF and a CSV template matching the options', async ({ page }) => {
  await page.locator('[data-opt="paper"]').selectOption('a4');
  await page.getByRole('button', { name: 'in · lb' }).click();
  await page.locator('[data-dates][value="weekly"]').check();
  await page.locator('[data-opt="start"]').fill('2027-01-04');
  await page.locator('[data-opt="rows"]').selectOption('4');
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PDF' }).click()]);
  const bytes = (await readFile((await pdf.path())!)).toString('latin1');
  expect(bytes.startsWith('%PDF-1.4')).toBe(true);
  expect(bytes).toContain('/MediaBox [0 0 595.28 841.89]');
  expect(bytes).toContain('(Jan 25, 2027)');
  const start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(bytes)![1]);
  expect(bytes.slice(start, start + 4)).toBe('xref');

  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download blank CSV' }).click()]);
  const lines = (await readFile((await csv.path())!, 'utf8')).trim().split('\r\n');
  expect(lines[0]).toBe('date,weight_lb,waist_in,hips_in,chest_in,upper_arm_left_in,upper_arm_right_in,notes');
  expect(lines).toHaveLength(5);
});

test('with no area ticked there is nothing to download', async ({ page }) => {
  for (const box of await page.locator('[data-site]').all()) await box.uncheck();
  await expect(page.locator('[data-chart-empty]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download PDF' })).toBeDisabled();
});
