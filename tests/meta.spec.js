import { test, expect } from '@playwright/test';

test('share preview, favicon and theme colour are set', async ({ page, request }) => {
  await page.goto('./');
  const meta = (sel) => page.locator(sel).first().getAttribute('content');
  expect(await meta('meta[property="og:title"]')).toBeTruthy();
  expect(await meta('meta[property="og:description"]')).toBeTruthy();
  expect(await meta('meta[property="og:image"]')).toBe('https://laatusuunnittelu.fi/img/og.jpg');
  expect(await meta('meta[name="theme-color"]')).toBe('#ffffff');
  for (const href of await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').evaluateAll((l) => l.map((e) => e.getAttribute('href')))) {
    expect((await request.get(href)).ok(), href).toBe(true);
  }
  await expect(page.locator('link[rel~="icon"]')).not.toHaveCount(0);
});
