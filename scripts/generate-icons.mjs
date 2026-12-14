// Regenerates PWA icons, apple-touch icon and the default social image from public/logo-mark.svg.
// Run: npm run icons
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const mark = await readFile('public/logo-mark.svg');
const crimson = '#c1121f';

const square = (size) => sharp(mark, { density: 512 }).resize(size, size).png();

await square(192).toFile('public/icons/icon-192.png');
await square(512).toFile('public/icons/icon-512.png');
await square(180).toFile('app/apple-icon.png');

// Maskable: full-bleed background with the mark inside the 80% safe zone.
const inner = await sharp(mark, { density: 512 }).resize(360, 360).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: crimson } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile('public/icons/icon-maskable-512.png');

// Default Open Graph image (1200x630).
const og = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16161a"/><stop offset="1" stop-color="#2a0a0e"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <circle cx="1080" cy="90" r="260" fill="${crimson}" opacity=".35"/>
  <text x="100" y="360" font-family="Georgia, 'Times New Roman', serif" font-size="96" font-weight="700" fill="#fff">Η Ροή των Ειδήσεων</text>
  <text x="104" y="430" font-family="Segoe UI, Arial, sans-serif" font-size="34" fill="#ffffffb3">Ανεξάρτητη ενημέρωση · Άρθρα · Αναλύσεις</text>
</svg>`;
const ogMark = await sharp(mark, { density: 512 }).resize(120, 120).png().toBuffer();
await sharp(Buffer.from(og)).composite([{ input: ogMark, left: 100, top: 150 }]).png().toFile('public/og-default.png');

console.log('Icons generated.');
