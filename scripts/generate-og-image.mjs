// Builds the default social sharing image (public/og-default.png, 1200x630) from the logo.
// Run: npm run og
import sharp from 'sharp';

const W = 1200;
const H = 630;
const name = 'Η Ροή';
const tagline = 'Ειδήσεις που συζητιούνται';

const background = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2e0a63"/>
      <stop offset="1" stop-color="#14052b"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#e0185f" stop-opacity=".45"/>
      <stop offset="1" stop-color="#e0185f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="1060" cy="80" r="360" fill="url(#glow)"/>
  <text x="470" y="320" font-family="Segoe UI, Arial, sans-serif" font-size="128" font-weight="700" fill="#fff">${name}</text>
  <text x="474" y="392" font-family="Segoe UI, Arial, sans-serif" font-size="38" fill="#ffffffb3">${tagline}</text>
</svg>`;

const logo = await sharp('public/logo.png').resize(300, 300, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

await sharp(Buffer.from(background))
  .composite([{ input: logo, left: 120, top: Math.round((H - 300) / 2) }])
  .png()
  .toFile('public/og-default.png');

console.log('public/og-default.png written.');
