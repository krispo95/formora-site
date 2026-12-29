import { expect, test } from '@playwright/test';
import { watchConsole, watchNetwork } from './helpers';

const PAGES = [
  'tools/',
  'tools/before-after-photo-maker/',
  'tools/body-measurement-comparison/',
  'tools/body-measurement-guide/',
  'tools/body-measurement-chart/',
  'tools/body-measurement-tracker/',
  'tools/progress-card-maker/',
  'tools/weight-trend-calculator/',
  'tools/body-progress-analyzer/',
  'tools/apple-health-data-analyzer/',
  'tools/period-weight-tracker/',
  'tools/glp-1-injection-tracker/',
  'tools/waist-to-hip-ratio-calculator/',
  'tools/waist-to-height-ratio-calculator/',
  'tools/body-fat-calculator/',
  'tools/bmi-calculator/',
  'guides/',
  'guides/weight-fluctuations-before-period/',
  'guides/weighing-and-menstrual-cycle/',
  'guides/glp-1-progress-tracking/',
  'compare/',
  'compare/formora-vs-remeasure/',
  'compare/formora-vs-happy-scale/',
  'compare/formora-vs-methreesixty/',
  'guides/weight-trend-vs-daily-weight/',
  'guides/weigh-more-at-night/',
  'guides/losing-inches-not-weight/',
  'guides/track-body-recomposition/',
  'guides/track-body-measurements-iphone/',
  'guides/export-apple-health-data/',
  'guides/measure-your-waist/',
  'guides/how-often-take-body-measurements/',
  'guides/printable-body-measurement-chart/',
  'guides/take-progress-photos/',
  'guides/compare-progress-pictures/',
];

for (const path of PAGES) {
  test(`${path} opens directly and is complete without JavaScript`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const response = await page.goto(`${baseURL}${path}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe(`https://krispo95.github.io/formora-site/${path}`);
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toBeTruthy();
    expect(await page.locator('meta[property="og:title"]').getAttribute('content')).toBeTruthy();
    // Substantial text is in the HTML, not drawn by script.
    expect((await page.locator('main').innerText()).length).toBeGreaterThan(400);
    await context.close();
  });

  test(`${path} has no errors and loads nothing from elsewhere`, async ({ page }) => {
    const errors = watchConsole(page);
    const net = watchNetwork(page);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(errors()).toEqual([]);
    expect(net.problems()).toEqual([]);
    // Nothing pushes the page sideways, and file pickers show only their
    // own button, never the browser's "Choose File / no file selected".
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    for (const box of await page.locator('input[type="file"]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))) {
      expect(box).toBeLessThanOrEqual(1);
    }
  });
}

test('the landing page loads, with Tools and Guides in its header in every language', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('h1')).toContainText('See your progress beyond the scale');
  const nav = page.locator('header .top__nav');
  await expect(nav.getByRole('link', { name: 'Tools', exact: true })).toBeVisible();
  await page.goto('?lang=ru');
  await expect(nav.getByRole('link', { name: 'Статьи (EN)', exact: true })).toBeVisible();
  await nav.getByRole('link', { name: 'Инструменты (EN)', exact: true }).click();
  await expect(page).toHaveURL(/\/tools\/$/);
  await expect(page.locator('h1')).toHaveText('Free body progress tools');
});

test('internal links all resolve', async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    // SVG links (the measurement guide's figure) have no string `href`, so resolve the attribute.
    const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => new URL(a.getAttribute('href')!, location.href).href));
    for (const href of hrefs) {
      if (!href.startsWith('http://127.0.0.1:4330/')) continue;
      const clean = href.split('#')[0]!;
      if (seen.has(clean)) continue;
      seen.add(clean);
      const r = await request.get(clean);
      expect(r.status(), clean).toBe(200);
    }
  }
});

test('the sitemap lists canonical URLs only', async ({ request }) => {
  const xml = await (await request.get('sitemap.xml')).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs.length).toBeGreaterThan(5);
  for (const loc of locs) expect(loc).toMatch(/^https:\/\/krispo95\.github\.io\/formora-site\/([a-z0-9-]+\/)*$/);
});
