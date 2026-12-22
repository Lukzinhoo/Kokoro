/**
 * Gera os ícones e a imagem de compartilhamento a partir do símbolo da marca
 * (o mesmo desenho de src/components/branding/KokoroLogo.tsx).
 *
 *   NODE_PATH=$(npm root -g) node scripts/brand-assets.js
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const logo = fs.readFileSync(
  path.join(root, 'src/components/branding/KokoroLogo.tsx'),
  'utf8',
);
const [outline, heart, star] = [...logo.matchAll(/\sd="([^"]+)"/g)].map(
  (match) => match[1],
);
const background = fs
  .readFileSync(path.join(root, 'assets/images/backgrounds/sakura-wine.webp'))
  .toString('base64');

const symbol = (scale, color) => `
  <svg viewBox="0 0 160 160" style="width:${scale}%;height:${scale}%">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#EAC65E"/><stop offset=".55" stop-color="#DDB54A"/>
      <stop offset="1" stop-color="#B88A25"/></linearGradient></defs>
    <path d="${outline}" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round"/>
    <path d="${heart}" fill="${color}"/><path d="${star}" fill="${color}"/>
  </svg>`;
const GOLD = 'url(#g)';
const WINE = 'radial-gradient(circle at 50% 35%, #4a1f4f, #1b1029 75%)';
const center = 'display:flex;align-items:center;justify-content:center;';
const square = (background, content) =>
  `<div style="width:100vw;height:100vh;${center}background:${background}">${content}</div>`;

const share = `
  <div style="width:1200px;height:630px;display:flex;align-items:center;gap:56px;padding:0 90px;box-sizing:border-box;color:#fff;
    font-family:system-ui,sans-serif;background:linear-gradient(90deg,#1b1029f2 35%,#1b102966),url(data:image/webp;base64,${background}) center 12%/cover">
    <div style="flex:none;width:300px;height:300px;${center}">${symbol(100, GOLD)}</div>
    <div>
      <div style="font-size:112px;font-weight:800;letter-spacing:-5px;line-height:1">kokoro</div>
      <div style="font-size:42px;line-height:1.3;margin-top:22px">Conexões para fãs de anime</div>
      <div style="font-size:26px;color:#e5dceb;margin-top:18px">Para maiores de 18 anos</div>
    </div>
  </div>`;

const files = [
  ['assets/icon.png', 1024, square(WINE, symbol(84, GOLD))],
  ['assets/favicon.png', 48, square(WINE, symbol(108, GOLD))],
  ['assets/splash-icon.png', 1024, square('transparent', symbol(80, GOLD))],
  // O Android corta as bordas: o desenho fica no centro seguro.
  ['assets/android-icon-foreground.png', 512, square('transparent', symbol(62, GOLD))],
  ['assets/android-icon-background.png', 512, square(WINE, '')],
  ['assets/android-icon-monochrome.png', 432, square('transparent', symbol(62, '#fff'))],
  ['public/icon-192.png', 192, square(WINE, symbol(84, GOLD))],
  ['public/icon-512.png', 512, square(WINE, symbol(84, GOLD))],
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const draw = async (file, width, height, html, options = {}) => {
    await page.setViewportSize({ width, height });
    await page.setContent(`<body style="margin:0;background:transparent">${html}`);
    await page.screenshot({
      path: path.join(root, file),
      omitBackground: true,
      ...options,
    });
  };
  for (const [file, size, html] of files) {
    await draw(file, size, size, html);
  }
  await draw('public/og.jpg', 1200, 630, share, { quality: 86 });
  await browser.close();
})();
