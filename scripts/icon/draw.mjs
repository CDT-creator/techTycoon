/**
 * Draws the icon of the app: a crown made of three phones. `node scripts/icon/draw.mjs` writes it into the Android
 * project in every size, and a large one for the shop. Everything is drawn here, so there is no picture to lose.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const RES = new URL('../../android/app/src/main/res/', import.meta.url).pathname;
const SHOP = new URL('./', import.meta.url).pathname;

/** The colours: the ground, bodies, screens and the ribbon that the system of the phones is known for. */
const [GROUND, DEEP, BODY, SIDE] = ['#f2663c', '#d94a25', '#fff6e6', '#ffe3c2'];
const [SCREEN, RIBBON] = ['#2b1710', '#ffc24b'];

/** One phone of the crown, standing on 0, 0, in units of a 108 units wide icon. */
const phone = (x, lean, wide, tall, { body, screen, low, eye, ribbon }) => {
  const [w, top] = [wide - 3.6, -tall + 1.8];
  return `
  <g transform="translate(${x} 74) rotate(${lean})">
    <rect x="${-wide / 2}" y="${-tall}" width="${wide}" height="${tall}" rx="4.4" fill="${body}"/>
    <clipPath id="s${x}"><rect x="${-w / 2}" y="${top}" width="${w}" height="${tall}" rx="2.8"/></clipPath>
    <g clip-path="url(#s${x})">
      <rect x="${-w / 2}" y="${top}" width="${w}" height="${tall}" fill="${screen}"/>
      ${low ? `<circle cx="0" cy="${-tall * 0.16}" r="${w * 0.78}" fill="${low}"/>` : ''}
      ${ribbon ? `<path d="M${-w / 2 + 2} ${top}h4.4v${tall * 0.38}l-2.2 -2.2l-2.2 2.2z" fill="${ribbon}"/>` : ''}
    </g>
    <circle cx="${ribbon ? w / 2 - 3.4 : 0}" cy="${top + 3.4}" r="1.25" fill="${eye}"/>
  </g>`;
};
const crown = (c) => `
  ${phone(43, -20, 17.5, 38, c.left)}
  ${phone(65, 20, 17.5, 38, c.right)}
  ${phone(54, 0, 21, 47, c.middle)}
  <rect x="33.5" y="66.5" width="41" height="11" rx="3.4" fill="${c.band}"/>
  ${[42, 54, 66].map((x, i) => `<circle cx="${x}" cy="72" r="${i === 1 ? 2.5 : 1.9}" fill="${c.jewel}"/>`).join('')}`;

const colours = {
  left: { body: SIDE, screen: '#1495a0', low: '#0b5f70', eye: SCREEN },
  right: { body: SIDE, screen: '#7a4bd0', low: '#4b2a96', eye: SCREEN },
  middle: { body: BODY, screen: SCREEN, low: '#5a2c1c', eye: BODY, ribbon: RIBBON },
  band: BODY,
  jewel: GROUND,
};
/** One colour for phones that dye their icons. What is black here is left to the ground. */
const cut = { body: '#fff', screen: '#000', eye: '#fff' };
const plain = `
  <mask id="m"><rect width="108" height="108" fill="#000"/>${crown({
    left: cut,
    right: cut,
    middle: { ...cut, ribbon: '#fff' },
    band: '#fff',
    jewel: '#000',
  })}</mask><rect width="108" height="108" fill="#fff" mask="url(#m)"/>`;
const ground = `<defs><radialGradient id="g" cx=".5" cy=".36" r=".75"><stop offset="0" stop-color="#ff8458"/><stop offset=".55" stop-color="${GROUND}"/><stop offset="1" stop-color="${DEEP}"/></radialGradient></defs><rect width="108" height="108" fill="url(#g)"/>`;

/** Android shows the middle 72 of the 108 units at most. Older phones and the shop get that cut. */
const svg = (inside, box = '0 0 108 108', clip = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${clip}${inside}</svg>`;
const CUT = '18 18 72 72';
const round = `<clipPath id="r"><circle cx="54" cy="54" r="36"/></clipPath>`;
const square = `<clipPath id="r"><rect x="18" y="18" width="72" height="72" rx="15"/></clipPath>`;
const shaped = (shape) => svg(`<g clip-path="url(#r)">${ground}${crown(colours)}</g>`, CUT, shape);

const browser = await chromium.launch();
const page = await browser.newPage();
async function png(picture, size, file) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<body style="margin:0"><style>svg{display:block;width:${size}px;height:${size}px}</style>${picture}</body>`,
  );
  writeFileSync(file, await page.screenshot({ omitBackground: true }));
}
for (const [name, scale] of Object.entries({
  mdpi: 1,
  hdpi: 1.5,
  xhdpi: 2,
  xxhdpi: 3,
  xxxhdpi: 4,
})) {
  const folder = `${RES}mipmap-${name}/`;
  mkdirSync(folder, { recursive: true });
  await png(svg(crown(colours)), 108 * scale, `${folder}ic_launcher_foreground.png`);
  await png(svg(ground), 108 * scale, `${folder}ic_launcher_background.png`);
  await png(svg(plain), 108 * scale, `${folder}ic_launcher_monochrome.png`);
  await png(shaped(square), 48 * scale, `${folder}ic_launcher.png`);
  await png(shaped(round), 48 * scale, `${folder}ic_launcher_round.png`);
}
await png(svg(ground + crown(colours), CUT), 512, `${SHOP}shop-icon.png`);
await browser.close();
