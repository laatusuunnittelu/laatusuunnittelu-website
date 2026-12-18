import { test, expect } from '@playwright/test';

const dialog = (page) => page.locator('dialog.lightbox');
const shown = (page) => dialog(page).locator('img');

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
});

test('tapping a photo opens it large with its caption', async ({ page }) => {
  await page.locator('#galleria a').first().click();
  await expect(dialog(page)).toBeVisible();
  await expect(shown(page)).toHaveAttribute('src', /pien-brewpub-helsinki-1-1600\.jpg$/);
  await expect(dialog(page)).toContainText('Pien Brewpub, Helsinki');
});

test('arrow keys and buttons move between photos', async ({ page }) => {
  await page.locator('#galleria a').first().click();
  await page.keyboard.press('ArrowRight');
  await expect(shown(page)).toHaveAttribute('src', /pien-brewpub-helsinki-2-1600/);
  await dialog(page).getByRole('button', { name: 'Seuraava' }).click();
  await expect(shown(page)).toHaveAttribute('src', /kierratyskeskus-vantaa-1-1600/);
  await dialog(page).getByRole('button', { name: 'Edellinen' }).click();
  await expect(shown(page)).toHaveAttribute('src', /pien-brewpub-helsinki-2-1600/);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft'); // wraps to the last photo
  await expect(shown(page)).toHaveAttribute('src', /kierratyskeskus-oulunkyla-3-1600/);
});

test('swiping left shows the next photo', async ({ page }) => {
  await page.locator('#galleria a').first().click();
  const box = await shown(page).boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, y, { steps: 5 });
  await page.mouse.up();
  await expect(shown(page)).toHaveAttribute('src', /pien-brewpub-helsinki-2-1600/);
});

test('Escape, close button and backdrop tap all close it; focus returns', async ({ page }) => {
  const first = page.locator('#galleria a').first();
  await first.click();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(first).toBeFocused();

  await first.click();
  await dialog(page).getByRole('button', { name: 'Sulje' }).click();
  await expect(dialog(page)).toBeHidden();

  await first.click();
  await page.mouse.click(5, 5); // backdrop corner
  await expect(dialog(page)).toBeHidden();
});

test('page does not scroll behind the open photo', async ({ page }) => {
  await page.locator('#galleria a').first().click();
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
});

test('large view shows the caption without a photo credit', async ({ page }) => {
  await page.locator('#galleria a').nth(2).click();
  await expect(dialog(page)).toContainText('Kierrätyskeskus, Vantaa');
  await expect(dialog(page).locator('.lightbox-caption span')).toHaveCount(0);
});
