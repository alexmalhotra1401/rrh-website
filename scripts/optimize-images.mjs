// Generates responsive AVIF / WebP / JPEG variants from the originals in assets-src/photos.
// The photo list lives in src/data/images.json. Run with: npm run images
import sharp from 'sharp';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const SRC = 'assets-src/photos';
const OUT = 'public/images';
const photos = JSON.parse(await readFile('src/data/images.json', 'utf8'));
delete photos._comment;

await mkdir(OUT, { recursive: true });

for (const [name, p] of Object.entries(photos)) {
  const base = () => {
    let img = sharp(path.join(SRC, p.file)).rotate();
    if (p.crop) img = img.extract(p.crop);
    return img.modulate({ saturation: 0.92 }); // shared, subtle treatment for a consistent look
  };
  for (const w of p.widths) {
    const resized = () => base().resize({ width: w, withoutEnlargement: true });
    await resized().avif({ quality: 52, effort: 4 }).toFile(`${OUT}/${name}-${w}.avif`);
    await resized().webp({ quality: 74 }).toFile(`${OUT}/${name}-${w}.webp`);
    await resized().jpeg({ quality: 76, mozjpeg: true }).toFile(`${OUT}/${name}-${w}.jpg`);
  }
  console.log(`${name}: ${p.widths.join(', ')}`);
}

// Open Graph / social share image (1200x630)
await sharp(path.join(SRC, 'framing-sheathing.png'))
  .resize(1200, 630, { fit: 'cover', position: 'centre' })
  .modulate({ saturation: 0.92 })
  .jpeg({ quality: 80, mozjpeg: true })
  .toFile(`${OUT}/og-image.jpg`);
console.log('og-image: 1200x630');
