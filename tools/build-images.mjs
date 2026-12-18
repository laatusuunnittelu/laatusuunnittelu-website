// Builds the gallery from assets/photos/gallery.json:
//  1. web-sized images (600px and 1600px wide, WebP + JPEG) in site/img/gallery/
//  2. the gallery markup in site/index.html, between <!-- gallery:start --> and <!-- gallery:end -->
// To add, remove or reorder photos: put the original in assets/photos/, edit gallery.json, run `npm run images`.
import sharp from 'sharp';
import fs from 'node:fs/promises';

const PHOTOS = new URL('../assets/photos/', import.meta.url).pathname;
const OUT = new URL('../site/img/gallery/', import.meta.url).pathname;
const INDEX = new URL('../site/index.html', import.meta.url).pathname;
const SIZES = [600, 1600];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const gallery = JSON.parse(await fs.readFile(`${PHOTOS}gallery.json`, 'utf8'));

await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(OUT, { recursive: true });

const figures = [];
for (const { file, title, place, credit } of gallery) {
  const base = file.replace(/\.jpg$/i, '');
  const src = sharp(`${PHOTOS}${file}`).rotate();
  const { width, height } = await src.metadata();
  for (const w of SIZES) {
    const img = src.clone().resize({ width: Math.min(w, width), withoutEnlargement: true });
    await img.clone().webp({ quality: 78 }).toFile(`${OUT}${base}-${w}.webp`);
    await img.clone().jpeg({ quality: 80, mozjpeg: true }).toFile(`${OUT}${base}-${w}.jpg`);
  }
  const alt = [title, place].filter(Boolean).join(', ');
  const caption = `${esc(alt)}${credit ? `<span>${esc(credit)}</span>` : ''}`;
  figures.push(
    `        <figure><a href="img/gallery/${base}-1600.jpg"${credit ? ` data-credit="${esc(credit)}"` : ''}><picture>` +
      `<source type="image/webp" srcset="img/gallery/${base}-600.webp 600w, img/gallery/${base}-1600.webp 1600w" sizes="(min-width: 768px) 22vw, 62vw">` +
      `<img src="img/gallery/${base}-600.jpg" alt="${esc(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async"></picture></a>` +
      `<figcaption>${caption}</figcaption></figure>`,
  );
  console.log(`${base}: ${width}×${height}`);
}

const html = await fs.readFile(INDEX, 'utf8');
const marked = /(<!-- gallery:start[^>]*-->)[\s\S]*?(\s*<!-- gallery:end -->)/;
if (!marked.test(html)) throw new Error('index.html is missing the <!-- gallery:start --> / <!-- gallery:end --> markers');
await fs.writeFile(INDEX, html.replace(marked, `$1\n${figures.join('\n')}$2`));
console.log(`${figures.length} photos → site/img/gallery/ and index.html`);
