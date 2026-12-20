import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expectNoSecretsInStorage, watchConsole, watchNetwork } from './helpers';

test.beforeEach(async ({ page }) => { await page.goto('tools/weight-trend-calculator/'); });

async function add(page: Page, date: string, weight: string) {
  await page.locator('[data-date]').fill(date);
  await page.locator('[data-weight]').fill(weight);
  await page.locator('[data-add-form] button[type="submit"]').click();
}

test('65, 66 and 64 kg on three days average to 65 on the third, in kg and in lb', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  await add(page, '2026-03-01', '65');
  await add(page, '2026-03-02', '66');
  await add(page, '2026-03-03', '64');
  await expect(page.locator('[data-result]')).toBeVisible();
  await expect(page.locator('[data-trend] .result__summary')).toContainText('not yet two of them a week or more apart');
  await page.locator('.wt-days summary').click();
  const last = page.locator('.wt-days tbody tr').last();
  await expect(last.locator('th')).toHaveText('Mar 3, 2026');
  await expect(last.locator('td').nth(2)).toHaveText('65');
  // The first two days have no 7-day value: shown as missing, never as zero.
  await expect(page.locator('.wt-days tbody tr').first().locator('td').nth(2)).toHaveText('—');

  await page.locator('[data-units="us"]').click();
  await page.locator('.wt-days summary').click();
  await expect(page.locator('.wt-days tbody tr').last().locator('td').nth(2)).toHaveText('143.3');

  await expectNoSecretsInStorage(page);
  expect(errors()).toEqual([]);
  expect(net.problems()).toEqual([]);
});

test('sample data draws the line, legend and months; longer lines on request', async ({ page }) => {
  await page.getByRole('button', { name: 'Use sample data' }).click();
  await expect(page.locator('[data-sample-badge]')).toBeVisible();
  await expect(page.locator('[data-trend] .result__summary')).toContainText('Your 7-day average went from');
  await expect(page.locator('.wt-chart svg polyline.wt-line--7').first()).toBeVisible();
  await expect(page.locator('.wt-legend li')).toHaveCount(2);
  await expect(page.locator('[data-trend] table').first().locator('tbody tr')).toHaveCount(3);
  await page.getByLabel('Show 14-day average').check();
  await page.getByLabel('Show 30-day average').check();
  await expect(page.locator('.wt-legend li')).toHaveCount(4);
  await expect(page.locator('.wt-chart svg .wt-line--30').first()).toBeAttached();
});

test('imports a CSV, averages same-day readings, and exports the results', async ({ page }) => {
  const net = watchNetwork(page);
  const csv = 'date;Weight (kg);note\n2026-03-01;70,0;SECRETNOTE-7731\n2026-03-01;71,0;\n2026-03-02;70,4;\n2026-03-03;70,2;\n';
  await page.locator('[data-import-file]').setInputFiles({ name: 'w.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.locator('[data-import-facts]')).toContainText('4 weights on 3 dates');
  await expect(page.locator('[data-import-facts]')).toContainText('averaged for the day');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await page.locator('.wt-days summary').click();
  await expect(page.locator('.wt-days tbody tr').first().locator('td').nth(0)).toHaveText('2');
  await expect(page.locator('.wt-days tbody tr').first().locator('td').nth(1)).toHaveText('70.5');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download results (CSV)' }).click();
  const text = await readFile((await (await download).path())!, 'utf8');
  expect(text.split('\r\n')[0]).toBe('date,readings,day_kg,avg7_kg,avg14_kg,avg30_kg,days_in_7_day_window');
  expect(text).toContain('2026-03-03,1,70.2,70.37,');
  expect(text).not.toContain('SECRETNOTE');
  expect(net.problems()).toEqual([]);
});

test('rejects implausible weights and a CSV without a weight column', async ({ page }) => {
  await add(page, '2026-03-01', '7');
  await expect(page.locator('[data-error]')).toContainText('plausible');
  await page.locator('[data-import-file]').setInputFiles({ name: 'w.csv', mimeType: 'text/csv', buffer: Buffer.from('date,waist_cm\n2026-03-01,80\n') });
  await expect(page.locator('[data-import-fatal]')).toContainText('No weight column');
});
