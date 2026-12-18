import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const img = (p) => new URL(`../site/img/${p}`, import.meta.url);
const GALLERY = JSON.parse(fs.readFileSync(new URL('../assets/photos/gallery.json', import.meta.url), 'utf8'));
const dist = (p) => new URL(`../dist/img/${p}`, import.meta.url);

test('logos are traced to cropped SVGs', () => {
  for (const name of ['logo.svg', 'hahmo.svg', 'favicon.svg']) {
    const svg = fs.readFileSync(img(name), 'utf8');
    expect(svg, name).toMatch(/viewBox="0 0 \d+(\.\d+)? \d+(\.\d+)?"/);
    expect(svg, name).toContain('<path');
  }
  expect(fs.existsSync(img('favicon.png'))).toBe(true);
});

test('stray specks are removed from the illustration', () => {
  const svg = fs.readFileSync(img('hahmo.svg'), 'utf8');
  // viewBox must be cropped to the drawing: the speck at the very bottom of the source (y≈1750 of 1772) would keep it tall
  const [, , w, h] = svg.match(/viewBox="([\d. ]+)"/)[1].split(' ').map(Number);
  expect(h / w).toBeLessThan(1.25);
});

test('every photo in gallery.json has web sizes in two formats', () => {
  expect(GALLERY.length).toBe(21);
  for (const { image } of GALLERY) for (const s of [600, 1600]) for (const f of ['webp', 'jpg']) {
    const name = image.replace('/photos/', '').replace(/\.jpg$/, `-${s}.${f}`);
    expect(fs.existsSync(dist(`gallery/${name}`)), name).toBe(true);
  }
});
