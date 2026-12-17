// Traces the logo PNGs in assets/source/ into clean, cropped SVGs in site/img/.
// Run: npm run logos
import sharp from 'sharp';
import potrace from 'potrace';
import fs from 'node:fs/promises';

const SRC = new URL('../assets/source/', import.meta.url);
const OUT = new URL('../site/img/', import.meta.url);

// Black-and-white bitmap: transparent → white, faint grey marks (e.g. the tiny text by the beard) → white.
// Each step is materialised to a buffer so sharp's internal operation order can't reorder crop/trim.
async function mono(file, crop) {
  let img = sharp(new URL(file, SRC).pathname).flatten({ background: '#fff' });
  if (crop) img = sharp(await img.extract(crop).png().toBuffer());
  return img.greyscale().threshold(128).png().toBuffer();
}

// turdSize = largest speck (px²) potrace drops. The wordmark needs a small value or the i-dot disappears.
const trace = (png, turdSize = 40) =>
  new Promise((resolve, reject) => {
    const t = new potrace.Potrace();
    t.setParameters({ threshold: 128, turdSize, optTolerance: 0.4 });
    t.loadImage(png, (err) => (err ? reject(err) : resolve(t.getSVG())));
  });

// Drop fixed width/height so CSS controls the size; keep the viewBox.
const tidy = (svg, label) =>
  svg
    .replace(/<svg[^>]*?(viewBox="[^"]+")[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" $1 role="img" aria-label="${label}">`)
    .replace(/fill="[^"]*"/g, 'fill="currentColor"');

async function traceTo(name, label, monoPng, turdSize) {
  const png = await sharp(monoPng).trim({ threshold: 10 }).png().toBuffer();
  await fs.writeFile(new URL(name, OUT), tidy(await trace(png, turdSize), label));
  return png;
}

await fs.mkdir(OUT, { recursive: true });

await traceTo('logo.svg', 'lasu laatusuunnittelu', await mono('logo-original.png'), 2);

// The illustration has a few stray specks under the plank (bottom ~140px): cut them off before tracing.
const ill = await sharp(new URL('logo-illustration-original.png', SRC).pathname).metadata();
await traceTo('hahmo.svg', 'lasu-hahmo', await mono('logo-illustration-original.png', { left: 0, top: 0, width: ill.width, height: ill.height - 140 }));

// Favicon: the face (hair to beard) from the illustration, on white so it shows on dark browser tabs.
const face = { left: 450, top: 90, width: 580, height: 580 };
const facePng = await mono('logo-illustration-original.png', face);
const faceSvg = (await trace(facePng)).replace(/<svg[^>]*>/, (m) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${face.width} ${face.height}"><rect width="100%" height="100%" rx="90" fill="#fff"/>`);
await fs.writeFile(new URL('favicon.svg', OUT), faceSvg);
await sharp(facePng).resize(180, 180).flatten({ background: '#fff' }).png().toFile(new URL('favicon.png', OUT).pathname);
// Social preview image (Open Graph): illustration centred on white, 1200×630.
await sharp(new URL('logo-illustration-original.png', SRC).pathname)
  .flatten({ background: '#fff' })
  .extract({ left: 0, top: 0, width: ill.width, height: ill.height - 140 })
  .resize(1200, 630, { fit: 'contain', background: '#fff' })
  .jpeg({ quality: 85 })
  .toFile(new URL('og.jpg', OUT).pathname);

console.log('logos traced → site/img/{logo,hahmo,favicon}.svg, favicon.png, og.jpg');
