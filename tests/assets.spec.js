import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const img = (p) => new URL(`../site/img/${p}`, import.meta.url);
export const PROJECTS = ['pien-brewpub', 'sofia-kahvila', 'kierratyskeskus', 'lemontree-office'];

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

test('gallery images exist in two sizes and two formats', () => {
  for (const p of PROJECTS) for (const n of [1, 2]) for (const s of [800, 1600]) for (const f of ['webp', 'jpg'])
    expect(fs.existsSync(img(`gallery/${p}-${n}-${s}.${f}`)), `${p}-${n}-${s}.${f}`).toBe(true);
});
