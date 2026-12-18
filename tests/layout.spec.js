import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const WIDTHS = [360, 390, 768, 1280];
const SERVICES = ['muotoilu', 'tila- ja sisustussuunnittelu', 'kiinto- ja irtokalustesuunnittelu', 'sisustustoteutukset', 'huonekalujen valmistus', '3D-mallinnus ja visualisoinnit'];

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
      expect(h.height).toBeLessThan(90);
    });

    test('service names stay inside their cells', async ({ page }) => {
      const overflow = await page.$$eval('.services li', (els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
      expect(overflow).toEqual([]);
    });
  });
}

test('content: services, contact links, images', async ({ page }) => {
  const failed = [];
  page.on('response', (r) => r.url().startsWith('http://127.0.0.1') && r.status() >= 400 && failed.push(r.url()));
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fi');
  await expect(page.locator('.services li')).toHaveText(SERVICES);
  await expect(page.locator('#yhteystiedot a[href="tel:+358445674986"]')).toBeVisible();
  await expect(page.locator('a[href="mailto:lassi@laatusuunnittelu.fi"]')).toBeVisible();
  await expect(page.locator(`#yhteystiedot a[href="https://www.instagram.com/laatusuunnittelu/"]`)).toBeVisible();
  await expect(page.getByText('2882669-9')).toBeVisible();
  await expect(page.locator('#galleria a')).toHaveCount(21);
  await expect(page.getByText('Kuva Emmi K.')).toHaveCount(0);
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

for (const width of [390, 1280]) {
  test(`${width}px: wordmark big in the mint card, figure very faint behind it`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    const card = page.locator('.hero');
    await expect(card).toHaveCSS('background-color', 'rgb(191, 232, 214)');
    const c = await card.boundingBox();
    const wm = await page.locator('.hero .wordmark').boundingBox();
    const art = await page.locator('.hero .hero-bg').boundingBox();
    expect(Math.abs(wm.x + wm.width / 2 - (c.x + c.width / 2))).toBeLessThan(4);   // centred in the card
    expect(wm.width).toBeGreaterThan(Math.min(280, c.width * 0.6));                 // big
    expect(wm.y).toBeGreaterThan(c.y); expect(wm.y + wm.height).toBeLessThan(c.y + c.height); // inside the card
    expect(art.y).toBeLessThan(wm.y + wm.height); expect(art.y + art.height).toBeGreaterThan(wm.y); // behind the logo
    const op = await page.locator('.hero .hero-bg').evaluate((e) => parseFloat(getComputedStyle(e).opacity));
    expect(op).toBeLessThan(0.1);
    await expect(page.locator('.hero .hero-bg')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.hero h2, .hero p').first()).toBeVisible();
    await expect(card).toContainText('Kahviloista toimistoihin.');
  });
}

for (const [width, cols] of [[390, 2], [1280, 4]]) {
  test(`${width}px: gallery is a grid of ${cols} columns of square photos`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    const n = await page.locator('.gallery').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);
    expect(n).toBe(cols);
    const box = await page.locator('.gallery img').first().boundingBox();
    expect(Math.abs(box.width - box.height)).toBeLessThan(2);
    const [sw, cw] = await page.locator('.gallery').evaluate((e) => [e.scrollWidth, e.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw);
  });
}

test('header has only the "Ota yhteyttä" button, no text links', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('header a')).toHaveCount(1);
  await expect(page.locator('header a')).toHaveText('Ota yhteyttä');
  await expect(page.locator('header a')).toHaveAttribute('href', '#yhteystiedot');
});

test('contact block greets and invites', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#yhteystiedot-otsikko')).toHaveText('Moi!');
  await expect(page.locator('#yhteystiedot')).toContainText('Kerro ideastasi, niin suunnitellaan lisää.');
  await expect(page.locator('#yhteystiedot img')).toHaveCount(0);
});

test('default look: mint card has dark text, contact card is dark with light text', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.hero .lead')).toHaveCSS('color', 'rgb(18, 18, 18)');
  await expect(page.locator('#yhteystiedot')).toHaveCSS('background-color', 'rgb(18, 18, 18)');
  await expect(page.locator('#yhteystiedot .contact-links a').first()).toHaveCSS('color', 'rgb(255, 255, 255)');
});
