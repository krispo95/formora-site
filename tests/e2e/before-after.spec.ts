import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { expectNoSecretsInStorage, pngSize, watchConsole, watchNetwork } from './helpers';

const FIXTURES = path.resolve('tests/fixtures');

async function addPhotos(page: Page) {
  await page.locator('input[data-file="0"]').setInputFiles(path.join(FIXTURES, 'SECRET-PHOTO-9f3k.jpg'));
  await page.locator('input[data-file="1"]').setInputFiles(path.join(FIXTURES, 'second-photo.png'));
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeEnabled();
}

/** Samples pixels of a PNG by drawing it in the page. */
async function samplePixels(page: Page, bytes: Buffer, points: [number, number][]): Promise<number[][]> {
  return page.evaluate(async ({ b64, points }) => {
    // Built in place: the page's CSP rightly refuses even a data: fetch.
    const raw = atob(b64);
    const buf = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
    const blob = new Blob([buf], { type: 'image/png' });
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    return points.map(([x, y]) => [...ctx.getImageData(x, y, 1, 1).data]);
  }, { b64: bytes.toString('base64'), points });
}

test.beforeEach(async ({ page }) => {
  await page.goto('tools/before-after-photo-maker/');
});

test('exports two real photos upright, at the chosen size, without metadata', async ({ page }) => {
  const errors = watchConsole(page);
  const net = watchNetwork(page);
  await addPhotos(page);
  await page.locator('[data-note="0"]').fill('SECRETNOTE-7731');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PNG' }).click()]);
  expect(download.suggestedFilename()).toBe('before-after-1080x1350.png');
  const bytes = await readFile((await download.path())!);
  expect(pngSize(bytes)).toEqual({ width: 1080, height: 1350 });
  const latin = bytes.toString('latin1');
  for (const marker of ['eXIf', 'SECRETCAM', 'Exif', 'tEXt', 'iTXt']) expect(latin).not.toContain(marker);

  // The first photo is stored sideways with EXIF orientation 6; upright it
  // is red on top and blue below. Sample the middle column of panel one.
  const [top, bottom] = await samplePixels(page, bytes, [[290, 160], [290, 1000]]);
  expect(top![0]).toBeGreaterThan(150); expect(top![2]).toBeLessThan(100);
  expect(bottom![2]).toBeGreaterThan(150); expect(bottom![0]).toBeLessThan(100);

  await expectNoSecretsInStorage(page);
  expect(net.problems()).toEqual([]);
  expect(errors()).toEqual([]);
});

test('each size exports at its exact dimensions, stacked too', async ({ page }) => {
  await addPhotos(page);
  await page.getByRole('button', { name: 'Stacked' }).click();
  for (const [id, w, h] of [['1080x1080', 1080, 1080], ['1080x1920', 1080, 1920]] as const) {
    await page.locator('[data-format]').selectOption(id);
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PNG' }).click()]);
    expect(pngSize(await readFile((await download.path())!))).toEqual({ width: w, height: h });
  }
  const [jpeg] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download JPEG' }).click()]);
  const jb = await readFile((await jpeg.path())!);
  expect(jb[0]).toBe(0xff); expect(jb[1]).toBe(0xd8);
  expect(jb.toString('latin1')).not.toContain('SECRETCAM');
});

test('refuses a file that is not a photo, with a message', async ({ page }) => {
  await page.locator('input[data-file="0"]').setInputFiles(path.join(FIXTURES, 'not-a-photo.jpg'));
  await expect(page.locator('[data-error]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled();
});

test('swap, slider view and start over', async ({ page }) => {
  await addPhotos(page);
  await page.getByRole('button', { name: 'Swap photos' }).click();
  await expect(page.locator('[data-slot="0"] [data-slot-status]')).toHaveText('second-photo.png');
  await page.getByRole('button', { name: 'Slider' }).click();
  await expect(page.locator('[data-slider]')).toBeVisible();
  // The slider cannot be saved as a still, so the image that will be is shown under it.
  await expect(page.locator('[data-preview]')).toBeVisible();
  await expect(page.locator('[data-saved-label]')).toHaveText('Saved as: side by side');
  await page.getByRole('radio', { name: 'Night' }).check();
  await expect.poll(() => page.locator('[data-preview]').evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(4, 4, 1, 1).data])).toEqual([18, 13, 36, 255]);
  await page.locator('[data-slider-range]').fill('20');
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled();
  await expect(page.locator('[data-slot="0"] [data-slot-status]')).toHaveText('Drop a photo here, or');
});

test('sample photos are marked as samples', async ({ page }) => {
  await page.getByRole('button', { name: 'Use sample photos' }).click();
  await expect(page.locator('[data-sample-badge]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeEnabled();
});

test('the position controls work from the keyboard', async ({ page }) => {
  await addPhotos(page);
  const zoom = page.locator('[data-adjust="zoom"][data-index="0"]');
  await zoom.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  expect(Number(await zoom.inputValue())).toBeGreaterThan(1);
});
