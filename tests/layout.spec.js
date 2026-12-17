import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const WIDTHS = [360, 390, 768, 1280];
const SERVICES = ['muotoilu', 'tila- ja sisustussuunnittelu', 'kiinto- ja irtokalustesuunnittelu', 'sisustustoteutukset', 'arkkitehtuuripienoismallit', '3D-mallinnus ja visualisoinnit'];

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('./');
    });

    test('no horizontal scroll', async ({ page }) => {
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      expect(sw).toBeLessThanOrEqual(iw);
    });

    test('every link and button is at least 44×44', async ({ page }) => {
      const small = await page.$$eval('a, button', (els) =>
        els.filter((e) => e.checkVisibility()).map((e) => [e.textContent.trim() || e.getAttribute('aria-label'), e.getBoundingClientRect()])
          .filter(([, r]) => r.width < 44 || r.height < 44).map(([t, r]) => `${t} ${Math.round(r.width)}×${Math.round(r.height)}`));
      expect(small).toEqual([]);
    });

    test('body text is at least 16px', async ({ page }) => {
      const tooSmall = await page.$$eval('p, li, address, dd, dt', (els) =>
        els.filter((e) => e.checkVisibility()).map((e) => [e.textContent.trim().slice(0, 30), parseFloat(getComputedStyle(e).fontSize)]).filter(([, s]) => s < 16));
      expect(tooSmall).toEqual([]);
    });

    test('header fits on one line', async ({ page }) => {
      const h = await page.locator('header').boundingBox();
      expect(h.height).toBeLessThan(110);
    });

    test('service names stay inside their cells', async ({ page }) => {
      const overflow = await page.$$eval('#palvelut li', (els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
      expect(overflow).toEqual([]);
    });
  });
}

test('content: services, contact links, images', async ({ page }) => {
  const failed = [];
  page.on('response', (r) => r.url().startsWith('http://127.0.0.1') && r.status() >= 400 && failed.push(r.url()));
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fi');
  await expect(page.locator('#palvelut li')).toHaveText(SERVICES);
  await expect(page.locator('a[href="tel:+358445674986"]')).toBeVisible();
  await expect(page.locator('a[href="mailto:lassi@laatusuunnittelu.fi"]')).toBeVisible();
  await expect(page.locator('a[href="https://www.instagram.com/laatusuunnittelu/"]')).toBeVisible();
  await expect(page.getByText('2882669-9')).toBeVisible();
  await expect(page.locator('#galleria a')).toHaveCount(8);
  for (const img of await page.locator('img').all()) {
    const alt = await img.getAttribute('alt');
    expect(alt !== null && (alt.length > 0 || (await img.getAttribute('aria-hidden')) === 'true')).toBe(true);
  }
  await page.locator('#galleria').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(failed).toEqual([]);
});

test('all local asset URLs are relative (works under a subpath)', () => {
  const files = ['site/index.html', 'site/css/style.css'].map((f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).join('\n');
  const absolute = [...files.matchAll(/(?:src|href|srcset)="(\/[^"]*)"|url\((\/[^)]*)\)/g)].map((m) => m[1] || m[2]);
  expect(absolute).toEqual([]);
});

test('illustration sits above the heading on phones and beside it on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./');
  let art = await page.locator('.hero-art img').boundingBox();
  let h1 = await page.locator('.hero h1').boundingBox();
  expect(art.y + art.height).toBeLessThanOrEqual(h1.y);
  await page.setViewportSize({ width: 1280, height: 800 });
  art = await page.locator('.hero-art img').boundingBox();
  h1 = await page.locator('.hero h1').boundingBox();
  expect(art.x).toBeGreaterThan(h1.x + h1.width);
});
