import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expectNoSecretsInStorage, watchConsole, watchNetwork } from './helpers';

test.beforeEach(async ({ page }) => { await page.goto('tools/body-measurement-tracker/'); });

async function add(page: Page, date: string, values: Record<string, string>, label = '') {
  await page.locator('[data-entry-date]').fill(date);
  await page.locator('[data-entry-label]').fill(label);
  for (const [site, v] of Object.entries(values)) await page.locator(`[data-entry-site="${site}"]`).fill(v);
  await page.locator('[data-entry-submit]').click();
}

test('adds, edits, deletes and undoes, with missing values left missing', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  await add(page, '2026-11-01', { weight: '70', waist: '80' }, 'SECRETNOTE-7731');
  await add(page, '2026-12-01', { waist: '78' });
  await expect(page.locator('[data-rows] tr')).toHaveCount(2);
  await page.locator('[data-chart-site]').selectOption('weight');
  // The December entry has no weight: shown as missing, not as zero.
  await expect(page.locator('[data-rows] tr').first()).toContainText('—');
  await page.locator('[data-chart-site]').selectOption('waist');
  await expect(page.locator('[data-chart-summary]')).toContainText('−2 cm since Nov 1, 2026');

  await page.getByRole('button', { name: 'Edit the entry for Dec 1, 2026' }).click();
  await page.locator('[data-entry-site="waist"]').fill('77');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('[data-chart-summary]')).toContainText('−3 cm');

  await page.getByRole('button', { name: 'Delete the entry for Dec 1, 2026' }).click();
  await expect(page.locator('[data-rows] tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('[data-rows] tr')).toHaveCount(2);

  await expectNoSecretsInStorage(page);
  expect(errors()).toEqual([]);
  expect(net.problems()).toEqual([]);
});

test('a second entry on the same date is a choice, not a silent duplicate', async ({ page }) => {
  await add(page, '2026-12-01', { waist: '80' });
  await add(page, '2026-12-01', { waist: '79' });
  await expect(page.locator('[data-clash]')).toBeVisible();
  await page.getByRole('button', { name: 'Replace that entry' }).click();
  await expect(page.locator('[data-rows] tr')).toHaveCount(1);
  await expect(page.locator('[data-rows] tr')).toContainText('79');
});

test('imports a semicolon CSV after showing what it found, and exports CSV v1', async ({ page }) => {
  await add(page, '2026-12-01', { waist: '80' });
  const csv = '﻿date;Weight (kg);waist_cm;steps;note\r\n2026-12-01;70,5;79;9000;\r\n2026-12-08;;78,5;;=HYPERLINK("x")\r\n2026-12-15;abc;78;;\r\n';
  await page.locator('[data-import-file]').setInputFiles({ name: 'export.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.locator('[data-import-facts]')).toContainText('3 entries ready to import');
  await expect(page.locator('[data-import-facts]')).toContainText('Not used by this tool: steps');
  await expect(page.locator('[data-import-facts]')).toContainText('1 of these dates are already in your history');
  await expect(page.locator('[data-import-problems-title]')).toHaveText('1 problem in the file');
  // Nothing changes before the import is confirmed.
  await expect(page.locator('[data-rows] tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.locator('[data-status]')).toContainText('Imported 2 new entries, kept 1 existing');
  await expect(page.locator('[data-rows] tr')).toHaveCount(3);

  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download CSV' }).click()]);
  const lines = (await readFile((await file.path())!, 'utf8')).trim().split('\r\n');
  expect(lines[0]).toBe('date,weight_kg,waist_cm,hips_cm,chest_cm,shoulders_cm,neck_cm,upper_arm_left_cm,upper_arm_right_cm,thigh_left_cm,thigh_right_cm,calf_left_cm,calf_right_cm,steps,workouts_count,workout_minutes,label');
  expect(lines[1]).toBe('2026-12-01,,80,,,,,,,,,,,,,,');
  expect(lines[2]).toBe(`2026-12-08,,78.5,,,,,,,,,,,,,,"'=HYPERLINK(""x"")"`);
});

test('keeps nothing between visits unless asked, and forgets on request', async ({ page }) => {
  await add(page, '2026-12-01', { waist: '80' });
  await page.reload();
  await expect(page.locator('[data-empty]')).toBeVisible();
  await expectNoSecretsInStorage(page);

  await add(page, '2026-12-01', { waist: '80' });
  await page.locator('[data-remember]').check();
  await expect(page.locator('[data-status]')).toContainText('kept in this browser');
  await page.reload();
  await expect(page.locator('[data-rows] tr')).toHaveCount(1);
  await expect(page.locator('[data-remember]')).toBeChecked();

  await page.locator('[data-remember]').uncheck();
  await expect(page.locator('[data-status]')).toContainText('Nothing is kept');
  await page.reload();
  await expect(page.locator('[data-empty]')).toBeVisible();
  await expectNoSecretsInStorage(page);
});

test('delete all asks first, and clears the device copy too', async ({ page }) => {
  await add(page, '2026-12-01', { waist: '80' });
  await page.locator('[data-remember]').check();
  await page.getByRole('button', { name: 'Delete all entries' }).click();
  await expect(page.locator('[data-confirm-clear]')).toContainText('cannot be undone');
  await page.getByRole('button', { name: 'Yes, delete everything' }).click();
  await expect(page.locator('[data-status]')).toHaveText('All entries deleted.');
  await page.reload();
  await expect(page.locator('[data-empty]')).toBeVisible();
  await page.locator('[data-remember]').uncheck();
});
