import { expect, test } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { expectNoSecretsInStorage, watchConsole, watchNetwork } from './helpers';
import { zipBytes } from '../fixtures/zip';
import { HEAD, SAMPLE, rec } from '../fixtures/health';

test.beforeEach(async ({ page }) => { await page.goto('tools/apple-health-data-analyzer/'); });

/** Two months of morning weigh-ins and fortnightly waist readings, plus the fixture's other records. */
function export60(): string {
  let body = '';
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10);
    body += rec('BodyMass', (70 + (i % 3) * 0.2).toFixed(1), 'kg', `${d} 07:00:00 +0100`, 'SECRETCAM Scale');
    if (i % 14 === 2) body += rec('WaistCircumference', 82 - i / 14, 'cm', `${d} 07:05:00 +0100`, 'Health');
    body += rec('StepCount', 4000 + i, 'count', `${d} 12:00:00 +0100`, 'iPhone', `${d} 12:30:00 +0100`);
  }
  return SAMPLE.replace('</HealthData>\n', `${body}</HealthData>\n`);
}

test('reads export.zip in a worker, previews, and analyzes only what was chosen', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  const zip = zipBytes([
    { name: 'apple_health_export/export_cda.xml', data: '<ClinicalDocument>SECRETNOTE-7731</ClinicalDocument>' },
    { name: 'apple_health_export/export.xml', data: export60() },
  ]);
  await page.locator('[data-file]').setInputFiles({ name: 'export.zip', mimeType: 'application/zip', buffer: Buffer.from(zip) });
  await expect(page.locator('[data-preview]')).toBeVisible();
  const rows = page.locator('[data-preview-rows] tr');
  await expect(rows.nth(0)).toContainText('Weight');
  await expect(rows.nth(0).locator('td').first()).toHaveText(/^62 \(3 skipped/);
  await expect(rows.nth(0)).toContainText('1 exact duplicate)');
  await expect(page.locator('[data-not-read]')).toContainText('Not included: 1 record of other kinds');
  // Steps from two devices: one source at a time, with the reason.
  await expect(page.locator('input[name="ha-step-source"]')).toHaveCount(2);
  await expect(page.locator('[data-steps-warning]')).toBeVisible();

  await page.getByRole('button', { name: 'Analyze' }).click();
  await expect(page.locator('[data-result]')).toBeVisible();
  await expect(page.locator('[data-trend] .result__summary')).toContainText('Your 7-day average went from');
  await expect(page.locator('.nt-insight--main')).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download a cleaned daily CSV' }).click();
  const csv = await readFile((await (await download).path())!, 'utf8');
  expect(csv.split('\r\n')[0]).toBe('date,weight_kg,waist_cm,body_fat_pct,steps,workouts_count,workout_minutes');
  expect(csv).not.toMatch(/iPhone|Apple Watch|SECRETCAM|Scale|1990-05-17|HeartRate/);

  await expectNoSecretsInStorage(page);
  expect(errors()).toEqual([]);
  expect(net.problems()).toEqual([]);
});

test('refuses an XML with entity declarations, and files of other kinds', async ({ page }) => {
  const evil = '<?xml version="1.0"?><!DOCTYPE HealthData [<!ENTITY x SYSTEM "file:///etc/passwd">]><HealthData><Record type="HKQuantityTypeIdentifierBodyMass" value="&x;"/></HealthData>';
  await page.locator('[data-file]').setInputFiles({ name: 'export.xml', mimeType: 'text/xml', buffer: Buffer.from(evil) });
  await expect(page.locator('[data-error]')).toContainText('declares XML entities');
  await page.locator('[data-file]').setInputFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]) });
  await expect(page.locator('[data-error]')).toContainText('not a ZIP, XML or CSV');
  await page.locator('[data-file]').setInputFiles({ name: 'export.xml', mimeType: 'text/xml', buffer: Buffer.from(HEAD + ' <Record type="x"') });
  await expect(page.locator('[data-error]')).toContainText('cut short');
});

test('cancel stops the worker and keeps nothing', async ({ page }, testInfo) => {
  // Big enough to take a moment: many records of a kind that is skipped unread.
  const line = rec('HeartRate', 61, 'count/min', '2026-11-01 08:00:00 +0100', 'Apple Watch');
  const file = testInfo.outputPath('export.xml');
  await writeFile(file, HEAD + line.repeat(400_000) + '</HealthData>\n');
  await page.locator('[data-file]').setInputFiles(file);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('[data-status]')).toHaveText('Stopped. Nothing was kept.');
  await expect(page.locator('[data-progress]')).toBeHidden();
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-preview]')).toBeHidden();
});

test('a CSV goes straight to the analysis', async ({ page }) => {
  const csv = 'date,weight_kg,steps\n' + Array.from({ length: 30 }, (_, i) => `${new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10)},${70 - i * 0.05},${5000 + i}`).join('\n');
  await page.locator('[data-file]').setInputFiles({ name: 'daily.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.locator('[data-result]')).toBeVisible();
  await expect(page.locator('.nt-insight[data-template="step_coverage"]')).toContainText('Your step logs cover 28 of 28 days');
});
