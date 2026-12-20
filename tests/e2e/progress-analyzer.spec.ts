import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expectNoSecretsInStorage, pngSize, watchConsole, watchNetwork } from './helpers';

test.beforeEach(async ({ page }) => { await page.goto('tools/body-progress-analyzer/'); });

test('two dates give a plain difference, labelled as not a trend', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  await page.locator('[data-pair-date="a"]').fill('2026-09-01');
  await page.locator('[data-pair-date="b"]').fill('2026-10-01');
  await page.locator('[data-pair="weight-a"]').fill('70');
  await page.locator('[data-pair="weight-b"]').fill('69');
  await page.locator('[data-pair="waist-a"]').fill('80');
  await page.locator('[data-pair="waist-b"]').fill('78');
  await page.getByRole('button', { name: 'Analyze' }).click();
  const main = page.locator('.nt-insight--main');
  await expect(main).toHaveAttribute('data-template', 'two_points');
  await expect(main.locator('.nt-insight__headline')).toHaveText('Between Sep 1, 2026 and Oct 1, 2026, your weight changed by −1 kg and your waist by −2 cm.');
  await expect(main.locator('.nt-limits')).toContainText('difference, not a trend');
  await page.locator('[data-units="us"]').click();
  await expect(main.locator('.nt-insight__headline')).toContainText('−2.2 lb');
  await expectNoSecretsInStorage(page);
  expect(errors()).toEqual([]);
  expect(net.problems()).toEqual([]);
});

test('sample data: stable weight, changing waist, workouts — with a preview that matches the download', async ({ page }) => {
  await page.getByRole('button', { name: 'Try it with sample data' }).click();
  await expect(page.locator('.nt-insight--main')).toHaveAttribute('data-template', 'stable_weight_site_changed');
  await expect(page.locator('.nt-insight--main .nt-evidence')).toHaveCount(3);
  await expect(page.locator('.nt-insight[data-template="workouts"]')).toBeVisible();
  const text = await page.locator('[data-insights]').innerText();
  expect(text).not.toMatch(/\b(fat loss|muscle gain|recomposition|because)\b/i);
  // The 1080-pixel report is shown scaled to the page, not at full size.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

  const png = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download image' }).click();
  expect(pngSize(await readFile((await (await png).path())!))).toEqual({ width: 1080, height: 1350 });
  const pdf = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).click();
  const bytes = await readFile((await (await pdf).path())!);
  expect(bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  expect(bytes.toString('latin1')).toContain('What Formora noticed');
});

test('a CSV history with activity columns; no activity columns means no activity claims', async ({ page }) => {
  const rows = ['date,weight_kg,waist_cm,workouts_count,workout_minutes'];
  for (let i = 0; i < 40; i++) {
    const d = new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10);
    rows.push(`${d},${(70 + (i % 3) * 0.2).toFixed(1)},${i % 10 === 0 ? 80 - i / 10 : ''},${i % 2},${i % 2 ? 45 : ''}`);
  }
  await page.getByRole('button', { name: 'A history (CSV)' }).click();
  await page.locator('[data-import-file]').setInputFiles({ name: 'h.csv', mimeType: 'text/csv', buffer: Buffer.from(rows.join('\n')) });
  await expect(page.locator('[data-import-facts]')).toContainText('Activity: workouts_count, workout_minutes');
  await page.locator('[data-import] [data-action="confirm-import"]').click();
  await expect(page.locator('.nt-insight--main')).toHaveAttribute('data-template', 'stable_weight_site_changed');
  await expect(page.locator('.nt-insight[data-template="workouts"]')).toContainText('You recorded');

  const plain = rows.map((r) => r.split(',').slice(0, 3).join(',')).join('\n');
  await page.locator('[data-import-file]').setInputFiles({ name: 'h.csv', mimeType: 'text/csv', buffer: Buffer.from(plain) });
  await page.locator('[data-import] [data-action="confirm-import"]').click();
  await expect(page.locator('.nt-insight[data-template="workouts"]')).toHaveCount(0);
  await expect(page.locator('.nt-insight[data-template="step_coverage"]')).toHaveCount(0);
});

test('one date is not enough, and it says what is missing', async ({ page }) => {
  await page.getByRole('button', { name: 'A history (CSV)' }).click();
  await page.locator('[data-import-file]').setInputFiles({ name: 'h.csv', mimeType: 'text/csv', buffer: Buffer.from('date,weight_kg\n2026-09-01,70\n') });
  await page.locator('[data-import] [data-action="confirm-import"]').click();
  await expect(page.locator('.nt-insight--main')).toHaveAttribute('data-template', 'insufficient');
  await expect(page.locator('.nt-insight--main')).toContainText('add another date');
});
