import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const build = (gallery, out) =>
  execFileSync('node', ['tools/build.mjs', '--gallery', gallery, '--out', out], { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' });
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lasu-build-'));

test.describe.configure({ mode: 'serial' });
test.skip(({ browserName }) => browserName !== 'chromium', 'node-only tests run once');

test('gallery.json uses the Pages CMS media path for every photo', () => {
  const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/photos/gallery.json'), 'utf8'));
  const cfg = fs.readFileSync(path.join(ROOT, '.pages.yml'), 'utf8');
  expect(cfg).toMatch(/input: assets\/photos/);
  expect(cfg).toMatch(/output: \/photos/);
  expect(cfg).toMatch(/path: assets\/photos\/gallery\.json/);
  for (const it of items) {
    expect(it.image).toMatch(/^\/photos\/[^/]+\.(jpe?g|png|webp)$/i);
    expect(fs.existsSync(path.join(ROOT, 'assets', it.image)), it.image).toBe(true);
    expect(it.title?.trim()).toBeTruthy();
  }
});

test('build writes the site with the gallery into the output folder', () => {
  const dir = tmp();
  const g = path.join(dir, 'g.json');
  fs.writeFileSync(g, JSON.stringify([{ image: '/photos/pien-brewpub-helsinki-1.jpg', title: 'Pien Brewpub', place: 'Helsinki' }]));
  build(g, path.join(dir, 'out'));
  const html = fs.readFileSync(path.join(dir, 'out/index.html'), 'utf8');
  expect(html).toContain('alt="Pien Brewpub, Helsinki"');
  expect(fs.existsSync(path.join(dir, 'out/img/gallery/pien-brewpub-helsinki-1-600.webp'))).toBe(true);
  expect(fs.existsSync(path.join(dir, 'out/css/style.css'))).toBe(true);
});

test('build stops with a clear message when a photo file is missing', () => {
  const dir = tmp();
  const g = path.join(dir, 'g.json');
  fs.writeFileSync(g, JSON.stringify([{ image: '/photos/ei-ole.jpg', title: 'X' }]));
  expect(() => build(g, path.join(dir, 'out'))).toThrow(/ei-ole\.jpg/);
});

test('build stops with a clear message when a caption is missing', () => {
  const dir = tmp();
  const g = path.join(dir, 'g.json');
  fs.writeFileSync(g, JSON.stringify([{ image: '/photos/pien-brewpub-helsinki-1.jpg', title: '' }]));
  expect(() => build(g, path.join(dir, 'out'))).toThrow(/otsikko|title/i);
});

test('build stops with a clear message when gallery.json is not valid JSON', () => {
  const dir = tmp();
  const g = path.join(dir, 'g.json');
  fs.writeFileSync(g, '[{ "image": "/photos/a.jpg", }');
  expect(() => build(g, path.join(dir, 'out'))).toThrow(/gallery\.json|JSON/);
});
