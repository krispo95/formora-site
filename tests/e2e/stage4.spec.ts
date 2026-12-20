import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expectNoSecretsInStorage, watchConsole, watchNetwork } from './helpers';

async function metric(page: Page) { await page.locator('[data-units="metric"]').first().click(); }

test.describe('calculators', () => {
  test('waist-to-hip 72/96 = 0.75, with the optional comparison', async ({ page }) => {
    const errors = watchConsole(page);
    const net = watchNetwork(page);
    await page.goto('tools/waist-to-hip-ratio-calculator/');
    await metric(page);
    await page.locator('[data-in="waist"]').fill('72');
    await page.locator('[data-in="hip"]').fill('96');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-value]')).toHaveText('0.75');
    await expect(page.locator('[data-band]')).toBeHidden();
    await page.getByLabel('Women (0.85)').check();
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-band-label]')).toHaveText('Below 0.85');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('[data-result]')).toBeHidden();
    expect(errors()).toEqual([]);
    expect(net.problems()).toEqual([]);
  });

  test('waist-to-height 72/160 = 0.45 (healthy band); in inches the same', async ({ page }) => {
    await page.goto('tools/waist-to-height-ratio-calculator/');
    await metric(page);
    await page.locator('[data-in="waist"]').fill('72');
    await page.locator('[data-in="height-cm"]').fill('160');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-value]')).toHaveText('0.45');
    await expect(page.locator('[data-band-label]')).toHaveText('Healthy central adiposity');
    await page.locator('[data-units="us"]').click();
    await page.locator('[data-in="waist"]').fill('31.5');
    await page.locator('[data-in="height-ft"]').fill('5');
    await page.locator('[data-in="height-in"]').fill('10');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-value]')).toHaveText('0.45');
  });

  test('BMI: 64 kg at 160 cm is 25.0; invalid input is flagged', async ({ page }) => {
    await page.goto('tools/bmi-calculator/');
    await metric(page);
    await page.locator('[data-in="weight"]').fill('64');
    await page.locator('[data-in="height-cm"]').fill('160');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-value]')).toHaveText('25.0');
    await expect(page.locator('[data-band-label]')).toHaveText('Overweight (pre-obese)');
    await page.locator('[data-in="height-cm"]').fill('16');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-error]')).toContainText('Check your height');
    await expect(page.locator('[data-result]')).toBeHidden();
  });

  test('body fat needs an equation chosen, then matches the DoDI vector', async ({ page }) => {
    await page.goto('tools/body-fat-calculator/');
    await page.locator('[data-units="us"]').click();
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-error]')).toContainText('Choose one of the two equations');
    await page.getByLabel(/Women’s equation/).check();
    await expect(page.locator('[data-in="hip"]')).toBeVisible();
    await page.locator('[data-in="height-ft"]').fill('5');
    await page.locator('[data-in="height-in"]').fill('5');
    await page.locator('[data-in="neck"]').fill('13');
    await page.locator('[data-in="waist"]').fill('28');
    await page.locator('[data-in="hip"]').fill('38');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-value]')).toHaveText('25.9%');
    await page.locator('[data-in="neck"]').fill('40');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-error]')).not.toBeEmpty();
    await expect(page.locator('[data-result]')).toBeHidden();
  });
});

test.describe('cycle tracker', () => {
  test('sample shows cycles side by side, labelled, and nothing is sent', async ({ page }) => {
    const errors = watchConsole(page);
    const net = watchNetwork(page);
    await page.goto('tools/period-weight-tracker/');
    await page.getByRole('button', { name: 'Use sample data' }).click();
    await expect(page.locator('.cy-label')).toHaveText('Observed patterns, not a medical assessment.');
    await expect(page.locator('[data-overlay-legend] li')).toHaveCount(4);
    await expect(page.locator('[data-cycle-rows] tr').first()).toContainText('In progress');
    await expect(page.locator('[data-days-section]')).toBeAttached();
    expect(errors()).toEqual([]);
    expect(net.problems()).toEqual([]);
  });

  test('one cycle only shows; a weigh-in before the first start has no day; duplicate start ignored', async ({ page }) => {
    await page.goto('tools/period-weight-tracker/');
    await metric(page);
    const csv = 'date,weight_kg,period_start\n2026-02-25,77.77,\n2026-03-01,70,1\n2026-03-01,,yes\n2026-03-05,70.4,\n2026-03-29,,1\n';
    await page.locator('[data-import-file]').setInputFiles({ name: 'c.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await expect(page.locator('[data-import-facts]')).toContainText('3 weigh-ins and 2 period starts');
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(page.locator('[data-warnings]')).toContainText('one complete cycle');
    await expect(page.locator('[data-before-first]')).toContainText('1 weighed day comes before the first recorded period start');
    await expect(page.locator('[data-days-section]')).toBeHidden();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download CSV' }).click();
    const text = await readFile((await (await download).path())!, 'utf8');
    expect(text).toContain('2026-02-25,77.77,,\r\n');
    expect(text).toContain('2026-03-05,70.4,,5\r\n');
    await expectNoSecretsInStorage(page);
  });
});

test.describe('GLP-1 log', () => {
  test('logs a dose with its unit as typed, edits, deletes with undo, prints; nothing stored or sent', async ({ page }) => {
    const errors = watchConsole(page);
    const net = watchNetwork(page);
    await page.goto('tools/glp-1-injection-tracker/');
    await page.locator('[data-field="date"]').fill('2026-11-03');
    await page.locator('[data-field="medicine"]').fill('SECRETNOTE-7731');
    await page.locator('[data-field="dose"]').fill('0,25');
    await page.getByRole('button', { name: 'Add to log' }).click();
    await expect(page.locator('[data-form-error]')).toContainText('Choose the unit');
    await page.locator('[data-field="unit"]').selectOption('mg');
    await page.locator('[data-field="site"]').selectOption('Thigh, left');
    await page.getByRole('button', { name: 'Add to log' }).click();
    await expect(page.locator('[data-rows] tr')).toHaveCount(1);
    await expect(page.locator('[data-rows] tr').first()).toContainText('0.25 mg');

    await page.getByRole('button', { name: /^Edit the injection/ }).click();
    await page.locator('[data-field="dose"]').fill('0.5');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.locator('[data-rows] tr').first()).toContainText('0.5 mg');

    await page.getByRole('button', { name: /^Delete the injection/ }).click();
    await expect(page.locator('[data-rows] tr')).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('[data-rows] tr')).toHaveCount(1);

    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => document.documentElement.classList.add('is-printing-log'));
    await expect(page.locator('.gl-print-only').first()).toBeVisible();
    await page.emulateMedia({ media: 'screen' });

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download CSV' }).click();
    const text = await readFile((await (await download).path())!, 'utf8');
    expect(text.split('\r\n')[1]).toBe('2026-11-03,,SECRETNOTE-7731,0.5,mg,"Thigh, left",');

    await expectNoSecretsInStorage(page);
    expect(errors()).toEqual([]);
    expect(net.problems()).toEqual([]);
  });

  test('remember keeps the log across a reload; unticking deletes it', async ({ page }) => {
    await page.goto('tools/glp-1-injection-tracker/');
    await page.locator('[data-remember]').check();
    await page.locator('[data-field="date"]').fill('2026-11-03');
    await page.locator('[data-field="dose"]').fill('2.5');
    await page.locator('[data-field="unit"]').selectOption('mg');
    await page.getByRole('button', { name: 'Add to log' }).click();
    await expect(page.locator('[data-rows] tr')).toHaveCount(1);
    await page.waitForTimeout(200);
    await page.reload();
    await expect(page.locator('[data-rows] tr')).toHaveCount(1);
    await page.locator('[data-remember]').uncheck();
    await expect(page.locator('[data-status]')).toContainText('Nothing is kept');
    await page.reload();
    await expect(page.locator('[data-rows] tr')).toHaveCount(0);
    await expectNoSecretsInStorage(page);
  });
});

test('compare pages show facts with sources and a checked date', async ({ page }) => {
  for (const slug of ['formora-vs-remeasure', 'formora-vs-happy-scale', 'formora-vs-methreesixty']) {
    await page.goto(`compare/${slug}/`);
    await expect(page.locator('.updated')).toContainText('Checked Dec 20, 2026');
    await expect(page.locator('.compare__table tbody tr')).toHaveCount(14);
    await expect(page.locator('.compare__sources a').first()).toHaveAttribute('href', /apps\.apple\.com\/us\//);
    expect(await page.locator('img').count()).toBeLessThanOrEqual(1);
  }
});
