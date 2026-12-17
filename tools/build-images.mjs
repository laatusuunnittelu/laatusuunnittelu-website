// Makes web-sized gallery images from the original photos.
// Put originals in assets/photos/ named <project>-<n>.jpg (e.g. pien-brewpub-1.jpg), then: npm run images
// Projects without photos get grey placeholders so the layout can be reviewed.
import sharp from 'sharp';
import fs from 'node:fs/promises';

const SRC = new URL('../assets/photos/', import.meta.url).pathname;
const OUT = new URL('../site/img/gallery/', import.meta.url).pathname;
const PROJECTS = { 'pien-brewpub': 'Pien Brewpub', 'sofia-kahvila': 'Sofia Kahvila', kierratyskeskus: 'Kierrätyskeskus', 'lemontree-office': 'Lemontree Office' };
const SIZES = [800, 1600]; // widths; photos are portrait 3:4

const placeholder = (title, n) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600">
    <rect width="100%" height="100%" fill="${n % 2 ? '#d6d6d6' : '#9a9a9a'}"/>
    <text x="600" y="800" font-family="Helvetica, Arial" font-size="64" text-anchor="middle" fill="#111">${title} ${n}</text>
    <text x="600" y="880" font-family="Helvetica, Arial" font-size="36" text-anchor="middle" fill="#111">kuva tulossa</text></svg>`));

await fs.mkdir(OUT, { recursive: true });
const originals = await fs.readdir(SRC).catch(() => []);

for (const [slug, title] of Object.entries(PROJECTS)) {
  for (const n of [1, 2]) {
    const file = originals.find((f) => f.toLowerCase().startsWith(`${slug}-${n}.`));
    const src = file ? sharp(`${SRC}${file}`).rotate() : placeholder(title, n);
    const buf = await src.resize(1600, 2133, { fit: 'cover' }).toBuffer();
    for (const w of SIZES) {
      const img = sharp(buf).resize(w);
      await img.clone().webp({ quality: 78 }).toFile(`${OUT}${slug}-${n}-${w}.webp`);
      await img.clone().jpeg({ quality: 80, mozjpeg: true }).toFile(`${OUT}${slug}-${n}-${w}.jpg`);
    }
    console.log(`${slug}-${n}: ${file ?? 'placeholder'}`);
  }
}
