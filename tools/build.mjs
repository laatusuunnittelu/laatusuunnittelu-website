// Builds the publishable site into dist/:
//  1. copies site/ (page, styles, script, logos)
//  2. makes web-sized gallery images (600px + 1600px, WebP + JPEG) from assets/photos/
//  3. writes the gallery markup into dist/index.html, in the order of assets/photos/gallery.json
//  4. fills the page texts ({{key}} in site/index.html) from content/site.json
// Both JSON files are edited by Lasu in Pages CMS (see .pages.yml). The build checks them and stops with
// a clear message on mistakes, so a broken edit never replaces the live site.
// Usage: npm run build   (options for tests: --gallery <file> --content <file> --out <dir>)
import sharp from 'sharp';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const ROOT = new URL('..', import.meta.url).pathname;
const { values: args } = parseArgs({ options: { gallery: { type: 'string' }, content: { type: 'string' }, out: { type: 'string' } } });
const GALLERY = path.resolve(args.gallery ?? path.join(ROOT, 'assets/photos/gallery.json'));
const CONTENT = path.resolve(args.content ?? path.join(ROOT, 'content/site.json'));
const OUT = path.resolve(args.out ?? path.join(ROOT, 'dist'));
const PHOTOS = path.join(ROOT, 'assets/photos');
const MEDIA_PREFIX = '/photos/'; // = media.output in .pages.yml
const SIZES = [600, 1600];

const fail = (msg) => { console.error(`\n✗ Galleria: ${msg}\n`); process.exit(1); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// --- read and check gallery.json ---
let items;
try {
  items = JSON.parse(await fs.readFile(GALLERY, 'utf8'));
} catch (e) {
  fail(`gallery.json is not valid JSON (${e.message})`);
}
if (!Array.isArray(items) || items.length === 0) fail('gallery.json must be a non-empty list of photos');
items.forEach((it, i) => {
  const n = `kuva ${i + 1}`;
  if (!it?.title?.trim()) fail(`${n}: otsikko (title) puuttuu`);
  if (typeof it.image !== 'string' || !it.image.startsWith(MEDIA_PREFIX)) fail(`${n} (${it.title}): kuva puuttuu tai polku on väärä: ${it.image}`);
  const file = path.join(PHOTOS, it.image.slice(MEDIA_PREFIX.length));
  if (!existsSync(file)) fail(`${n} (${it.title}): kuvatiedostoa ei löydy: ${it.image}`);
  it.file = file;
});

// --- read and check content/site.json (page texts) ---
const failText = (msg) => { console.error(`\n✗ Sivuston tekstit: ${msg}\n`); process.exit(1); };
let site;
try {
  site = JSON.parse(await fs.readFile(CONTENT, 'utf8'));
} catch (e) {
  failText(`site.json is not valid JSON (${e.message})`);
}
const OPTIONAL = new Set(['card_color_custom', 'contact_color_custom']);
for (const [key, value] of Object.entries(site)) {
  if (OPTIONAL.has(key)) continue;
  const empty = Array.isArray(value) ? !value.some((v) => String(v ?? '').trim()) : !String(value ?? '').trim();
  if (empty) failText(`${key} puuttuu (tyhjä)`);
}
// Colours: #rgb or #rrggbb. Text on top is light or dark depending on the background's brightness.
// An own colour (…_custom), if filled in, overrides the dropdown choice.
const tone = (key) => {
  const own = String(site[`${key}_custom`] ?? '').trim();
  if (own) {
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(own)) failText(`${key}_custom: väri pitää antaa muodossa #rrggbb (esim. #ffcc00), nyt "${own}"`);
    site[key] = own;
  }
  let c = String(site[key] ?? '').trim().toLowerCase();
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(c)) failText(`${key}: väri pitää antaa muodossa #rrggbb (esim. #bfe8d6), nyt "${site[key]}"`);
  if (c.length === 4) c = '#' + [...c.slice(1)].map((h) => h + h).join('');
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  site[key] = c;
  return lum > 0.18 ? 'on-light' : 'on-dark'; // ≈ the point where black and white text have equal contrast
};
const cardTone = tone('card_color');
const contactTone = tone('contact_color');
const texts = Object.fromEntries(Object.entries(site).filter(([, v]) => !Array.isArray(v)).map(([k, v]) => [k, esc(String(v).trim())]));
const services = (site.services ?? []).map((s) => String(s ?? '').trim()).filter(Boolean);
texts.services = services.map((s) => `<li>${esc(s)}</li>`).join('\n      ');
texts.card_tone = cardTone;
texts.contact_tone = contactTone;
texts.phone_href = `tel:${String(site.phone ?? '').replace(/[^\d+]/g, '')}`;
const ig = String(site.instagram ?? '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/\/+$/, '');
texts.instagram_url = `https://www.instagram.com/${encodeURIComponent(ig)}/`;

// --- copy the static site ---
await fs.rm(OUT, { recursive: true, force: true });
await fs.cp(path.join(ROOT, 'site'), OUT, { recursive: true });
const galleryDir = path.join(OUT, 'img/gallery');
await fs.mkdir(galleryDir, { recursive: true });

// --- images + markup ---
const used = new Set();
const figures = [];
for (const { file, title, place, credit } of items) {
  let base = path.basename(file).replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  while (used.has(base)) base += '-b'; // same photo used twice
  used.add(base);
  const src = sharp(file).rotate(); // apply phone camera orientation
  const { width, height, orientation } = await src.metadata();
  const [w0, h0] = orientation >= 5 ? [height, width] : [width, height];
  for (const w of SIZES) {
    const img = src.clone().resize({ width: Math.min(w, w0), withoutEnlargement: true });
    await img.clone().webp({ quality: 78 }).toFile(path.join(galleryDir, `${base}-${w}.webp`));
    await img.clone().jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(galleryDir, `${base}-${w}.jpg`));
  }
  const alt = [title.trim(), place?.trim()].filter(Boolean).join(', ');
  const cr = credit?.trim();
  figures.push(
    `        <figure><a href="img/gallery/${base}-1600.jpg"${cr ? ` data-credit="${esc(cr)}"` : ''}><picture>` +
      `<source type="image/webp" srcset="img/gallery/${base}-600.webp 600w, img/gallery/${base}-1600.webp 1600w" sizes="(min-width: 768px) 22vw, 62vw">` +
      `<img src="img/gallery/${base}-600.jpg" alt="${esc(alt)}" width="${w0}" height="${h0}" loading="lazy" decoding="async"></picture></a>` +
      `<figcaption>${esc(alt)}${cr ? `<span>${esc(cr)}</span>` : ''}</figcaption></figure>`,
  );
}

const indexFile = path.join(OUT, 'index.html');
const html = await fs.readFile(indexFile, 'utf8');
const marked = /(<!-- gallery:start[^>]*-->)[\s\S]*?(\s*<!-- gallery:end -->)/;
if (!marked.test(html)) fail('site/index.html is missing the <!-- gallery:start --> / <!-- gallery:end --> markers');
let page = html.replace(marked, `$1\n${figures.join('\n')}$2`);
const missing = new Set();
page = page.replace(/\{\{(\w+)\}\}/g, (m, key) => (key in texts ? texts[key] : (missing.add(key), m)));
if (missing.size) failText(`site.json is missing: ${[...missing].join(', ')}`);
await fs.writeFile(indexFile, page);
console.log(`✓ ${figures.length} photos → ${path.relative(ROOT, OUT) || OUT}`);
