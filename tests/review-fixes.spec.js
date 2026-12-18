import { test, expect } from '@playwright/test';

test('a slightly diagonal touch swipe still changes the photo', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP touch input is chromium-only');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.locator('#galleria a').first().click();
  const cdp = await page.context().newCDPSession(page);
  const pts = [[300, 400], [290, 412], [230, 440], [120, 470]]; // first move leans vertical, overall a left swipe
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] });
  for (const [x, y] of pts.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('dialog.lightbox img')).toHaveAttribute('src', /pien-brewpub-2-1600/);
});

test('keyboard focus ring is visible on the dark lightbox', async ({ page, browserName }) => {
  await page.goto('./');
  await page.locator('#galleria a').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('dialog.lightbox')).toBeVisible();
  // Safari only Tabs to buttons with Option+Tab (its default setting)
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  const color = await page.evaluate(() => getComputedStyle(document.activeElement).outlineColor);
  expect(color).toBe('rgb(255, 255, 255)');
});

for (const id of ['galleria', 'yhteystiedot']) {
  test(`nav link to ${id} leaves the section title visible below the sticky header`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('./');
    await page.locator(`header a[href="#${id}"]`).click();
    await page.waitForTimeout(800); // smooth scroll
    const headerBottom = (await page.locator('header').boundingBox()).height;
    const titleTop = await page.locator(`#${id}-otsikko`).evaluate((e) => e.getBoundingClientRect().top);
    expect(titleTop).toBeGreaterThanOrEqual(headerBottom - 1);
  });
}
