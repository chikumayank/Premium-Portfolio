// Makes optimised, correctly-oriented web copies of the photos listed in src/event.config.js.
// Originals in /photos-source are read only and never changed.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { photos } from '../src/event.config.js';

const SRC = new URL('../photos-source/', import.meta.url);
const OUT = new URL('../public/photos/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const list = [
  ['portrait', photos.portrait],
  ['earlier', photos.earlier],
  ...photos.album.map((p, i) => [`album-${i + 1}`, p]),
  ['family', photos.family],
];

for (const [name, p] of list) {
  if (!p) continue;
  let img = sharp(new URL(p.source, SRC).pathname).rotate(); // apply EXIF orientation
  const buf = await img.toBuffer();
  img = sharp(buf);
  if (p.crop) {
    const [left, top, width, height] = p.crop;
    img = img.extract({ left, top, width, height });
  }
  const out = new URL(`${name}.jpg`, OUT).pathname;
  await img.resize({ width: 1200, height: 1500, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 84, mozjpeg: true }).toFile(out);
  p.web = `photos/${name}.jpg`;
  console.log('wrote', out);
}
