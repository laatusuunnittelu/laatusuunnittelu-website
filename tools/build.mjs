// Builds the publishable site into dist/:
//  1. copies site/ (page, styles, script, logos)
//  2. makes web-sized gallery images (600px + 1600px, WebP + JPEG) from assets/photos/
//  3. writes the gallery markup into dist/index.html, in the order of assets/photos/gallery.json
// gallery.json is edited by Lasu in Pages CMS (see .pages.yml). The build checks it and stops with
// a clear message on mistakes, so a broken edit never replaces the live site.
// Usage: npm run build   (options for tests: --gallery <file> --out <dir>)
import sharp from 'sharp';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const ROOT = new URL('..', import.meta.url).pathname;
const { values: args } = parseArgs({ options: { gallery: { type: 'string' }, out: { type: 'string' } } });
const GALLERY = path.resolve(args.gallery ?? path.join(ROOT, 'assets/photos/gallery.json'));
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
await fs.writeFile(indexFile, html.replace(marked, `$1\n${figures.join('\n')}$2`));
console.log(`✓ ${figures.length} photos → ${path.relative(ROOT, OUT) || OUT}`);
