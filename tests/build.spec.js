import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const build = (gallery, out, content) =>
  execFileSync('node', ['tools/build.mjs', '--gallery', gallery, '--out', out, ...(content ? ['--content', content] : [])], { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' });
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'));
const onePhoto = (dir) => {
  const g = path.join(dir, 'g.json');
  fs.writeFileSync(g, JSON.stringify([{ image: '/photos/pien-brewpub-helsinki-1.jpg', title: 'Pien Brewpub', place: 'Helsinki' }]));
  return g;
};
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

test('every page text in content/site.json is editable in Pages CMS', () => {
  const cfg = fs.readFileSync(path.join(ROOT, '.pages.yml'), 'utf8');
  expect(cfg).toMatch(/path: content\/site\.json/);
  for (const key of Object.keys(SITE)) expect(cfg, key).toMatch(new RegExp(`- name: ${key}\\b`));
  for (const key of ['lead', 'intro', 'services', 'gallery_title', 'contact_title', 'contact_text', 'phone', 'email', 'instagram', 'business_id', 'seo_title', 'seo_description'])
    expect(Object.keys(SITE)).toContain(key);
});

test('build fills the page texts from site.json, escaped, with working links', () => {
  const dir = tmp();
  const c = path.join(dir, 'site.json');
  fs.writeFileSync(c, JSON.stringify({ ...SITE, lead: 'Testi & <b>otsikko</b>', services: ['eka', 'toka'], phone: '+358 40 123 4567',
    email: 'testi@example.fi', instagram: '@testi', contact_text: 'Soita!', seo_title: 'Otsikko T' }));
  build(onePhoto(dir), path.join(dir, 'out'), c);
  const html = fs.readFileSync(path.join(dir, 'out/index.html'), 'utf8');
  expect(html).toContain('Testi &amp; &lt;b>otsikko&lt;/b>');
  expect(html).toMatch(/<li>eka<\/li>\s*<li>toka<\/li>/);
  expect(html).toContain('href="tel:+358401234567"');
  expect(html).toContain('>+358 40 123 4567<');
  expect(html).toContain('href="mailto:testi@example.fi"');
  expect(html).toContain('href="https://www.instagram.com/testi/"');
  expect(html).toContain('Soita!');
  expect(html).toContain('<title>Otsikko T</title>');
  expect(html).not.toContain('{{');
});

test('build stops with a clear message when a page text is missing', () => {
  const dir = tmp();
  const c = path.join(dir, 'site.json');
  fs.writeFileSync(c, JSON.stringify({ ...SITE, lead: ' ' }));
  expect(() => build(onePhoto(dir), path.join(dir, 'out'), c)).toThrow(/lead/);
});

test('card colours come from site.json; text colour adapts to light or dark backgrounds', () => {
  const dir = tmp();
  const c = path.join(dir, 'site.json');
  fs.writeFileSync(c, JSON.stringify({ ...SITE, card_color: '#123456', contact_color: '#FFFFFF' }));
  build(onePhoto(dir), path.join(dir, 'out'), c);
  const html = fs.readFileSync(path.join(dir, 'out/index.html'), 'utf8');
  expect(html).toContain('--card: #123456');
  expect(html).toContain('--contact: #ffffff');
  expect(html).toMatch(/class="hero[^"]*\bon-dark\b/);
  expect(html).toMatch(/id="yhteystiedot"[^>]*class="[^"]*\bon-light\b/);
  expect(html).toMatch(/id="yhteystiedot"[^>]*class="[^"]*\bheading-accent\b/); // dark blue heading stands out on white
});

test('default colours: mint card with dark text, dark contact card with light text', () => {
  expect(SITE.card_color).toBe('#bfe8d6');
  expect(SITE.contact_color).toBe('#121212');
  expect(SITE.card_color_custom ?? '').toBe('');
  expect(SITE.contact_color_custom ?? '').toBe('');
});

test('Pages CMS offers colour dropdowns (default first) plus an optional own-colour field', () => {
  const cfg = fs.readFileSync(path.join(ROOT, '.pages.yml'), 'utf8');
  for (const [key, def] of [['card_color', '#bfe8d6'], ['contact_color', '#121212']]) {
    const block = cfg.split(`- name: ${key}\n`)[1].split('- name:')[0];
    expect(block).toMatch(/type: select/);
    const first = block.match(/value: '(#[0-9a-f]{6})'/);
    expect(first[1]).toBe(def);
    expect((block.match(/value: '#[0-9a-f]{6}'/g) ?? []).length).toBeGreaterThanOrEqual(5);
    const own = cfg.split(`- name: ${key}_custom\n`)[1].split('- name:')[0];
    expect(own).toMatch(/type: string/);
    expect(own).toMatch(/pattern:/);
    expect(own).not.toMatch(/required: true/);
  }
});

test('an own colour overrides the dropdown; empty own colour uses the dropdown', () => {
  const dir = tmp();
  const c = path.join(dir, 'site.json');
  fs.writeFileSync(c, JSON.stringify({ ...SITE, card_color: '#bfe8d6', card_color_custom: '#FFCC00', contact_color: '#1f3a5f', contact_color_custom: '' }));
  build(onePhoto(dir), path.join(dir, 'out'), c);
  const html = fs.readFileSync(path.join(dir, 'out/index.html'), 'utf8');
  expect(html).toContain('--card: #ffcc00');
  expect(html).toContain('--contact: #1f3a5f');
});

test('build stops with a clear message on an invalid own colour', () => {
  const dir = tmp();
  const c = path.join(dir, 'site.json');
  fs.writeFileSync(c, JSON.stringify({ ...SITE, contact_color_custom: 'sininen' }));
  expect(() => build(onePhoto(dir), path.join(dir, 'out'), c)).toThrow(/contact_color_custom/);
});

test('build stops with a clear message on an invalid colour', () => {
  const dir = tmp();
  const c = path.join(dir, 'site.json');
  fs.writeFileSync(c, JSON.stringify({ ...SITE, card_color: 'punainen' }));
  expect(() => build(onePhoto(dir), path.join(dir, 'out'), c)).toThrow(/card_color/);
});

test('Pages CMS labels and messages containing " #" are quoted (YAML would cut them off as comments)', () => {
  const cfg = fs.readFileSync(path.join(ROOT, '.pages.yml'), 'utf8');
  const bad = cfg.split('\n').filter((l) => /^\s*(label|message):/.test(l) && / #/.test(l) && !/:\s*['"]/.test(l));
  expect(bad).toEqual([]);
});

// --- review findings 2026-12-18 (bin/review, gemini-4-neon-high) ---
const buildWith = (overrides, gallery) => {
  const dir = tmp();
  const c = path.join(dir, 'site.json');
  const site = { ...SITE, ...overrides };
  for (const [k, v] of Object.entries(overrides)) if (v === undefined) delete site[k];
  fs.writeFileSync(c, JSON.stringify(site));
  let g = onePhoto(dir);
  if (gallery) { g = path.join(dir, 'g2.json'); fs.writeFileSync(g, JSON.stringify(gallery)); }
  build(g, path.join(dir, 'out'), c);
  return fs.readFileSync(path.join(dir, 'out/index.html'), 'utf8');
};

test('captions with $-patterns or {{…}} are inserted literally', () => {
  const html = buildWith({}, [{ image: '/photos/pien-brewpub-helsinki-1.jpg', title: "A $' $& B {{services}}", place: 'Helsinki' }]);
  expect(html).toContain("alt=\"A $' $&amp; B {{services}}, Helsinki\"");
  expect(html.match(/<\/html>/g)).toHaveLength(1);
});

for (const [phone, ok] of [['soita', false], ['+358 44 567 4986 (9-17)', false], ['044-567 4986', true]]) {
  test(`phone "${phone}" is ${ok ? 'accepted' : 'rejected'}`, () => {
    if (ok) expect(buildWith({ phone })).toContain('href="tel:0445674986"');
    else expect(() => buildWith({ phone })).toThrow(/phone/);
  });
}

for (const [ig, want] of [['https://www.instagram.com/laatusuunnittelu/?igsh=abc', 'laatusuunnittelu'], ['instagram.com/lasu.design', 'lasu.design'], ['@lasu_1', 'lasu_1']]) {
  test(`instagram "${ig}" becomes /${want}/`, () => {
    expect(buildWith({ instagram: ig })).toContain(`href="https://www.instagram.com/${want}/"`);
  });
}
for (const ig of ['@', 'https://www.instagram.com/', 'ei käyttäjä']) {
  test(`instagram "${ig}" is rejected`, () => expect(() => buildWith({ instagram: ig })).toThrow(/instagram/));
}

test('email: a pasted "mailto:" is dropped; an invalid address is rejected', () => {
  expect(buildWith({ email: 'mailto:testi@example.fi' })).toContain('href="mailto:testi@example.fi"');
  expect(() => buildWith({ email: 'ei sähköposti' })).toThrow(/email/);
});

for (const key of ['services', 'instagram', 'phone', 'card_color']) {
  test(`a missing "${key}" key stops the build`, () => expect(() => buildWith({ [key]: undefined })).toThrow(new RegExp(key)));
}

test('text tone picks whichever of white or ink contrasts more (olive preset → white text)', () => {
  expect(buildWith({ card_color: '#6b7a4f' })).toMatch(/class="hero on-dark"/);
});

test('contact heading uses the card colour only when it contrasts enough with the contact card', () => {
  expect(buildWith({})).toMatch(/id="yhteystiedot" class="[^"]*\bheading-accent\b/);
  expect(buildWith({ card_color: '#808080', contact_color: '#6b7a4f' })).toMatch(/id="yhteystiedot" class="[^"]*\bheading-plain\b/);
});

test('image sizes hint matches the grid (2 columns, 4 from 900px)', () => {
  expect(buildWith({})).toContain('sizes="(min-width: 900px) 23vw, 46vw"');
});

test('a photo credit shows on its own line under the caption', () => {
  const css = fs.readFileSync(path.join(ROOT, 'site/css/style.css'), 'utf8');
  expect(css).toMatch(/\.gallery figcaption span\s*\{[^}]*display:\s*block/);
});

test('a long email address does not make the phone page scroll sideways', async ({ page }) => {
  const dir = tmp();
  const c = path.join(dir, 'site.json');
  fs.writeFileSync(c, JSON.stringify({ ...SITE, email: 'etunimi.sukunimi.pitka@laatusuunnittelu.fi' }));
  build(onePhoto(dir), path.join(dir, 'out'), c);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('file://' + path.join(dir, 'out/index.html'));
  const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(sw).toBeLessThanOrEqual(iw);
});
